# Modération des commentaires · Pôle 3 Communauté et réseaux sociaux · Justine Combeau

## À quoi ça sert
Toutes les 5 minutes, ce workflow lit les nouveaux commentaires publiés sous les posts du FC Valdoré, les classe (insulte, menace, spam…) et propose une action à Léa, la community manager, sur Discord. Rien n'est masqué ni supprimé sans son clic : l'outil fait gagner du temps à Léa, il ne décide pas à sa place.

## Ce que fait le workflow
1. **Déclencheur** : automatique, toutes les 5 minutes (« Toutes les 5 minutes »).
2. **Lecture** : il lit le Google Sheet des commentaires (source simulée ; en production, ce seraient les API des réseaux), garde ceux qui ne sont pas encore dans la table `commentaires_traites` et en prend 20 au maximum par passage.
3. **Boucle**, un commentaire à la fois :
   - déjà traité → on passe au suivant (anti-doublon) ;
   - vide → statut « erreur » et alerte sur le salon Discord #erreurs ;
   - sinon, il est enregistré « en attente » avec l'heure de détection.
4. **Filtre santé (sans IA)** : si le texte parle de santé (blessure, maladie, infiltration…), il part directement chez Léa et **n'est jamais envoyé à l'IA**.
5. **IA** : l'IA reçoit **le texte seul** (jamais le pseudo) et renvoie une catégorie dans un format fixe : menace, insulte, joueur, fausse_info, colere_polie, spam ou ras. Si l'IA ne répond pas après 3 essais, ou répond n'importe quoi, la catégorie devient « a_revoir » (valeur de secours).
6. **Switch par catégorie** : RAS → clos automatiquement. Les autres → une action est proposée. Bonus : si le pseudo a déjà été signalé, la proposition affiche « Récidive ».
7. **Discord** : Léa reçoit l'identifiant, la catégorie, l'action proposée et deux liens **Valider** / **Refuser**. Le message ne contient ni le texte ni le pseudo.
8. **Validation par Léa** : quand elle clique, le commentaire passe en « traité ». Pour une menace ou une insulte, la preuve (pseudo et texte) est gardée dans `commentaires_signales` pendant 3 mois (12 mois si propos discriminatoire). Pour une menace, la direction est prévenue par e-mail.

## Comment l'importer et le tester
1. Dans n8n : **Workflows**, puis **Import from file**. Importez d'abord `workflow-erreurs-COMBEAU.json` (l'Error Workflow), puis `workflow-pole-COMBEAU.json`.
2. **Créez les deux tables** dans **Data tables** (elles ne sont pas dans le fichier JSON). Toutes les colonnes sont de type texte, sauf celles marquées « oui/non » :
   - `commentaires_traites` : id_commentaire, plateforme, lien, categorie, raison, action_proposee, discriminatoire (oui/non), recidive (oui/non), brouillon, statut, decision, date_detection, date_traitement ;
   - `commentaires_signales` : id_commentaire, pseudo, commentaire, categorie, date_signalement, date_fin_conservation, statut_plainte.

   Ensuite, dans chaque nœud « Data table » du workflow, choisissez la bonne table dans la liste.
3. Ajoutez vos identifiants dans **Credentials** (aucune clé n'est dans le fichier) :
   - Google Sheets (compte qui a accès au Sheet des commentaires) ;
   - Google Gemini, pour le prototype ; en production, remplacer le sous-nœud par Mistral (hébergé dans l'UE) ;
   - deux webhooks Discord : le salon de modération de Léa et le salon #erreurs ;
   - Gmail, pour prévenir la direction et pour l'e-mail de secours.
4. Dans le nœud **Configuration**, mettez l'adresse de votre n8n dans `url_validation` (`https://<votre-n8n>/webhook/moderation-validation`).
5. Dans les **Paramètres** du workflow, choisissez « FC_Valdore_Justine_Erreurs » comme **Error workflow**. Publiez les deux workflows, car les liens Valider / Refuser ne marchent que sur un workflow publié.
6. Cliquez sur **Execute workflow** et comparez avec `jeu-de-tests-COMBEAU.csv`.

## Ce qui peut tomber en panne, et ce qui se passe alors
| Panne possible | Ce que fait le workflow |
|---|---|
| L'IA ne répond pas ou répond mal | 3 essais, puis catégorie « a_revoir » : Léa décide elle-même. Les autres commentaires continuent. |
| Un commentaire est vide | Branche d'erreur : statut « erreur » dans la table, alerte sur #erreurs, on passe au suivant. |
| Le même commentaire arrive deux fois | Il est ignoré (anti-doublon sur id_commentaire), donc pas de 2e appel à l'IA ni de 2e message. |
| Discord ne répond pas pour Léa | 3 essais, puis alerte sur #erreurs. |
| Le Google Sheet est inaccessible (ou une autre panne grave) | 3 essais, puis le workflow s'arrête et l'**Error Workflow** envoie « Le workflow de modération est en panne » sur #erreurs. Si Discord est aussi en panne, un e-mail de secours part. |
| Léa clique sur un vieux lien ou deux fois sur le même | Page « lien invalide ou déjà traité » : rien n'est modifié. |

Limites connues : l'IA met 1 à 2 minutes par commentaire en version gratuite. Le filtre santé ne repère pas les fautes de frappe (« blésé ») : Léa les rattrape à la validation et on ajoute le mot à la liste.

## Qui s'en occupe
- **Au quotidien** : Léa, community manager. Elle valide ou refuse les propositions sur Discord et met à jour le statut de plainte dans `commentaires_signales`.
- **En cas d'alerte sur #erreurs** : Léa et l'alternant du pôle. L'alternant ouvre le lien de l'exécution, corrige (identifiants expirés, Sheet renommé…) et relance.
- **Plainte** : décidée par la direction, jamais par le workflow.
