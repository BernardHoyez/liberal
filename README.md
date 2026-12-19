# Liberal — PWA d'organisation IDEL

Application web progressive (PWA) scindée en fichiers HTML, CSS, JavaScript et JSON.

## Nouveautés v3
- Formulaire complet **+ Nouveau patient** dans l'onglet **Tournée** (digicode, téléphone, choix de l'IDEL, allergies, alertes, constantes, priorité, actes et montant).

## Lancer l'application
- **Double-clic sur `index.html`** : fonctionne directement grâce au fallback de données intégré.
- **Via serveur HTTP local** (recommandé pour le Service Worker et `fetch` JSON) :
```bash
python3 -m http.server 8000
```
Puis accédez à `http://localhost:8000`.
