# Moteur de règles métier

Application React + Vite en TypeScript pour évaluer des règles métier imbriquées via un backend JSON et un éditeur visuel.

## Fonctionnalités

- Comparaisons `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `contains`, `in`, `exists`
- Opérateurs logiques `and`, `or`, `not`
- Évaluation récursive d'arbres de règles JSON
- Interface de test avec éditeur de règles visuel, résultat instantané et trace détaillée
- Backend HTTP local sur `/api/evaluate`
- Tests unitaires Vitest pour les comparaisons et les imbrications

## Exemple de règle

```json
{
  "operator": "and",
  "conditions": [
    { "field": "age", "operator": "gt", "value": 18 },
    { "field": "pays", "operator": "eq", "value": "FR" }
  ]
}
```

## Démarrage

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev:client` lance Vite
- `npm run dev:server` lance le backend de règles
- `npm run test` exécute les tests unitaires
- `npm run build` lance la vérification TypeScript puis le build frontend
# Moteur-de-Regles-M-tier
