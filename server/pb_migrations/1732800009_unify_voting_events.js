/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const events = app.findCollectionByNameOrId("events");
  const polls = app.findCollectionByNameOrId("polls");

  // 1. Add event_type ('regular' | 'voting') and linked_poll relation
  events.fields.add(
    new SelectField({
      name: "event_type",
      values: ["regular", "voting"],
      maxSelect: 1,
    }),
    new RelationField({
      name: "linked_poll",
      collectionId: polls.id,
      maxSelect: 1,
    })
  );

  // 2. Include "投票" in event tags
  const tagsField = events.fields.getByName("tags");
  if (tagsField) {
    tagsField.values = ["观影", "读书会", "讲座", "写作", "桌游", "投票", "其他"];
  }

  app.save(events);
}, (app) => {
  try {
    const events = app.findCollectionByNameOrId("events");
    events.fields.removeByName("event_type");
    events.fields.removeByName("linked_poll");
    const tagsField = events.fields.getByName("tags");
    if (tagsField) {
      tagsField.values = ["观影", "读书会", "讲座", "写作", "桌游", "其他"];
    }
    app.save(events);
  } catch (_) {}
});
