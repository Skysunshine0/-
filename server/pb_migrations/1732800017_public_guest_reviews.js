/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const staffExpr =
    "(@request.auth.status = 'approved' && (@request.auth.role = 'admin' || @request.auth.role = 'officer'))";

  // 1. work_ratings: keep user relation & historical rows intact, support guest rater_key
  const workRatings = app.findCollectionByNameOrId("work_ratings");
  const ratingUser = workRatings.fields.getByName("user");
  if (ratingUser) {
    ratingUser.required = false;
  }
  if (!workRatings.fields.getByName("rater_key")) {
    workRatings.fields.add(
      new TextField({
        name: "rater_key",
        required: false,
        max: 128,
        hidden: true,
      })
    );
  }
  workRatings.indexes = [
    "CREATE UNIQUE INDEX idx_work_ratings_work_user ON work_ratings (work, user) WHERE user != ''",
    "CREATE UNIQUE INDEX idx_work_ratings_work_rater_key ON work_ratings (work, rater_key) WHERE rater_key != ''",
    "CREATE INDEX idx_work_ratings_work ON work_ratings (work)",
  ];
  workRatings.listRule = staffExpr;
  workRatings.viewRule = staffExpr;
  workRatings.createRule = null; // All ratings go through POST /api/works/{id}/rate
  workRatings.updateRule = null;
  workRatings.deleteRule = staffExpr;
  app.save(workRatings);

  // 2. work_comments: keep user relation & historical rows intact, allow guest comments via POST /api/works/{id}/comments
  const workComments = app.findCollectionByNameOrId("work_comments");
  const commentUser = workComments.fields.getByName("user");
  if (commentUser) {
    commentUser.required = false;
  }
  const roleField = workComments.fields.getByName("author_role");
  if (roleField && Array.isArray(roleField.values) && !roleField.values.includes("guest")) {
    roleField.values = ["guest", ...roleField.values];
  }
  if (!workComments.fields.getByName("guest_key")) {
    workComments.fields.add(
      new TextField({
        name: "guest_key",
        required: false,
        max: 128,
        hidden: true,
      })
    );
  }
  workComments.indexes = [
    "CREATE INDEX idx_work_comments_work_created ON work_comments (work, created)",
    "CREATE INDEX idx_work_comments_user_created ON work_comments (user, created)",
    "CREATE INDEX idx_work_comments_guest_created ON work_comments (guest_key, created)",
  ];
  workComments.listRule = `work.published = true || ${staffExpr}`;
  workComments.viewRule = `work.published = true || ${staffExpr}`;
  workComments.createRule = staffExpr;
  workComments.updateRule = staffExpr;
  workComments.deleteRule = staffExpr;
  app.save(workComments);

  // 3. work_comment_likes: keep user relation intact, support guest liker_key
  const workCommentLikes = app.findCollectionByNameOrId("work_comment_likes");
  const likeUser = workCommentLikes.fields.getByName("user");
  if (likeUser) {
    likeUser.required = false;
  }
  if (!workCommentLikes.fields.getByName("liker_key")) {
    workCommentLikes.fields.add(
      new TextField({
        name: "liker_key",
        required: false,
        max: 128,
        hidden: true,
      })
    );
  }
  workCommentLikes.indexes = [
    "CREATE UNIQUE INDEX idx_work_comment_likes_unique ON work_comment_likes (comment, user) WHERE user != ''",
    "CREATE UNIQUE INDEX idx_work_comment_likes_liker_key ON work_comment_likes (comment, liker_key) WHERE liker_key != ''",
    "CREATE INDEX idx_work_comment_likes_comment ON work_comment_likes (comment)",
  ];
  workCommentLikes.listRule = staffExpr;
  workCommentLikes.viewRule = staffExpr;
  workCommentLikes.createRule = null; // All likes go through POST /api/work-comments/{id}/like
  workCommentLikes.updateRule = null;
  workCommentLikes.deleteRule = null;
  app.save(workCommentLikes);
}, () => {
  // Intentionally non-destructive down migration
});
