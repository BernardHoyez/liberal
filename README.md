# Liberal — PWA d'organisation IDEL (v5)

Correctifs v5 :
- Ouverture/fermeture explicite de la modale via `window.openNewPatientModal()` / `style.display = "flex"` + `.open` avec `!important`.
- Cache-busting `?v=5` sur `styles.css` et `app.js` et purge automatique des anciens caches dans `sw.js`.
