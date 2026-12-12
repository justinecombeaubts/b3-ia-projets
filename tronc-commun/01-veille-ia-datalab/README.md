# 01 · Automatiser sa veille IA

Deux réalisations pendant ce cours (octobre 2026).

## Mission client DataLab (en équipe)
Automatiser la veille technique de **DataLab**, le pôle data d'un grand groupe bancaire : chaque matin, repérer les failles, alertes RGPD et ruptures de compatibilité sur pandas, numpy et scikit-learn, sans bruit. J'étais **cheffe de projet et automaticienne** (livrable « Un outil fiable »). Script Node.js planifié par GitHub Actions. Soutenance le 16/10/2026.

**Code :** [github.com/justinecombeaubts/data-lab](https://github.com/justinecombeaubts/data-lab)

- `workflow-veille-github-actions.yml` : ma partie, l'automatisation. Elle se lance du lundi au vendredi à 7 h (heure de Paris), avec un garde-fou pour ne passer qu'une fois par matin. Elle teste le moteur de tri, lit les flux, note les articles avec l'IA, enregistre le digest et republie le site. La clé de l'IA reste dans les secrets GitHub.

- `Soutenance_Veille_DataLab.pptx` et `Pitch_Soutenance_DataLab.pdf` : la soutenance.
- `Mission_DataLab_Equipe.pdf` : contrat, rôles et organisation de l'équipe.
- `blind-test-DataLab.xlsx` : blind test de la pertinence (7/10, puis 9/10 après réglage).

## ColibrIA, mon serveur de veille (individuel)
Un bot qui lit 38 sources (blogs officiels, médias tech, recherche), résume chaque nouveauté avec une IA et la publie dans le bon salon Discord (OpenAI, Gemini, Meta, n8n, GitHub…) avec une note de pertinence, des tags et une idée « à tester ».

- `ColibrIA-synthese.pdf` : le bot expliqué simplement.
- Aperçu : [`captures/01-veille-colibria`](../../captures/01-veille-colibria/).
