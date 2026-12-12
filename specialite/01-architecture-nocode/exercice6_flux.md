# Exercice 6 — Schéma des flux actuel (Panier Local V3)

Légende : [D] = donnée personnelle · [D+] = donnée sensible · flèches rouges = accès non conformes (voir exercice 7) · pointillé = flux manuel.

```mermaid
flowchart LR
    %% Panier Local V3 — Schéma des flux actuel (exercice 6)
    %% [D] = donnée personnelle · [D+] = donnée sensible · rouge = accès non conforme · pointillé = flux manuel

    Client([Client])
    Admin([Admin / fondateur])
    Producteurs([Producteurs<br/>compte commun])
    Livreur([Livreur])
    Webflow[Site vitrine Webflow<br/>plan gratuit]
    Bubble[Application Bubble]
    Airtable[(Base Airtable)]
    Stripe[Stripe]
    Make{{Make<br/>scénario unique}}
    Email[Service e-mail]
    Compta[(Tableur compta<br/>partagé par lien)]
    Tournees[API de tournées]

    Client -- "F1 navigation, panier, compte [D, D+]" --> Bubble
    Bubble <-- "F2 lecture / écriture à chaque page [D, D+]<br/>jeton perso du fondateur" --> Airtable
    Bubble -- "F3 création du paiement [D]<br/>clé secrète Stripe" --> Stripe
    Stripe -- "F4 webhook paiement réussi [D]<br/>origine NON vérifiée" --> Make
    Make <-- "F5 lecture commande + MAJ stock<br/>jeton du fondateur copié" --> Airtable
    Make -- "F6 confirmation [D, D+]" --> Email
    Email -- "F6" --> Client
    Make -- "F7 récap commandes [D]" --> Producteurs
    Make -- "F8 ligne de vente [D]" --> Compta
    Make -- "F9 adresses + codes d'accès [D+]" --> Tournees
    Tournees -- "F10 feuille de route [D+]" --> Livreur
    Client -- "F11 inscription newsletter [D]" --> Webflow
    Webflow -. "F11 export CSV manuel 1x/semaine [D]" .-> Airtable
    Producteurs -- "F12 stocks, produits<br/>compte commun" --> Bubble
    Admin -- "F13 page admin<br/>jeton affiché en clair" --> Bubble

    %% Flux à risque (exercice 7) en rouge : F2, F4, F5, F12, F13
    linkStyle 1,3,4,13,14 stroke:#c0392b,stroke-width:2px,color:#c0392b
    classDef acteur fill:#fde8e1,stroke:#4a4a68
    classDef risque fill:#fbe3e3,stroke:#c0392b
    class Client,Admin,Producteurs,Livreur acteur
    class Compta risque
```
