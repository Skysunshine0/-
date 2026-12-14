/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const staffExpr =
    "(@request.auth.status = 'approved' && (@request.auth.role = 'officer' || @request.auth.role = 'admin'))";

  // 1. works
  const works = new Collection({
    type: "base",
    name: "works",
    listRule: `published = true || ${staffExpr}`,
    viewRule: `published = true || ${staffExpr}`,
    createRule: staffExpr,
    updateRule: staffExpr,
    deleteRule: staffExpr,
  });
  works.fields.add(
    new TextField({ name: "title", required: true, max: 160 }),
    new TextField({ name: "creator", max: 100 }),
    new SelectField({
      name: "category",
      values: ["小说", "电影", "剧集", "动画", "漫画", "游戏", "社员原创", "其他"],
      maxSelect: 1,
      required: true,
    }),
    new NumberField({ name: "year", min: 1800, max: 2100, onlyInt: true }),
    new FileField({
      name: "cover",
      maxSelect: 1,
      maxSize: 4194304,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    }),
    new TextField({ name: "summary", max: 500 }),
    new EditorField({ name: "content" }),
    new URLField({ name: "external_url" }),
    new BoolField({ name: "allow_comments" }),
    new BoolField({ name: "published" }),
    new BoolField({ name: "pinned" }),
    new NumberField({ name: "sort", onlyInt: true }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(works);

  // 2. work_ratings (1-5 stars, 1 per user per work)
  const workRatings = new Collection({
    type: "base",
    name: "work_ratings",
    listRule: `user = @request.auth.id || ${staffExpr}`,
    viewRule: `user = @request.auth.id || ${staffExpr}`,
    createRule: "@request.auth.id != '' && @request.auth.status = 'approved'",
    updateRule: "user = @request.auth.id && @request.auth.status = 'approved'",
    deleteRule: `user = @request.auth.id || ${staffExpr}`,
    indexes: [
      "CREATE UNIQUE INDEX idx_work_ratings_work_user ON work_ratings (work, user)",
      "CREATE INDEX idx_work_ratings_work ON work_ratings (work)",
    ],
  });
  workRatings.fields.add(
    new RelationField({
      name: "work",
      collectionId: works.id,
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
    new NumberField({ name: "stars", required: true, min: 1, max: 5, onlyInt: true }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(workRatings);

  // 3. work_comments (forum-style pure-text comments + floor replies)
  const workComments = new Collection({
    type: "base",
    name: "work_comments",
    listRule: `work.published = true || ${staffExpr}`,
    viewRule: `work.published = true || ${staffExpr}`,
    createRule: "@request.auth.id != '' && @request.auth.status = 'approved'",
    updateRule: `user = @request.auth.id || ${staffExpr}`,
    deleteRule: `user = @request.auth.id || ${staffExpr}`,
    indexes: [
      "CREATE INDEX idx_work_comments_work_created ON work_comments (work, created)",
      "CREATE INDEX idx_work_comments_user_created ON work_comments (user, created)",
    ],
  });
  workComments.fields.add(
    new RelationField({
      name: "work",
      collectionId: works.id,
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
    new TextField({ name: "author_name", max: 80 }),
    new SelectField({
      name: "author_role",
      values: ["member", "officer", "admin"],
      maxSelect: 1,
    }),
    new NumberField({ name: "floor", onlyInt: true }),
    new NumberField({ name: "rating", min: 0, max: 5, onlyInt: true }),
    new TextField({ name: "content", required: true, max: 2000 }),
    new TextField({ name: "parent", max: 32 }),
    new NumberField({ name: "reply_to_floor", onlyInt: true }),
    new TextField({ name: "reply_to_author", max: 80 }),
    new TextField({ name: "reply_to_excerpt", max: 120 }),
    new BoolField({ name: "pinned" }),
    new BoolField({ name: "edited" }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(workComments);

  // 4. work_comment_likes (managed via POST /api/work-comments/{id}/like)
  const workCommentLikes = new Collection({
    type: "base",
    name: "work_comment_likes",
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    indexes: [
      "CREATE UNIQUE INDEX idx_work_comment_likes_unique ON work_comment_likes (comment, user)",
      "CREATE INDEX idx_work_comment_likes_comment ON work_comment_likes (comment)",
    ],
  });
  workCommentLikes.fields.add(
    new RelationField({
      name: "comment",
      collectionId: workComments.id,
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
    new AutodateField({ name: "created", onCreate: true })
  );
  app.save(workCommentLikes);
}, (app) => {
  for (const name of ["work_comment_likes", "work_comments", "work_ratings", "works"]) {
    try {
      const col = app.findCollectionByNameOrId(name);
      app.delete(col);
    } catch (_) {}
  }
});
