/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const workComments = app.findCollectionByNameOrId("work_comments");
  if (!workComments.fields.getByName("author_tag")) {
    workComments.fields.add(
      new TextField({
        name: "author_tag",
        required: false,
        max: 16,
      })
    );
    app.save(workComments);
  }
}, () => {
  // Intentionally non-destructive down migration
});
