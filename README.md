# rr-djuikoo.com

Portfolio personnel avec assistant virtuel multi-agent (Wags) intégré. Le site présente le parcours, les projets et les certifications de son auteur.

![Architecture de rr-djuikoo.com](documentation/architecture.svg)

## Fonctionnalités

- Consultation du parcours professionnel, des projets (avec aperçus GitHub) et des certifications en français (`index.html`) et en anglais (`en.html`).
- Panneau de chat interactif alimenté par une architecture multi-agent Wags (réponses streamées en NDJSON via Amazon Bedrock Mistral Devstral 2).
- Filtrage intelligent des questions hors-sujet (_gatekeeper_) et exploration dynamique du code source des projets GitHub via un sous-agent dédié (_code explorer_).
- Rendu riche en Markdown des réponses de l'agent (titres, listes, blocs de code, tableaux) sécurisé contre les XSS via sanitization HTML (`DOMPurify`), bundlé avec `esbuild-wasm`.
- Génération statique bilingue à partir d'une source de contenu unique (`src/profile.mjs`, complétée par `src/profile.en.mjs`) et infrastructure as code Terraform.

## Architecture

CloudFront distribue le site statique stocké sur S3 et achemine les appels `/api/*` vers une fonction Lambda URL (avec signature SigV4 OAC). Au premier message, la Lambda vérifie le défi Cloudflare Turnstile résolu par le navigateur afin de filtrer le trafic automatisé avant d'invoquer Bedrock. La Lambda exécute un système multi-agent Strands qui filtre les questions hors-sujet, consulte le profil (`content.json`) et explore le code source des projets publics sur GitHub au besoin. Des trames de maintien de connexion (`type: ping`) sont transmises toutes les 10 secondes pendant le streaming NDJSON.

## Développement local

