# Infrastructure as Code et Terraform

Ce document regroupe la description de l'infrastructure AWS, les règles d'organisation Terraform et les spécificités techniques à connaître.

## Structure des fichiers Terraform

Le code d'infrastructure est situé dans le dossier `terraform/` :

- `versions.tf` : fixe la version de Terraform à `1.16.1` et les fournisseurs (`aws` 6.62.0, `archive` 2.8.0).
- `backend.tf` : configure le backend S3 à la racine (`rr-djuikoo-tf-state` dans la région `us-east-1` avec `use_lockfile = true` et chiffrement).
- `bootstrap/` : stack isolée permettant de provisionner initialement le bucket de state S3.
- `s3.tf` : bucket S3 du site (`rr-djuikoo-site`) et bucket des artefacts Lambda (`rr-djuikoo-lambda-artifacts`).
- `cloudfront.tf` : distribution CloudFront, contrôles OAC et politique de bucket fusionnée.
- `lambda.tf` : fonction Lambda `rr-djuikoo-chat`, URL de fonction et packaging.
- `dynamodb.tf` : tables DynamoDB pour les sessions et le contrôle du débit.
- `iam.tf` : rôles et politiques IAM pour la Lambda (accès Bedrock, SSM Parameter Store, S3 et tables DynamoDB) et rôle OIDC de déploiement GitHub Actions.
- `variables.tf` et `terraform.tfvars` : déclaration et valeurs par défaut des paramètres du projet (`bedrock_model_id`, `turnstile_secret_param_name`, `langfuse_keys_param_name`, `langfuse_base_url`, et `budget_alert_email` fourni par `.env`).
- `acm.tf` et `route53.tf` : gestion du certificat TLS et des enregistrements DNS.
- `monitoring.tf` : tableau de bord CloudWatch, alarme sur les tokens d'entrée (SNS) et budget mensuel Bedrock.

## Spécificités d'implémentation et points d'attention

### 1. Gestion des dépendances de la Lambda (`agent.zip`)

Le runtime AWS Lambda `nodejs24.x` ne contient pas les paquets `@strands-agents/sdk`, `@opentelemetry/*`, `zod` ou `tar`. Les dépendances sous `node_modules` doivent obligatoirement être incluses dans le fichier `agent.zip`.

Afin de prévenir tout déploiement d'une archive incomplète, Terraform intègre une `precondition` dans `lambda.tf`. Celle-ci compare l'empreinte du fichier `agent/node_modules/.deps-stamp` avec le hachage SHA-256 de `agent/package-lock.json`. Le plan Terraform échoue automatiquement si les dépendances ne sont pas installées ou ne sont pas à jour.

### 2. Maîtrise des coûts, délais et concurrence Lambda

Pour éviter une surconsommation imprévue des API Amazon Bedrock, la fonction Lambda applique `reserved_concurrent_executions = 10`. La mémoire est fixée à `512 MB`.

