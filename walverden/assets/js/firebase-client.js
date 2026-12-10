// Loaded after the firebase-*-compat.js CDN scripts and config.js.
(function () {
  const cfg = window.WALVERDEN_CONFIG || {};
  const fbConfig = cfg.FIREBASE_CONFIG || {};
  if (!fbConfig.apiKey || !fbConfig.projectId) {
    console.warn(
      "Walverden: Firebase is not configured yet. Fill in walverden/assets/js/config.js."
    );
    window.walverdenDb = null;
    window.walverdenAuth = null;
    return;
  }
  firebase.initializeApp(fbConfig);
  window.walverdenAuth = firebase.auth();
  window.walverdenDb = firebase.firestore();
})();

function walverdenRequireDb() {
  if (!window.walverdenDb) {
    throw new Error(
      "Backend not configured. Set FIREBASE_CONFIG in config.js."
    );
  }
  return window.walverdenDb;
}
