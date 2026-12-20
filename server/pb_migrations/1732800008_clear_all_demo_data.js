/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // Clear all demo votes, poll_options, polls, and events
  for (const colName of ["votes", "poll_options", "polls", "events"]) {
    try {
      const records = app.findAllRecords(colName);
      for (const rec of records) {
        app.delete(rec);
      }
    } catch (_) {}
  }

  // Keep only admin user(s); remove all non-admin demo/test members
  try {
    const users = app.findAllRecords("users");
    for (const u of users) {
      if (u.getString("role") !== "admin") {
        app.delete(u);
      }
    }
  } catch (_) {}
}, () => {
  // Cleanup migration intentionally not reversed
});