Le délai d'expiration (`timeout`) de la Lambda est fixé à **90 secondes** afin d'offrir la marge nécessaire aux opérations du sous-agent _Code Explorer_ (qui applique un délai d'exploration interne de 45 secondes) et aux allers-retours du modèle. La valeur `origin_read_timeout` dans `cloudfront.tf` est alignée à 90 secondes.

### 3. Exigence de l'en-tête `X-Amz-Content-Sha256`

L'URL de fonction Lambda en mode d'authentification `AWS_IAM` exige la présence de l'en-tête HTTP `X-Amz-Content-Sha256` contenant le hachage SHA-256 du corps de la requête. Le client frontend (`src/js/main.js`, bundlé dans `site/js/main.js`) calcule et transmet cet en-tête à chaque appel.

### 4. Permissions d'invocation de la Lambda

L'accès à la Lambda via CloudFront nécessite deux ressources `aws_lambda_permission` distinctes :

- `lambda:InvokeFunctionUrl` pour l'appel de l'URL de fonction.
- `lambda:InvokeFunction` pour l'invocation directe.

Ces deux autorisations restreignent la source à l'ARN de la distribution CloudFront (`SourceArn`).

### 5. Gestion des en-têtes HTTP sur CloudFront (`/api/*`)

Le comportement ordonné `/api/*` dans CloudFront utilise une politique d'origine personnalisée. Il applique la politique d'en-têtes `AllViewerExceptHostHeader`.

Si l'en-tête `Host` du client d'origine était transmis, la signature SigV4 calculée par l'Origin Access Control (OAC) de CloudFront serait invalide, provoquant une erreur 403.

### 6. Politique de bucket S3 unique

AWS S3 autorise une seule ressource `aws_s3_bucket_policy` par bucket. La politique `site_combined` (dans `cloudfront.tf`) rassemble les règles suivantes :

- Refus de tout transport non sécurisé (`DenyInsecureTransport`).
- Autorisation d'accès exclusif par CloudFront via OAC (`AllowCloudFrontOAC`).

### 7. Autorisations IAM pour Amazon Bedrock

L'accès au modèle Mistral Devstral 2 (`mistral.devstral-2-123b`) s'appuie sur une seule déclaration IAM (`InvokeBedrockModel`) :

- Autorisation sur l'ARN du modèle de fondation régional (`arn:aws:bedrock:${var.aws_region}::foundation-model/${var.bedrock_model_id}`), assortie d'une condition `StringEquals` sur `aws:RequestedRegion = var.aws_region`.
- Devstral 2 ne dispose ni de profil d'inférence géographique ni de profil global, contrairement à d'autres modèles comme Claude Haiku 4.5.

### 8. Supervision, Alarme et Alerte Budgétaire Bedrock

Le fichier `monitoring.tf` configure trois mécanismes de contrôle des coûts :

1. **Tableau de bord CloudWatch (`rr-djuikoo-bedrock-cost`)** :
   - Graphiques d'utilisation des tokens d'entrée et de sortie Bedrock.
   - Suivi des invocations, throttles et erreurs client/serveur.
   - Requête Logs Insights interrogeant les événements `chat.usage` émis par `agent/usage.mjs` pour ventiler la consommation de tokens et de tours de boucle par session et par agent (`gatekeeper`, `orchestrator`, `code_explorer`).
2. **Alarme CloudWatch temps réel (`rr-djuikoo-bedrock-input-tokens`) + SNS (`rr-djuikoo-bedrock-alerts`)** :
   - Les données de facturation arrivant avec plusieurs heures de retard, cette alarme surveille `InputTokenCount` par tranches de 5 minutes (`period = 300`, `evaluation_periods = 1`, `treat_missing_data = "notBreaching"`) et se déclenche au-delà de `200 000` tokens.
   - Publie sur le topic SNS `rr-djuikoo-bedrock-alerts` avec abonnement email vers `var.budget_alert_email` (la politique SNS restreint `sns:Publish` à cette alarme et à ce compte).
   - Le topic est volontairement non chiffré (`CKV_AWS_26` dans `.checkov.yml`) : la clé gérée `alias/aws/sns` n'autorise pas `cloudwatch.amazonaws.com` à publier, ce qui bloquerait silencieusement l'envoi des alertes.
3. **Budget mensuel AWS Budgets (`rr-djuikoo-bedrock-monthly`)** :
   - Plafond de coût configuré à 20 USD par mois sur le service Amazon Bedrock.
   - Notifications envoyées par email dès 80 % du budget réel atteint et dès 100 % du budget prévisionnel atteint.
   - L'adresse email de destination est transmise via la variable `var.budget_alert_email` (`TF_VAR_budget_alert_email` dans `.env`).
   - Ce budget est un mécanisme d'alerte purement passif sans coupure automatique ; la protection en temps réel est assurée par `maxTokens` dans le code des agents, la limite de concurrence Lambda et le rate limiting DynamoDB.

### 9. Secrets hors-bande (SSM Parameter Store)

Le secret de validation Turnstile et les clés Langfuse sont stockés dans AWS SSM Parameter Store sous forme de `SecureString` :

- **Création hors Terraform** : Pour éviter qu'un secret ne soit tracé dans le state Terraform (`terraform.tfstate`), les paramètres sont créés localement via l'AWS CLI (`/rr-djuikoo/turnstile-secret-key` et `/rr-djuikoo/langfuse-keys`, voir [deployment.md](deployment.md)).
- **Accès Lambda & IAM** : Les déclarations IAM `ReadTurnstileSecret` et `ReadLangfuseKeys` autorisent chacune strictement `ssm:GetParameter` sur l'ARN du paramètre correspondant. La fonction Lambda les charge avec déchiffrement (`WithDecryption: true`) et les met en cache mémoire.
- **Mise à jour de session DynamoDB** : La permission IAM sur `SESSIONS_TABLE` autorise `dynamodb:UpdateItem` (et non `PutItem`) afin de persister l'attribut `captchaVerified: true` dès la validation sans risquer d'écraser l'historique de messages sauvegardé ultérieurement.
