/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. zine_issues
  const zineIssues = new Collection({
    type: "base",
    name: "zine_issues",
    listRule: "published = true || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    viewRule: "(published = true && (members_only = false || @request.auth.status = 'approved')) || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    createRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    updateRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
  });
  zineIssues.fields.add(
    new TextField({ name: "issue_no", required: true, max: 32 }),
    new TextField({ name: "title", required: true, max: 160 }),
    new TextField({ name: "subtitle", max: 200 }),
    new FileField({
      name: "cover",
      maxSelect: 1,
      maxSize: 4194304,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    }),
    new TextField({ name: "summary", max: 600 }),
    new TextField({ name: "editors", max: 200 }),
    new DateField({ name: "published_at" }),
    new FileField({
      name: "pdf_file",
      maxSelect: 1,
      maxSize: 26214400,
      mimeTypes: ["application/pdf"],
    }),
    new URLField({ name: "external_url" }),
    new BoolField({ name: "published" }),
    new BoolField({ name: "members_only" }),
    new NumberField({ name: "sort", onlyInt: true }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(zineIssues);

  // 2. zine_articles
  const zineArticles = new Collection({
    type: "base",
    name: "zine_articles",
    listRule: "(issue.published = true && (issue.members_only = false || @request.auth.status = 'approved')) || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    viewRule: "(issue.published = true && (issue.members_only = false || @request.auth.status = 'approved')) || @request.auth.role = 'officer' || @request.auth.role = 'admin'",
    createRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    updateRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'officer' || @request.auth.role = 'admin'",
  });
  zineArticles.fields.add(
    new RelationField({
      name: "issue",
      collectionId: zineIssues.id,
      required: true,
      cascadeDelete: true,
      maxSelect: 1,
    }),
    new TextField({ name: "title", required: true, max: 160 }),
    new TextField({ name: "author", max: 100 }),
    new SelectField({
      name: "category",
      values: ["卷首语", "短篇小说", "微科幻", "书评影评", "科普随笔", "访谈", "诗歌", "其他"],
      maxSelect: 1,
    }),
    new TextField({ name: "excerpt", max: 300 }),
    new EditorField({ name: "content" }),
    new NumberField({ name: "sort", onlyInt: true }),
    new AutodateField({ name: "created", onCreate: true }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true })
  );
  app.save(zineArticles);
}, (app) => {
  for (const name of ["zine_articles", "zine_issues"]) {
    try {
      const col = app.findCollectionByNameOrId(name);
      app.delete(col);
    } catch (_) {}
  }
});
