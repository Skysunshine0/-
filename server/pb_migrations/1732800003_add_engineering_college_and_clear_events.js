/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Add 工程技术学院 if it does not already exist
  const collegesCol = app.findCollectionByNameOrId("colleges");
  let exists = false;
  try {
    app.findFirstRecordByFilter("colleges", "name = {:name}", { name: "工程技术学院" });
    exists = true;
  } catch (_) {}

  if (!exists) {
    const rec = new Record(collegesCol);
    rec.set("name", "工程技术学院");
    rec.set("sort", 17);
    rec.set("active", true);
    app.save(rec);
  }

  // 2. Clear all demo events
  const allEvents = app.findAllRecords("events");
  for (const ev of allEvents) {
    app.delete(ev);
  }
}, (app) => {
  try {
    const rec = app.findFirstRecordByFilter("colleges", "name = {:name}", { name: "工程技术学院" });
    app.delete(rec);
  } catch (_) {}
});
