# Liberal — PWA d'organisation IDEL

Application web progressive (PWA) scindée en fichiers HTML, CSS, JavaScript et JSON.

## Structure du projet
- `index.html` : structure principale de l'application
- `css/styles.css` : design responsive (mobile-first)
- `js/app.js` : logique métier, tournée, DSI, dictée vocale, calculateur NGAP/BSI, mode hors ligne
- `sw.js` : Service Worker pour la mise en cache offline-first
- `manifest.json` : manifeste PWA pour l'installation sur écran d'accueil
- `data/patients.json` : données de démonstration (cabinet, tournée, patients)
- `data/ngap-rates.json` : tarifs NGAP / BSI / déplacements configurables
- `icons/icon.svg` : icône de l'application

## Lancer en local
Pour activer le chargement JSON (`fetch`) et le Service Worker, ouvrez le dossier via un serveur HTTP local :
```bash
python3 -m http.server 8000
```
Puis accédez à `http://localhost:8000`.
