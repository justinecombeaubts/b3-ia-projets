# PASS-IA · prototype v4 (Équipe T4, DC Playoffs 2026)

PWA en HTML/CSS/JS sans framework, DA rouge et blanc de l'équipe (Bricolage Grotesque, Atkinson Hyperlegible Next, icônes Lucide).

## Lancer
`python -m http.server 8000` dans ce dossier, puis http://localhost:8000 (ajouter `?demo` pour le bouton « CV d'exemple »).
Un double-clic sur index.html marche aussi, mais sans le mode hors ligne.

## Parcours candidat (5 écrans)
1. Votre CV : import PDF ou Word, nettoyage des données perso sur l'appareil, choix du fournisseur d'IA (Mistral · France, autre fournisseur UE, mode local 0 g CO₂), accord en clair.
2. Ce que vous savez faire : radar SVG Dev / Data / DevOps / IA, préparation aux métiers de l'IA, métiers correspondants, compétences par domaine (clic = mettre de côté, croix = supprimer, + = ajouter), résumé latéral, lien de partage.
3. Ce que vous cherchez : métier, ville, contrat, besoins (facultatifs, ne changent jamais le score).
4. Offres pour vous : triées par compétences prouvées (calcul sans IA), bouton « Prouver l'impartialité ».
5. Commencez par là : compétence déclic, auto-évaluation 0 à 5, vidéos tuto YouTube / OpenClassrooms.

Espace entreprise (entreprise.html) : offre décrite par compétences, alertes sur les exigences qui excluent les juniors, profils anonymes, réception d'un Pass partagé.

## Multi-provider
Adresses dans config.js (vides dans le prototype : l'analyse se fait alors sur l'appareil, et l'écran 2 le dit). Les clés restent côté serveur (fonction Supabase, région UE), jamais dans ce code.
À faire en production : ajouter le paramètre `provider` dans supabase/functions/extraire-competences (Mistral ou un endpoint européen compatible OpenAI, par ex. Scaleway, à vérifier).

## Données
Offres, entreprises, profils anonymes et CV d'exemple : FICTIFS. Référentiel de 30 compétences : démo, pas le ROME officiel.
