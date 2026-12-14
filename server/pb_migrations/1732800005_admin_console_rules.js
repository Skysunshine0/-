/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Rename PocketBase dashboard appName from Acme to 湖北工业大学科幻协会
  const settings = app.settings();
  settings.meta.appName = "湖北工业大学科幻协会";
  app.save(settings);

  // 2. Allow approved admin/officer to update member records (guarded by pb_hooks)
  const users = app.findCollectionByNameOrId("users");
  users.updateRule =
    "id = @request.auth.id || (@request.auth.status = 'approved' && (@request.auth.role = 'admin' || @request.auth.role = 'officer'))";
  app.save(users);

  // 3. Allow approved admin to manage colleges in Chinese admin console
  const colleges = app.findCollectionByNameOrId("colleges");
  const adminOnly = "@request.auth.status = 'approved' && @request.auth.role = 'admin'";
  colleges.createRule = adminOnly;
  colleges.updateRule = adminOnly;
  colleges.deleteRule = adminOnly;
  app.save(colleges);

  // 4. Seed default frontend admin user if none exists
  let hasAdmin = false;
  try {
    app.findFirstRecordByFilter("users", "role = 'admin'");
    hasAdmin = true;
  } catch (_) {}

  if (!hasAdmin) {
    let firstCollegeId = "";
    try {
      const col = app.findFirstRecordByFilter("colleges", "active = true");
      firstCollegeId = col.id;
    } catch (_) {}

    const adminRec = new Record(users);
    adminRec.set("email", "admin@hbut-sf.local");
    adminRec.set("student_id", "202300000001");
    adminRec.set("name", "协会管理员");
    if (firstCollegeId) adminRec.set("college", firstCollegeId);
    adminRec.set("role", "admin");
    adminRec.set("status", "approved");
    adminRec.set("profile_locked_at", new Date().toISOString().replace("T", " "));
    adminRec.set("verified", true);
    adminRec.setPassword("Admin123456!");
    app.save(adminRec);
  }
}, (app) => {
  try {
    const users = app.findCollectionByNameOrId("users");
    users.updateRule = "id = @request.auth.id";
    app.save(users);
  } catch (_) {}

  try {
    const colleges = app.findCollectionByNameOrId("colleges");
    colleges.createRule = null;
    colleges.updateRule = null;
    colleges.deleteRule = null;
    app.save(colleges);
  } catch (_) {}
});
