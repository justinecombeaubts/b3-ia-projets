/* Données d'EXEMPLE pour la démonstration : offres, entreprises et profils fictifs. */
const OFFRES = [
  { id: "o1", poste: "Développement front junior", entreprise: "Entreprise exemple A", ville: "Paris", contrat: "CDI", partenaire: true,
    metier: "front", teletravail: true, horaires: null, partiel: false, accessibles: true, exp: 0,
    competences: [["DEV-FRONT","requis"],["DEV-FW","requis"],["GIT","requis"],["API","requis"],["TESTS","requis"],["UX","souhaité"],["A11Y","souhaité"],["DOCKER","requis"],["AGILE","souhaité"],["LLM","souhaité"]] },
  { id: "o2", poste: "Développement full-stack junior", entreprise: "Entreprise exemple B", ville: "Paris", contrat: "CDI", partenaire: false,
    metier: "fullstack", teletravail: true, horaires: true, partiel: false, accessibles: null, exp: 3,
    competences: [["DEV-FW","requis"],["DEV-BACK","requis"],["API","requis"],["SQL","requis"],["TESTS","requis"],["CICD","requis"],["DOCKER","souhaité"],["LLM","souhaité"]] },
  { id: "o3", poste: "Intégration web, alternance", entreprise: "Entreprise exemple C", ville: "Montreuil", contrat: "Alternance", partenaire: true,
    metier: "front", teletravail: false, horaires: null, partiel: false, accessibles: true, exp: 0,
    competences: [["DEV-FRONT","requis"],["UX","requis"],["A11Y","requis"],["GIT","requis"],["DEV-FW","souhaité"],["DOC","souhaité"],["SUPPORT","souhaité"],["ANGLAIS","souhaité"],["PROMPT","souhaité"],["AGILE","souhaité"]] },
  { id: "o4", poste: "Automatisation et IA junior", entreprise: "Entreprise exemple D", ville: "Paris", contrat: "CDD 12 mois", partenaire: true,
    metier: "ia", teletravail: true, horaires: true, partiel: true, accessibles: true, exp: 0,
    competences: [["AUTO","requis"],["LLM","requis"],["PROMPT","requis"],["API","requis"],["DEV-PY","souhaité"],["IA-RESP","requis"],["RGPD","souhaité"],["DOC","souhaité"]] },
  { id: "o5", poste: "Technicien·ne support et systèmes", entreprise: "Entreprise exemple E", ville: "Saint-Denis", contrat: "CDI", partenaire: false,
    metier: "support", teletravail: false, horaires: null, partiel: null, accessibles: null, exp: 2,
    competences: [["SUPPORT","requis"],["SYS","requis"],["RESEAU","requis"],["SECU","souhaité"],["DOC","souhaité"],["ANGLAIS","souhaité"],["AUTO","souhaité"]] },
  { id: "o6", poste: "Data analyst junior", entreprise: "Entreprise exemple F", ville: "Paris", contrat: "CDI", partenaire: false,
    metier: "data", teletravail: true, horaires: null, partiel: false, accessibles: true, exp: 0,
    competences: [["SQL","requis"],["DATA","requis"],["DEV-PY","requis"],["ML","souhaité"],["RGPD","souhaité"],["GIT","souhaité"],["PROMPT","souhaité"]] },
];

const METIERS = [
  { id: "front", nom: "Développement front", cles: ["DEV-FRONT","DEV-FW","GIT","UX","A11Y","TESTS"] },
  { id: "fullstack", nom: "Développement full-stack", cles: ["DEV-FRONT","DEV-FW","DEV-BACK","API","SQL","GIT"] },
  { id: "ia", nom: "Automatisation et IA", cles: ["AUTO","LLM","PROMPT","API","IA-RESP","DEV-PY"] },
  { id: "data", nom: "Data analyse", cles: ["SQL","DATA","DEV-PY","ML","RGPD"] },
  { id: "support", nom: "Support et systèmes", cles: ["SUPPORT","SYS","RESEAU","SECU","DOC"] },
  { id: "devops", nom: "DevOps junior", cles: ["GIT","CICD","DOCKER","CLOUD","SYS"] },
];

/* Ressources gratuites : liens de recherche (toujours à jour) vers YouTube et OpenClassrooms. */
const MOTS_RESSOURCES = {
  "DEV-FRONT": "HTML CSS JavaScript", "DEV-FW": "React", "DEV-BACK": "Node.js Express", "DEV-PY": "Python", "API": "API REST",
  "MOBILE": "PWA progressive web app", "TESTS": "tests automatisés Jest", "SQL": "SQL PostgreSQL", "NOSQL": "MongoDB", "DATA": "analyse de données",
  "GIT": "Git GitHub", "CICD": "GitHub Actions CI/CD", "DOCKER": "Docker", "CLOUD": "déployer cloud", "SYS": "Linux administration",
  "RESEAU": "réseau informatique", "SECU": "cybersécurité bonnes pratiques", "LLM": "API LLM Mistral", "PROMPT": "prompt engineering",
  "AUTO": "n8n automatisation", "ML": "machine learning", "IA-RESP": "IA responsable AI Act", "AGILE": "Scrum agile", "PROJET": "gestion de projet",
  "DOC": "documentation technique", "UX": "UX UI Figma", "A11Y": "accessibilité web RGAA", "RGPD": "RGPD développeur", "SUPPORT": "support informatique", "ANGLAIS": "anglais technique",
};

/* Profils anonymes pour l'espace entreprise (fictifs) : seulement des compétences prouvées, jamais d'identité. */
const PROFILS_ANONYMES = [
  { code: "Pass 7K2", competences: ["DEV-FRONT","DEV-FW","DEV-BACK","API","SQL","GIT","AGILE","LLM","AUTO","DOC","SUPPORT","ANGLAIS"] },
  { code: "Pass 3QX", competences: ["DEV-FRONT","UX","A11Y","GIT","DOC","PROMPT"] },
  { code: "Pass 9MB", competences: ["AUTO","LLM","PROMPT","API","DEV-PY","IA-RESP","RGPD"] },
  { code: "Pass 4TD", competences: ["SQL","DATA","DEV-PY","GIT","ML"] },
  { code: "Pass 8RV", competences: ["SUPPORT","SYS","RESEAU","SECU","DOC","ANGLAIS"] },
];
