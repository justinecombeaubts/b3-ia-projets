# Missions freelance (exercice client / prestataire, 13/11/2026)

Exercice de groupe : nous jouions le prestataire d'un duo freelance fictif, « Kairn ». Mon rôle : la partie IA, CV et candidatures.

Ce que fait le workflow, chaque matin :
1. il note chaque mission sur 10 **sans IA** (règles codées) et écarte celles sous 5 ;
2. il ignore les missions déjà traitées (anti-doublon dans une Data table) ;
3. pour chaque mission retenue, **Gemini** adapte le CV du duo (modèle Google Docs exporté en PDF) et rédige le message ;
4. le duo valide sur **Discord** (formulaire d'attente de 48 h) ;
5. si c'est validé, la candidature part par **Gmail** ; les missions écartées sont récapitulées sur un second salon.

- `workflow-missions-freelance.json` : export n8n de la version finale (sans credentials).

Aperçu sur Discord : [`captures/07-missions-freelance`](../../../captures/07-missions-freelance/).
- `Presentation_workflow_missions_freelance_Justine_Combeau.pptx` : présentation.
- `Pitch_client_duo_Kairn_Justine_Combeau.pdf` : pitch au client.
