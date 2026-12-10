// Loaded after https://unpkg.com/@supabase/supabase-js@2 and config.js.
(function () {
  const cfg = window.WALVERDEN_CONFIG || {};
  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
    console.warn(
      "Walverden: Supabase is not configured yet. Fill in walverden/assets/js/config.js."
    );
    window.walverdenClient = null;
    return;
  }
  if (!window.supabase) {
    console.warn("Walverden: the Supabase script didn't load (network/ad-blocker?).");
    window.walverdenClient = null;
    return;
  }
  window.walverdenClient = window.supabase.createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_ANON_KEY
  );
})();

function walverdenRequireClient() {
  if (!window.walverdenClient) {
    throw new Error(
      "Backend not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in config.js."
    );
  }
  return window.walverdenClient;
}
