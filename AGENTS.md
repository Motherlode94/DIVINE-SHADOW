# Règles du dépôt — DIVINE SHADOW

## Ce dépôt

Le site de l'univers DIVINE SHADOW et sa campagne narrative interactive (225 épisodes). Site statique, sans dépendance ni étape de compilation. Le canon appartient à son auteur : les scénarios jouables sont exploratoires.

## Avant de proposer un changement

```sh
npm test
npm run test:browser
```

## Interdit ici

- Modifier le texte narratif, les noms, les relations ou les issues sans demande de l'auteur. Une correction technique ne réécrit pas l'histoire.
- Une transition vers une scène qui n'existe pas ou qui revient en arrière, une scène sans issue, un effet de choix dont le nom n'est pas une valeur de la sauvegarde : `npm test` les refuse.
- Casser les sauvegardes existantes (WL-DATA-001). Clé à protéger : `divine-shadow-campaign-v8` ; un changement de format change le numéro et prévoit la reprise.
- Charger un script, un style, une police ou une image depuis un autre site (WL-WEB-004). Écrire un `<script>` ou un `onclick="…"` dans une page : la politique est `script-src 'self'`.
- Ajouter un portrait ou une illustration sans en avoir les droits ; présenter une image comme canonique quand elle ne l'est pas (WL-REPO-004, WL-HONEST-001).
- Mettre dans un workflow une adresse signée ou un jeton d'un service tiers.
- Lancer les workflows de génération ou de restauration de portraits sans demande du propriétaire.

## Autorisations

- Travail sur branche dédiée ; cinq pull requests ouvertes au plus (WL-PR-005).
- Ouvrir une PR, fusionner, modifier `main`, déployer : autorisation explicite du propriétaire (WL-PR-006).

## Règles communes

Ce dépôt suit la bible de production WarLike (dépôt `WarLike-Bible-`). Quand les capacités changent, le README et la version changent dans la même PR (WL-WORK-004).
