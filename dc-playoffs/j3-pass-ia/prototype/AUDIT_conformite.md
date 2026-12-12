# Audit de conformité du prototype Pass compétences (10/12/2026)

*Équipe Flo, pôle Tech, DC Playoffs J3 pour PASS-IA. Audit technique réalisé avec les grilles open source de jylia-agency (`ai-act-compliance` v1.2.1, `rgpd-compliance`, `accessibility-compliance` v1.0.0). **Ce n'est ni une certification ni un avis juridique.** Les points « à vérifier » relèvent de PASS-IA (responsable de traitement) et d'un·e juriste.*

Périmètre : tout le dossier `prototype-pass-competences/` (5 pages HTML, JavaScript, fonction Supabase, schéma SQL du compte). Le prototype n'est pas en ligne ; l'IA Mistral n'a pas été appelée réellement (mode secours).

---

## 1. AI Act (règlement (UE) 2024/1689 modifié par le règlement (UE) 2026/1744)

**Système d'IA identifié** : extraction de compétences dans un CV par Mistral Small (`supabase/functions/extraire-competences/index.ts`). Signaux confirmés par `scan_ai_signals.py` : contexte emploi, modèle `mistral-small-latest`, clé en variable d'environnement serveur.

**Rôles** : PASS-IA serait *fournisseur* du système (il le développe et le met en service sous son nom) et *déployeur*. Mistral est fournisseur du modèle d'IA à usage général.

**Classification** : le recrutement figure à l'annexe III, point 4. Le Pass est conçu comme un outil **pour la personne candidate** (pas de tri, pas de classement), mais il relève d'un profilage (évaluation d'aptitudes professionnelles), et la dérogation de l'article 6, paragraphe 3 ne s'applique pas en cas de profilage. **Hypothèse prudente retenue : traiter le système comme à haut risque**, obligations applicables au **2 décembre 2027** (calendrier `ai-act-calendar.json`, entrée CAL-011).

| Exigence | Ce qui est en place | Statut |
|---|---|---|
| Pratiques interdites (art. 5, depuis le 02/02/2025) | Aucune reconnaissance des émotions, aucune notation sociale ; consigne IA explicite | Aucun constat |
| Transparence (art. 50, depuis le 02/08/2026) | Information avant l'IA, case d'accord, page `ia.html`, mention « lu par l'IA » sur chaque compétence | Aucun constat |
| Contrôle humain (art. 14, en 2027) | La personne corrige tout ; mise en relation par un·e conseiller·e ; calcul de rapprochement sans IA | En place dans la conception |
| Exactitude, robustesse (art. 15) | Liste fermée de compétences, citation exacte vérifiée deux fois, rejet sinon | En place ; **tests de biais à faire** |
| Journalisation (art. 12, en 2027) | Volontairement aucun journal du contenu (RGPD) | **À prévoir** : journal technique sans donnée personnelle (date, version du modèle, nombre de compétences, rejets) |
| Documentation technique (art. 11) | README + ce document | À compléter avant 12/2027 |
| Maîtrise de l'IA (art. 4) | Page `ia.html` pour le public | À prévoir : formation des conseiller·es PASS-IA |

## 2. RGPD

| ID | Constat | Nature | Gravité | Statut |
|---|---|---|---|---|
| RGPD-001 | Données d'identité et catégories particulières (santé, RQTH, nationalité, situation familiale, loisirs) retirées dans le navigateur avant l'IA ; aperçu modifiable ; double contrôle e-mail/téléphone (navigateur + serveur). Les regex ne repèrent pas tout (ex. nom dans une phrase). | Risque potentiel | Moyenne | Atténué par l'aperçu relu par la personne |
| RGPD-002 | Mistral conserve les requêtes 30 jours (détection d'abus) sauf Zero Data Retention sur demande ; l'offre gratuite peut servir à l'entraînement. | À vérifier | Moyenne | PASS-IA : offre payante, opt-out entraînement, demande ZDR, DPA |
| RGPD-003 | Fonction serveur sans authentification : un tiers pourrait l'appeler (coût). | Risque potentiel | Moyenne | **Corrigé (à vérifier)** : CORS limité à l'origine du site + refus des autres origines ; ajouter la limitation de débit Supabase |
| RGPD-004 | Lien de partage : les preuves citées peuvent contenir un nom d'entreprise ou d'école. | Risque potentiel | Faible | **Corrigé (à vérifier)** : avertissement avant partage |
| RGPD-005 | Compte facultatif : RLS activée sur `passes`, politiques par utilisateur, accès conseiller·e seulement si accord ; purge à 12 mois en commentaire. | Risque potentiel | Faible | Planifier la purge (pg_cron) |
| RGPD-006 | Base légale (consentement), durée de conservation, sous-traitants, hébergeur, DPO. | À vérifier | Information | Champs « à compléter » dans `confidentialite.html` |
| RGPD-007 | Évaluation de personnes dans le domaine de l'emploi, avec l'IA : une AIPD (art. 35) est probablement recommandée. | À vérifier | Information | Décision de PASS-IA |
| RGPD-008 | Stockage local : seulement les réglages d'affichage, aucune donnée personnelle ; pas de traceur, pas d'outil d'audience. | Information | — | Aucun constat |

## 3. Accessibilité (WCAG 2.2 AA pour l'analyse technique ; RGAA 4.1.2 à auditer)

Outils : `static-scan.mjs` et `dynamic-audit.mjs` (Playwright + axe-core), thème clair et sombre, fenêtre « Affichage » ouverte, largeur 320 px.

| ID | Constat | Avant | Après correction |
|---|---|---|---|
| A11Y-001 | Défilement horizontal à 320 px (étapes, champ fichier) — WCAG 1.4.10 | Échec vérifié | **Corrigé** |
| A11Y-002 | Bordures des champs à 1,42:1 (minimum 3:1) — WCAG 1.4.11 | Risque potentiel | **Corrigé** : 4,8:1 (clair), 5,9:1 (sombre) |
| A11Y-003 | Cases à cocher de 19 px (cible minimum 24 px) — WCAG 2.5.8 | À vérifier | **Corrigé** : 24 px |
| A11Y-004 | Texte indicatif (placeholder) trop clair | Échec vérifié | **Corrigé** |
| A11Y-005 | Contraste mesuré à 4,06:1 sur l'aide d'import pendant l'animation d'entrée de l'étape | Échec vérifié (transitoire) | Mesure à refaire au repos ; 7:1 calculé au repos |
| A11Y-006 | Tableau de `confidentialite.html` à 320 px | À vérifier (exception 2D possible) | Défilement dans le tableau seulement |
| A11Y-007 | `.visuellement-cache` (hauteur 1 px) | Faux positif | Classe réservée aux lecteurs d'écran |
| A11Y-008 | Fenêtres de dialogue : focus et piège clavier | À vérifier manuellement | Retour du focus testé au clavier |

Contrastes texte/fond : 36 paires mesurées, 0 sous le seuil. Lighthouse : 100 en accessibilité. **Rappel du référentiel : un résultat sans erreur d'outil n'est pas une preuve de conformité.** Restent à faire : tests lecteurs d'écran (NVDA, VoiceOver), audit RGAA sur échantillon, tests avec des utilisateur·ices.

---

**Sources** : grilles jylia-agency (versions ci-dessus, références vérifiées les 27 et 29/10/2026) ; règlement (UE) 2024/1689 et 2026/1744 (EUR-Lex) ; RGPD ; WCAG 2.2 ; RGAA 4.1.2.
