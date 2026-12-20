/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const settings = app.settings();

  // 1. Bind production domain URL (replace with your own domain before deploying)
  settings.meta.appURL = "https://example.com";

  // 2. Enable daily auto-backups at 04:00 Beijing Time (20:00 UTC), retain latest 7 copies
  settings.backups.cron = "0 20 * * *";
  settings.backups.cronMaxKeep = 7;

  // 3. Trust Nginx X-Real-IP header so per-client rate limiting works behind reverse proxy
  settings.trustedProxy.headers = ["X-Real-IP"];
  settings.trustedProxy.useLeftmostIP = false;

  // 4. Enable PocketBase built-in rate limiting
  settings.rateLimits.enabled = true;

  app.save(settings);
}, (app) => {
  try {
    const settings = app.settings();
    settings.backups.cron = "";
    settings.rateLimits.enabled = false;
    settings.trustedProxy.headers = [];
    app.save(settings);
  } catch (_) {}
});