Les outils (Node.js 24, Terraform, tflint, AWS CLI, `gh`, pre-commit, Chromium) vivent dans un [dev container](https://containers.dev/) : rien de tout cela n'est à installer sur la machine hôte. Git, l'éditeur et le navigateur restent sur l'hôte.

### Prérequis (machine hôte)

- Docker, avec l'utilisateur dans le groupe `docker`
- Node.js et npm, uniquement pour installer la CLI des dev containers : `npm install -g @devcontainers/cli@0.92.0`

### Premier démarrage

```bash
make container-up      # crée (puis démarre) le conteneur ; quelques minutes la première fois
make hooks             # installe le hook pre-commit qui s'exécute dans le conteneur
make container-shell   # ouvre un terminal dans le conteneur
```

`make hooks` remplace `pre-commit install` : le hook copié depuis `scripts/git-hooks/pre-commit` lance les vérifications dans le conteneur. Ne lancez pas `pre-commit install` sur l'hôte, il écraserait ce hook. Si le conteneur est arrêté, `git commit` s'interrompt avec un message demandant `make container-up`.

Pour vous connecter à AWS (Terraform, `make eval`), depuis le terminal du conteneur : `aws login --remote`, ouvrez le lien dans le navigateur de l'hôte, puis collez le code affiché. La connexion disparaît quand le conteneur est recréé.

Les raccourcis suivants se lancent depuis l'hôte, à la racine du dépôt :

| Commande                 | Rôle                                                                           |
| ------------------------ | ------------------------------------------------------------------------------ |
| `make container-up`      | Démarre le conteneur                                                           |
| `make container-shell`   | Ouvre un terminal dans le conteneur                                            |
| `make container-rebuild` | Recrée le conteneur (après une modification de `.devcontainer/`)               |
| `make container-stop`    | Arrête le conteneur                                                            |
| `make hooks`             | Installe le hook pre-commit                                                    |
| `make tools-lock`        | Régénère `.devcontainer/requirements-tools.txt` depuis `requirements-tools.in` |

### Prise en main

Les commandes suivantes se lancent **dans le conteneur** :

```bash
make build                   # régénère site/index.html, site/en.html, site/content.json et bundle site/js/main.js
make serve                   # régénère site/, télécharge les aperçus GitHub puis sert sur http://localhost:8000
make mock                    # lance le site (avec aperçus) et un backend mock simulant l'agent sur http://localhost:8002
make check                   # exécute la suite de tests locaux (requête, captcha, outils, repo, câblage, sans appel AWS)
make eval                    # exécute le banc d'essai de l'agent contre Amazon Bedrock
pre-commit run --all-files   # exécute tous les vérificateurs (linter, formatage, sécurité, build, bundle JS)
```

Le conteneur publie les ports 8000 (`make serve`) et 8002 (`make mock`) sur `127.0.0.1` uniquement : ouvrez `http://localhost:8000` ou `http://localhost:8002` dans le navigateur de l'hôte, jamais l'adresse `0.0.0.0` affichée par Python (Turnstile la refuse). Pour voir le rendu mobile, utilisez le mode appareil des outils de développement de Chrome.

Pour gérer l'infrastructure Terraform, créez d'abord votre fichier d'environnement :

```bash
cp .env.example .env
# Éditez .env pour spécifier votre adresse email d'alerte budgétaire et l'URL de votre région Langfuse
```

Provisionnez ensuite le secret Cloudflare Turnstile dans AWS SSM Parameter Store. Une étape manuelle unique et indépendante de `.env`, puisque ce secret ne doit jamais transiter par Terraform (voir [documentation/infrastructure.md](documentation/infrastructure.md)). Consultez la [documentation Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/) pour générer les clés, puis exécutez directement dans votre terminal :

```bash
aws ssm put-parameter \
  --name "/rr-djuikoo/turnstile-secret-key" \
  --value "VOTRE_SECRET_CLOUDFLARE" \
  --type "SecureString" \
  --overwrite
```

Cloudflare n'affiche cette clé secrète qu'une seule fois, à sa création : une fois la commande exécutée, elle ne vivra que dans SSM.

Faites de même pour les clés Langfuse, qui alimentent le traçage des agents (voir [documentation/deployment.md](documentation/deployment.md)). Consultez la [documentation Langfuse](https://langfuse.com/docs) pour créer le projet et générer les clés, puis exécutez :

```bash
aws ssm put-parameter \
  --name "/rr-djuikoo/langfuse-keys" \
  --value '{"publicKey":"pk-lf-...","secretKey":"sk-lf-..."}' \
  --type "SecureString" \
  --overwrite
```

Lancez enfin le plan et l'application Terraform :

```bash
source .env && make plan     # prépare les dépendances Node.js et génère le plan Terraform
source .env && make apply    # applique le plan validé
```

## Gestion du contenu & Personnalisation

```
src/profile.mjs (+ src/profile.en.mjs)
  ├─► site/index.html & site/en.html   (Génération statique HTML)
  └─► site/content.json ──────────────► S3 ─► Lambda / Wags (Base de connaissances)
```

Pour personnaliser le portfolio avec vos propres informations :

1. **Éditer `src/profile.mjs` (et `src/profile.en.mjs`)** : `src/profile.mjs` constitue la **source unique de vérité** pour le contenu et pour l'agent. Mettez à jour vos données personnelles (identité, biographie, liens de contact, projets GitHub, expériences professionnelles, diplômes et certifications), et maintenez les traductions affichées dans `src/profile.en.mjs` (le build échoue si un projet n'a pas de résumé anglais).
2. **Régénérer les artefacts** : Exécutez `make build` (`node scripts/build-site.mjs` puis `npm run build:js`). Cela met à jour `site/index.html`, `site/en.html`, `site/content.json` et le bundle `site/js/main.js`.
3. **Mise à jour en production** : Lors du déploiement (ou de la synchronisation de `site/content.json` sur S3), l'agent Wags prend automatiquement en compte vos nouvelles informations en cinq minutes au plus (durée maximale du cache TTL mémoire de la Lambda, une instance froide lisant la nouvelle version immédiatement), **sans aucun redéploiement d'infrastructure** (`terraform apply` non nécessaire pour une simple mise à jour de contenu).

Les artefacts générés dans `site/` (`index.html`, `en.html`, `content.json`, `js/main.js`) sont committés dans le dépôt git mais ne doivent jamais être édités à la main. Les aperçus GitHub (`site/assets/previews/`) sont gitignorés et téléchargés par `make previews` en local ou lors du déploiement.

## Documentation complémentaire

- [SECURITY.md](SECURITY.md) : politique et contrôles de sécurité
- [documentation/architecture.md](documentation/architecture.md) : architecture technique détaillée et fonctionnement multi-agent
- [documentation/deployment.md](documentation/deployment.md) : chaîne CI/CD et procédure de déploiement
- [documentation/infrastructure.md](documentation/infrastructure.md) : infrastructure Terraform, supervision et suivi budgétaire

Le site est déployé automatiquement sur `main` via GitHub Actions après validation des contrôles de sécurité. L'infrastructure AWS est gérée séparément avec Terraform.

## Licence

À définir.
