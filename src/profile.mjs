// Single source of truth for every piece of portfolio content.
//
// Consumed at build time by scripts/build-site.mjs, which renders two
// artefacts into site/: index.html (served to browsers and crawlers) and
// content.json (read from S3 at runtime by the Lambda - see agent/content.mjs).
//
// Everything here is **published publicly and is readable** at
// https://rr-djuikoo.com/content.json - keep private details out.
//
// After editing this file, run `make build` and commit the regenerated
// site/index.html and site/content.json alongside it.

export default {
  meta: {
    lang: "fr",
    title: "Roger Djuikoo | Portfolio",
    description: "Portfolio de Roger Djuikoo, étudiant en informatique à l'UQAM.",
    // Link previews (Open Graph): siteUrl carries no trailing slash and image
    // starts with one, so the two concatenate into an absolute URL. LinkedIn
    // and the other extractors ignore relative image paths.
    siteUrl: "https://rr-djuikoo.com",
    // Path of this language's page: canonical and og:url. English lives at /en.html.
    path: "/",
    locale: "fr_CA",
    image: "/assets/og-image.jpg",
    imageAlt: "Roger Djuikoo, étudiant en informatique à l'UQAM",
  },

  identity: {
    name: "Roger Djuikoo",
    title: "Étudiant en informatique à l'UQAM",
  },

  about: {
    tagline: "Étudiant en informatique à l'UQAM",
    intro: [
      "Salut, moi c'est Roger. Bienvenue sur mon portfolio. Juste à droite, tu as Wags 😉, mon assistant sur la plateforme. Si tu veux en savoir plus sur un projet ou un détail de mon parcours, demande-lui, il pourra probablement te répondre.",
      "Ce que je fais ? Je travaille sur du logiciel, tout simplement. Ces derniers temps, je m'intéresse particulièrement à la sécurité des pipelines CI/CD, au déploiement sur AWS, au développement d'agents d'IA et, de plus en plus, à la conteneurisation.",
      "Et en dehors de l'informatique ? J'ai une vie ennuyeuse. Je fais un peu plus d'informatique (des événements tech surtout), du gym et du jiu-jitsu brésilien.",
    ],
    paragraphs: [
      "Salut !",
      "**Prénom :** Roger",
      "**Occupation officielle :** étudiant en informatique à l'UQAM",
      "**Intérêts professionnels explorés à date :** développement logiciel, renforcement des pipelines CI/CD, cloud AWS, infrastructure as code et intégration de l'IA dans les applications",
      "**Intérêts personnels explorés à date :** événements tech, jiu-jitsu brésilien (still a white belt though), activité physique et gym",
    ],
  },

  expertise: [
    {
      title: "DevSecOps & CI/CD",
      text: "Des pipelines où chaque modification passe par des analyses de sécurité automatiques avant d'être publiée.",
      stack: ["GitHub Actions", "Trivy", "Semgrep", "Gitleaks", "Checkov"],
    },
    {
      title: "Cloud AWS & IaC",
      text: "Hébergement, certificat, nom de domaine et base de données décrits en code versionné, reconstructibles en une commande.",
      stack: ["AWS", "Terraform", "CloudFront", "Lambda", "DynamoDB"],
    },
    {
      title: "Backend & IA appliquée",
      text: "Un assistant conversationnel branché sur Bedrock, une application mobile Flutter et Spring Boot, un solveur en C++23.",
      stack: ["Bedrock", "Java", "Spring Boot", "C++23"],
    },
  ],

  interests: {
    professional:
      "Développement logiciel, renforcement des pipelines CI/CD, cloud AWS, infrastructure as code et intégration de l'IA dans les applications.",
    personal:
      "Événements tech, jiu-jitsu brésilien (still a white belt though), activité physique et gym.",
  },

  projects: [
    {
      name: "rr-djuikoo.com",
      summary: "Ce portfolio et son assistant IA interactif.",
      preview: "assets/previews/rr-djuikoo.com.png",
      figures: [
        { value: "4", label: "analyses de sécurité par modification" },
        { value: "1", label: "commande pour tout reconstruire" },
      ],
      descriptions: [
        "Le site que vous lisez, et l'assistant qui l'accompagne : il répond en direct aux questions sur mon parcours, mes projets et mes compétences.",
        "Tout ce qui le fait tourner, comme l'hébergement, le certificat, le nom de domaine et la base de données, est décrit dans du code versionné. Je peux détruire l'ensemble et le reconstruire à l'identique en une commande.",
        "Rien ne part en ligne à la main : chaque modification passe par quatre analyses de sécurité automatiques, puis par une vérification que le contenu publié est bien celui qui a été testé.",
      ],
      tech: ["AWS", "Terraform", "CloudFront", "Lambda", "DynamoDB", "Bedrock"],
      links: [{ label: "Voir sur GitHub →", href: "https://github.com/rr-djk/rr-djuikoo.com" }],
    },
    {
      name: "MyAm",
      summary: "Application mobile de scan et de repérage d'allergènes.",
      preview: "assets/previews/MyAm.png",
      figures: [
        { value: "5", label: "personnes dans l'équipe" },
        { value: "~30", label: "vulnérabilités héritées corrigées" },
      ],
      descriptions: [
        "Application mobile qui déchiffre les étiquettes alimentaires : on scanne un produit, elle en extrait la composition et alerte sur les allergènes selon le profil de la personne, ses intolérances et son régime.",
        "Projet universitaire mené à cinq, au sein duquel j'ai pris en charge l'authentification des utilisateurs et une partie de la protection des données.",
        "J'ai également livré la fonctionnalité d'historique des scans, avec l'enregistrement sur l'appareil, leur consultation et leur export, ainsi que l'onglet de lecture d'étiquette, tests compris.",
        "Enfin, j'ai repris la chaîne de build de l'équipe : correction d'une trentaine de vulnérabilités héritées de nos dépendances, détection automatique des suivantes, et parallélisation des étapes de compilation.",
      ],
      tech: ["Flutter", "Spring Boot", "Java", "PostgreSQL", "Docker", "GitHub Actions"],
      links: [{ label: "Voir sur GitHub →", href: "https://github.com/MyAm-org/MyAm" }],
    },
    {
      name: "TSP Solver",
      summary: "Programme expérimental de résolution du problème du voyageur de commerce.",
      preview: "assets/previews/tsp_solver.png",
      figures: [
        { value: "6,15×", label: "plus rapide (197 s → 32 s)" },
        { value: "4,48×", label: "de plus avec 8 fils" },
        { value: "70", label: "tests" },
      ],
      descriptions: [
        "Programme qui cherche le trajet le plus court passant une seule fois par chaque ville d'une liste : le problème classique du voyageur de commerce. Trois méthodes de résolution (plus proche voisin, insertion la moins coûteuse, 2-opt) partagent une même interface, ce qui permet de les comparer ou d'en ajouter une sans toucher au reste.",
        "Il s'utilise en ligne de commande, validée par 34 tests, rend ses résultats en JSON (coût, trajet, temps de calcul, statut) et tourne dans un conteneur sur tous les systèmes.",
        "Le profilage a montré où partait le temps : en calculant une fois pour toutes la distance entre chaque paire de villes, le calcul sur 431 villes est passé de 197 à 32 secondes, soit 6,15 fois plus rapide. Répartir ensuite le travail sur 8 fils d'exécution, sans verrou, le rend encore 4,48 fois plus rapide.",
        "Une suite de 70 tests couvre les méthodes de résolution, la lecture des fichiers de villes et le calcul en parallèle. L'usage de la mémoire est contrôlé avec Valgrind, et chaque approche est mesurée par des benchmarks.",
      ],
      tech: ["C++23", "Google Test", "Valgrind", "Docker", "GitHub Actions"],
      links: [{ label: "Voir sur GitHub →", href: "https://github.com/rr-djk/tsp_solver" }],
    },
  ],

  education: [
    {
      degree: "Baccalauréat en Informatique et Génie Logiciel",
      org: "Université du Québec à Montréal · Montréal, Québec",
      dates: "Janvier 2025 – Août 2027",
    },
  ],

  experience: [
    {
      role: "Opérateur EDM & CNC",
      org: "Thermoplast Nextrusions (Laval, QC)",
      descriptions: [
        "Lecture et interprétation de dessins techniques pour la production de pièces de précision.",
        "Usinage de pièces de précision sur machines CNC et EDM.",
        "Calcul des tolérances dimensionnelles et inspection qualité des pièces usinées.",
        "Maintenance préventive et entretien des équipements de production.",
      ],
      dates: "Janvier 2022 – Décembre 2024",
    },
  ],

  certifications: [
    {
      name: "GitHub Advanced Security",
      short: "GitHub Advanced Security",
      org: "Microsoft",
      date: "Juillet 2026",
      href: "https://learn.microsoft.com/api/credentials/share/en-us/RogerDjuikoo-7722/24DCA8893AE340CF?sharingId=C22FDBDC32CF2D66",
    },
    {
      name: "Microsoft Certified: Security, Compliance, and Identity Fundamentals (SC-900)",
      short: "Microsoft SC-900",
      org: "Microsoft",
      date: "Juin 2026",
      href: "https://learn.microsoft.com/api/credentials/share/en-us/RogerDjuikoo-7722/AD5CEE405D23B599?sharingId=C22FDBDC32CF2D66",
    },
  ],

  contact: {
    items: [
      { prefix: "Courriel", label: "rr_djuikoo@outlook.com", href: "mailto:rr_djuikoo@outlook.com" },
      { prefix: "LinkedIn", label: "linkedin.com/in/rr-djuikoo", href: "https://www.linkedin.com/in/rr-djuikoo/" },
      { prefix: "GitHub", label: "github.com/rr-djk", href: "https://github.com/rr-djk" },
    ],
  },

  chat: {
    welcome: ["Bonjour, je suis Wags.\nL'assistant virtuel responsable de ce portfolio. Comment puis-je vous aider aujourd'hui ?"],
    placeholder: "Posez une question à Wags...",
    bubbleHint: "Besoin d'aide ?",
  },

  // Interface text of the page (index.template.html). src/profile.en.mjs
  // overrides it for site/en.html. Not read by the agent.
  ui: {
    skipLink: "Aller au contenu",
    navLabel: "Sections",
    logoAlt: "Roger Djuikoo, retour en haut",
    nav: {
      about: "À propos",
      projects: "Projets",
      education: "Études",
      experience: "Expérience",
      certifications: "Certifications",
    },
    // The template has no conditionals: aria-current="false" equals no attribute.
    langLabel: "Choix de langue",
    frCurrent: "page",
    enCurrent: "false",
    contact: "Me contacter",
    copyEmail: "Copier l'e-mail",
    copied: "Copié ✓",
    copiedStatus: "Adresse e-mail copiée",
    chatTitle: "Wags · Assistant en direct",
    online: "En ligne",
    chatClose: "Fermer la conversation",
    chatLog: "Conversation avec Wags",
    chatInput: "Ton message",
    chatSend: "Envoyer",
    chatPill: "Wags · IA",
  },
};
