// Copie du référentiel du prototype (referentiel.js), en module pour Deno.
/*
  Référentiel de DÉMONSTRATION (pas le ROME officiel).
  30 compétences des métiers tech, IT et SI, formulées dans l'esprit
  des compétences ROME 4.0 (France Travail) et ESCO (UE).
  En production : remplacer ce fichier par les compétences de l'API ROME 4.0
  (francetravail.io) en gardant la même structure { id, label, domaine, ia, syn, proches }.
  - syn : synonymes utilisés seulement par le mode hors ligne (sans IA)
  - proches : compétences voisines (une compétence proche vaut un demi-point au matching)
*/
export const REFERENTIEL = [
  // Développement
  { id: "DEV-FRONT", label: "Développer des interfaces web (HTML, CSS, JavaScript)", domaine: "Développement", ia: false,
    syn: ["html", "css", "javascript", "front-end", "frontend", "front end", "intégration web", "interface web", "typescript"], proches: ["DEV-FW", "UX"] },
  { id: "DEV-FW", label: "Utiliser un framework front (React, Vue, Angular)", domaine: "Développement", ia: false,
    syn: ["react", "vue", "angular", "next.js", "nextjs", "svelte"], proches: ["DEV-FRONT"] },
  { id: "DEV-BACK", label: "Développer la partie serveur d'une application (Node.js, PHP, Python, Java)", domaine: "Développement", ia: false,
    syn: ["node", "node.js", "express", "php", "symfony", "laravel", "java", "spring", "django", "back-end", "backend", "back end", "c#", ".net"], proches: ["API", "DEV-PY"] },
  { id: "DEV-PY", label: "Programmer en Python", domaine: "Développement", ia: false,
    syn: ["python", "pandas", "flask", "fastapi"], proches: ["DEV-BACK", "DATA"] },
  { id: "API", label: "Concevoir et consommer des API (REST, webhooks)", domaine: "Développement", ia: false,
    syn: ["api", "rest", "restful", "webhook", "graphql", "json"], proches: ["DEV-BACK", "AUTO"] },
  { id: "MOBILE", label: "Développer une application mobile ou une PWA", domaine: "Développement", ia: false,
    syn: ["mobile", "react native", "flutter", "pwa", "android", "ios", "kotlin", "swift"], proches: ["DEV-FRONT"] },
  { id: "TESTS", label: "Écrire et automatiser des tests", domaine: "Développement", ia: false,
    syn: ["test unitaire", "tests unitaires", "jest", "vitest", "cypress", "playwright", "phpunit", "pytest", "tdd", "tests automatisés"], proches: ["CICD"] },

  // Données
  { id: "SQL", label: "Concevoir et interroger une base de données relationnelle (SQL)", domaine: "Données", ia: false,
    syn: ["sql", "mysql", "postgresql", "postgres", "mariadb", "base de données", "bases de données", "merise", "supabase"], proches: ["NOSQL", "DATA"] },
  { id: "NOSQL", label: "Utiliser une base de données NoSQL", domaine: "Données", ia: false,
    syn: ["nosql", "mongodb", "firebase", "redis", "firestore"], proches: ["SQL"] },
  { id: "DATA", label: "Analyser et visualiser des données", domaine: "Données", ia: false,
    syn: ["analyse de données", "data analyse", "power bi", "tableau de bord", "dashboard", "looker", "excel avancé", "visualisation"], proches: ["SQL", "DEV-PY"] },

  // Infrastructure et DevOps
  { id: "GIT", label: "Versionner du code et travailler à plusieurs (Git)", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["git", "github", "gitlab", "bitbucket", "pull request", "versionning", "versioning"], proches: ["CICD"] },
  { id: "CICD", label: "Mettre en place une intégration et un déploiement continus", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["ci/cd", "ci-cd", "github actions", "gitlab ci", "jenkins", "intégration continue", "déploiement continu"], proches: ["GIT", "DOCKER", "TESTS"] },
  { id: "DOCKER", label: "Conteneuriser une application (Docker)", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["docker", "conteneur", "conteneurs", "kubernetes", "k8s", "docker-compose"], proches: ["CLOUD", "CICD"] },
  { id: "CLOUD", label: "Déployer et héberger sur le cloud", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["cloud", "aws", "azure", "gcp", "google cloud", "vercel", "netlify", "ovh", "scaleway", "hébergement", "déploiement"], proches: ["DOCKER", "SYS"] },
  { id: "SYS", label: "Administrer des systèmes (Linux, Windows Server)", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["linux", "windows server", "active directory", "administration système", "administration systèmes", "bash", "shell", "powershell"], proches: ["RESEAU", "CLOUD"] },
  { id: "RESEAU", label: "Installer et maintenir un réseau", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["réseau", "réseaux", "tcp/ip", "vlan", "cisco", "routage", "pare-feu", "firewall"], proches: ["SYS", "SECU"] },
  { id: "SECU", label: "Appliquer les bonnes pratiques de cybersécurité", domaine: "Infrastructure et DevOps", ia: false,
    syn: ["sécurité", "cybersécurité", "owasp", "authentification", "chiffrement", "pentest"], proches: ["RESEAU", "RGPD"] },

  // IA et automatisation
  { id: "LLM", label: "Intégrer un modèle d'IA générative dans une application (API LLM)", domaine: "IA et automatisation", ia: true,
    syn: ["llm", "api openai", "openai", "mistral", "gemini", "claude", "gpt", "ia générative", "chatbot", "rag", "agent ia", "agents ia"], proches: ["PROMPT", "AUTO", "API"] },
  { id: "PROMPT", label: "Rédiger et évaluer des instructions pour une IA (prompts)", domaine: "IA et automatisation", ia: true,
    syn: ["prompt", "prompts", "prompt engineering", "ingénierie de prompt"], proches: ["LLM"] },
  { id: "AUTO", label: "Automatiser des processus (n8n, Make, Zapier, scripts)", domaine: "IA et automatisation", ia: true,
    syn: ["n8n", "make", "zapier", "automatisation", "automatiser", "workflow", "workflows", "power automate"], proches: ["API", "LLM"] },
  { id: "ML", label: "Entraîner et évaluer un modèle d'apprentissage automatique", domaine: "IA et automatisation", ia: true,
    syn: ["machine learning", "apprentissage automatique", "scikit-learn", "sklearn", "tensorflow", "pytorch", "deep learning", "modèle prédictif"], proches: ["DEV-PY", "DATA"] },
  { id: "IA-RESP", label: "Utiliser l'IA de façon responsable (RGPD, AI Act, biais)", domaine: "IA et automatisation", ia: true,
    syn: ["ai act", "ia responsable", "biais", "éthique de l'ia", "ia de confiance"], proches: ["RGPD"] },

  // Gestion de projet et méthodes
  { id: "AGILE", label: "Travailler en méthode agile (Scrum, Kanban)", domaine: "Projet et méthodes", ia: false,
    syn: ["agile", "scrum", "kanban", "sprint", "sprints", "jira", "trello", "daily"], proches: ["PROJET"] },
  { id: "PROJET", label: "Piloter un projet numérique (cahier des charges, planning, suivi)", domaine: "Projet et méthodes", ia: false,
    syn: ["gestion de projet", "chef de projet", "cahier des charges", "planning", "pilotage", "backlog", "note de cadrage"], proches: ["AGILE", "DOC"] },
  { id: "DOC", label: "Rédiger une documentation technique", domaine: "Projet et méthodes", ia: false,
    syn: ["documentation", "readme", "spécifications", "documenter"], proches: ["PROJET"] },
  { id: "UX", label: "Concevoir une maquette et une expérience utilisateur (UX/UI)", domaine: "Projet et méthodes", ia: false,
    syn: ["figma", "maquette", "maquettes", "wireframe", "ux", "ui", "prototype", "design system"], proches: ["DEV-FRONT", "A11Y"] },
  { id: "A11Y", label: "Rendre un service numérique accessible (RGAA, WCAG)", domaine: "Projet et méthodes", ia: false,
    syn: ["accessibilité", "rgaa", "wcag", "a11y"], proches: ["UX", "DEV-FRONT"] },
  { id: "RGPD", label: "Protéger les données personnelles (RGPD)", domaine: "Projet et méthodes", ia: false,
    syn: ["rgpd", "gdpr", "données personnelles", "cnil", "protection des données"], proches: ["SECU", "IA-RESP"] },
  { id: "SUPPORT", label: "Assister les utilisateurs et résoudre les incidents", domaine: "Projet et méthodes", ia: false,
    syn: ["support", "helpdesk", "hotline", "assistance utilisateur", "ticket", "tickets", "glpi", "incident", "incidents"], proches: ["SYS"] },

  // Transverses
  { id: "ANGLAIS", label: "Lire et écrire l'anglais technique", domaine: "Compétences transverses", ia: false,
    syn: ["anglais", "english", "toeic", "bilingue"], proches: [] },
];

export const DOMAINES = ["Développement", "Données", "Infrastructure et DevOps", "IA et automatisation", "Projet et méthodes", "Compétences transverses"];

