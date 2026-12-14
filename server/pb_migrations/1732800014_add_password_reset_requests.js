/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const adminExpr = "(@request.auth.status = 'approved' && @request.auth.role = 'admin')";

  const resetRequests = new Collection({
    type: "base",
    name: "password_reset_requests",
    listRule: `user = @request.auth.id || ${adminExpr}`,
    viewRule: `user = @request.auth.id || ${adminExpr}`,
    createRule: null, // Created strictly through POST /api/auth/forgot-password
    updateRule: adminExpr,
    deleteRule: adminExpr,
    indexes: [
      "CREATE INDEX idx_pwd_reset_user_status ON password_reset_requests (user, status)",
      "CREATE INDEX idx_pwd_reset_status_created ON password_reset_requests (status, created)",
    ],
  });

  resetRequests.fields.add(
    new RelationField({
      name: "user",
      collectionId: users.id,
      required: true,
      cascadeDelete: true,
      maxSelect: 1,
    }),
    new TextField({ name: "student_id", max: 20 }),
    new TextField({ name: "qq", max: 20 }),
    new TextField({ name: "note", max: 300 }),
    new SelectField({
      name: "source",
      values: ["profile", "login"],
      maxSelect: 1,
      required: true,
    }),
    new SelectField({
      name: "status",
      values: ["pending", "resolved", "dismissed"],
      maxSelect: 1,
      required: true,
    }),
    new RelationField({
      name: "handled_by",
      collectionId: users.id,
      maxSelect: 1,
    }),
    new DateField({ name: "handled_at" }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );

  app.save(resetRequests);
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("password_reset_requests");
    app.delete(col);
  } catch (_) {}
});
