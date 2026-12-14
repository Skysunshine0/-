/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const users = app.findCollectionByNameOrId("users");

  users.fields.add(
    new TextField({
      name: "qq",
      required: false,
      pattern: "^[1-9]\\d{4,11}$",
      max: 12,
    })
  );

  users.indexes.push(
    "CREATE UNIQUE INDEX idx_users_qq ON users (qq) WHERE qq != ''"
  );

  users.passwordAuth.identityFields = ["email", "student_id", "qq"];
  app.save(users);
}, (app) => {
  try {
    const users = app.findCollectionByNameOrId("users");
    users.fields.removeByName("qq");
    users.indexes = users.indexes.filter((idx) => !idx.includes("idx_users_qq"));
    users.passwordAuth.identityFields = ["email", "student_id"];
    app.save(users);
  } catch (_) {}
});
