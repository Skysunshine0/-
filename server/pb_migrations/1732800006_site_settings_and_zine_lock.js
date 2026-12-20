/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const siteSettings = new Collection({
    type: "base",
    name: "site_settings",
    listRule: "",
    viewRule: "",
    createRule: "@request.auth.status = 'approved' && @request.auth.role = 'admin'",
    updateRule: "@request.auth.status = 'approved' && @request.auth.role = 'admin'",
    deleteRule: "@request.auth.status = 'approved' && @request.auth.role = 'admin'",
    indexes: [
      "CREATE UNIQUE INDEX idx_site_settings_key ON site_settings (key)",
    ],
  });
  siteSettings.fields.add(
    new TextField({ name: "key", required: true, max: 64 }),
    new TextField({ name: "value", max: 200 }),
    new TextField({ name: "label", max: 120 }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(siteSettings);

  // Seed default locked zine setting
  const rec = new Record(siteSettings);
  rec.set("key", "zine_public");
  rec.set("value", "false");
  rec.set("label", "社刊栏目对外开放状态");
  app.save(rec);
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("site_settings");
    app.delete(col);
  } catch (_) {}
});
