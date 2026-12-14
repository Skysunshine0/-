/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. colleges
  const colleges = new Collection({
    type: "base",
    name: "colleges",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    indexes: [
      "CREATE UNIQUE INDEX idx_colleges_name ON colleges (name)",
    ],
  });
  colleges.fields.add(
    new TextField({ name: "name", required: true, max: 100 }),
    new NumberField({ name: "sort", onlyInt: true }),
    new BoolField({ name: "active" }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(colleges);

  // 2. Extend default users auth collection
  const users = app.findCollectionByNameOrId("users");
  users.listRule = "id = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'officer'";
  users.viewRule = "id = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'officer'";
  users.createRule = "";
  users.updateRule = "id = @request.auth.id";
  users.deleteRule = null;

  users.fields.add(
    new TextField({
      name: "student_id",
      required: false,
      pattern: "^\\d{10,12}$",
      max: 12,
    }),
    new RelationField({
      name: "college",
      collectionId: colleges.id,
      maxSelect: 1,
    }),
    new TextField({
      name: "qq_openid",
      hidden: true,
      max: 128,
    }),
    new SelectField({
      name: "role",
      values: ["member", "officer", "admin"],
      maxSelect: 1,
    }),
    new SelectField({
      name: "status",
      values: ["incomplete", "pending", "approved", "rejected", "banned"],
      maxSelect: 1,
    }),
    new DateField({
      name: "profile_locked_at",
    })
  );

  users.indexes.push(
    "CREATE UNIQUE INDEX idx_users_student_id ON users (student_id) WHERE student_id != ''",
    "CREATE UNIQUE INDEX idx_users_qq_openid ON users (qq_openid) WHERE qq_openid != ''"
  );

  // Allow signing in with either email or student_id + password
  users.passwordAuth.enabled = true;
  users.passwordAuth.identityFields = ["email", "student_id"];

  app.save(users);

  // 3. events
  const events = new Collection({
    type: "base",
    name: "events",
    listRule: "published = true || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    viewRule: "(published = true && (members_only = false || @request.auth.status = 'approved')) || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    createRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    updateRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
  });
  events.fields.add(
    new TextField({ name: "title", required: true, max: 160 }),
    new FileField({
      name: "cover",
      maxSelect: 1,
      maxSize: 4194304,
      mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    }),
    new TextField({ name: "summary", max: 300 }),
    new EditorField({ name: "content" }),
    new TextField({ name: "location", max: 160 }),
    new DateField({ name: "start_at", required: true }),
    new DateField({ name: "end_at", required: true }),
    new SelectField({
      name: "tags",
      values: ["观影", "读书会", "讲座", "写作", "桌游", "其他"],
      maxSelect: 3,
    }),
    new BoolField({ name: "published" }),
    new BoolField({ name: "members_only" }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(events);

  // 4. polls
  const polls = new Collection({
    type: "base",
    name: "polls",
    listRule: "published = true || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    viewRule: "published = true || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    createRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    updateRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
  });
  polls.fields.add(
    new TextField({ name: "title", required: true, max: 160 }),
    new TextField({ name: "description", max: 600 }),
    new FileField({
      name: "cover",
      maxSelect: 1,
      maxSize: 4194304,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    }),
    new SelectField({
      name: "mode",
      values: ["single", "multiple"],
      maxSelect: 1,
      required: true,
    }),
    new NumberField({ name: "max_choices", min: 1, max: 20, onlyInt: true }),
    new DateField({ name: "start_at", required: true }),
    new DateField({ name: "end_at", required: true }),
    new SelectField({
      name: "result_visibility",
      values: ["always", "after_vote", "after_close"],
      maxSelect: 1,
      required: true,
    }),
    new BoolField({ name: "published" }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(polls);

  // 5. poll_options
  const pollOptions = new Collection({
    type: "base",
    name: "poll_options",
    listRule: "poll.published = true || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    viewRule: "poll.published = true || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    createRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    updateRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
  });
  pollOptions.fields.add(
    new RelationField({
      name: "poll",
      collectionId: polls.id,
      required: true,
      cascadeDelete: true,
      maxSelect: 1,
    }),
    new TextField({ name: "title", required: true, max: 160 }),
    new TextField({ name: "creator", max: 100 }),
    new NumberField({ name: "year", min: 1800, max: 2100, onlyInt: true }),
    new SelectField({
      name: "category",
      values: ["小说", "电影", "剧集", "动画", "漫画", "游戏", "其他"],
      maxSelect: 1,
    }),
    new FileField({
      name: "cover",
      maxSelect: 1,
      maxSize: 4194304,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    }),
    new TextField({ name: "intro", max: 300 }),
    new URLField({ name: "link" }),
    new NumberField({ name: "sort", onlyInt: true }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(pollOptions);

  // 6. votes
  const votes = new Collection({
    type: "base",
    name: "votes",
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    createRule: "@request.auth.id != '' && @request.auth.status = 'approved'",
    updateRule: null,
    deleteRule: null,
    indexes: [
      "CREATE UNIQUE INDEX idx_votes_poll_user ON votes (poll, user)",
    ],
  });
  votes.fields.add(
    new RelationField({
      name: "poll",
      collectionId: polls.id,
      required: true,
      cascadeDelete: true,
      maxSelect: 1,
    }),
    new RelationField({
      name: "user",
      collectionId: users.id,
      required: true,
      cascadeDelete: true,
      maxSelect: 1,
    }),
    new RelationField({
      name: "options",
      collectionId: pollOptions.id,
      required: true,
      maxSelect: 20,
    }),
    new AutodateField({ name: "created", onCreate: true })
  );
  app.save(votes);
}, (app) => {
  for (const name of ["votes", "poll_options", "polls", "events", "colleges"]) {
    try {
      const col = app.findCollectionByNameOrId(name);
      app.delete(col);
    } catch (_) {}
  }
});
