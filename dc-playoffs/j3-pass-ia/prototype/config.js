/* Fournisseurs d'IA (multi-provider). L'équipe technique règle ici les adresses : rien à saisir pour le visiteur.
   Chaque fournisseur passe par la fonction serveur PASS-IA (Supabase, région UE) qui garde les clés.
   Si l'adresse est vide, l'analyse se fait sur l'appareil (mode local) et chaque compétence l'indique. */
const PROVIDERS = [
  { id: "mistral", nom: "Mistral", pays: "France", detail: "IA française, serveurs en Europe. Recommandé.", url: "", modele: "mistral-small-latest" },
  { id: "ue", nom: "Autre fournisseur UE", pays: "Union européenne", detail: "Ex. Scaleway (France), modèle open source hébergé en Europe.", url: "", modele: "à choisir par PASS-IA" },
  { id: "local", nom: "Mode local", pays: "0 g CO₂ de serveur", detail: "L'analyse se fait sur votre appareil, rien n'est envoyé.", url: null, modele: "règles + synonymes" },
];

/* Domaine public du site, utilisé pour le lien « sources préférées » de Google.
   À REMPLACER par le vrai nom de domaine une fois le site en ligne (ex. pass-ia.fr, nom non vérifié). */
const DOMAINE_PUBLIC = "pass-ia.fr";
