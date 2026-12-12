# Guide des démarches · Pompes funèbres Delmas

Prototype du TP noté « Modélisation et stratégie IA » (Digital Campus, B3, 26/11/2026).

Pendant l'entretien, le conseiller répond à quelques questions avec la famille. Au fur et à mesure des cases cochées, l'outil affiche la liste claire des démarches qui s'appliquent, triées par délai, à imprimer ou à enregistrer en PDF.

## Lancer

Ouvrir `index.html` dans un navigateur. Il n'y a rien à installer et aucune clé API.

Pour la démo : cliquer sur **Remplir avec l'exemple** (Marcel Dubois), puis cocher ou décocher les cases : la liste se met à jour en direct.

## Choix de modélisation

- **Règles codées à la main, pas d'IA générative.** Les démarches et les délais viennent uniquement des règles du dossier. Le modèle ne peut donc ni inventer une démarche, ni se tromper de délai, ni commettre d'erreur de ton.
- Le texte d'accompagnement est un modèle fixe, validé une fois par l'agence.
- Le conseiller relit toujours le document avec la famille avant de le remettre.

## Règles utilisées

| Démarche | Délai | Condition |
|---|---|---|
| Acte de décès (mairie) | 24 h | toujours |
| Employeur | 48 h | si salarié |
| Banques | dès que possible | toujours |
| Caisse de retraite | 30 jours | si retraité |
| Mutuelle | 30 jours | toujours |
| Carte grise | 3 mois | si véhicule |
| Notaire | 6 mois | si propriétaire |

## Limites

- Les 7 démarches du dossier seulement, alors qu'il y en a environ 30 par décès.
- « Marié » et « enfants » sont saisis mais ne changent pas encore la liste (prévu : pension de réversion, livret de famille, etc.).
- Il n'y a pas de sauvegarde : rien n'est stocké, ce qui est aussi un choix pour protéger des données très personnelles.
