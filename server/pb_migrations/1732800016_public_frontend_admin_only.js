/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const staffExpr =
    "(@request.auth.status = 'approved' && (@request.auth.role = 'admin' || @request.auth.role = 'officer'))";
  const adminExpr = "(@request.auth.status = 'approved' && @request.auth.role = 'admin')";

  // 1. users: completely disable public registration; only management can update/view
  const users = app.findCollectionByNameOrId("users");
  users.listRule = `id = @request.auth.id || ${staffExpr}`;
  users.viewRule = `id = @request.auth.id || ${staffExpr}`;
  users.createRule = null; // Closed publicly; admins create handover staff via POST /api/admin/staff
  users.updateRule = `(${staffExpr} && id = @request.auth.id) || ${adminExpr}`;
  users.deleteRule = null;
  app.save(users);

  // 2. events: published events are 100% public without login; writes strictly require approved staff
  const events = app.findCollectionByNameOrId("events");
  events.listRule = `published = true || ${staffExpr}`;
  events.viewRule = `published = true || ${staffExpr}`;
  events.createRule = staffExpr;
  events.updateRule = staffExpr;
  events.deleteRule = staffExpr;
  app.save(events);

  // 3. polls: add hidden invite_code field for invite-code gated voting; writes strictly require approved staff
  const polls = app.findCollectionByNameOrId("polls");
  if (!polls.fields.getByName("invite_code")) {
    polls.fields.add(
      new TextField({
        name: "invite_code",
        required: false,
        max: 64,
        hidden: true,
      })
    );
  }
  polls.listRule = `published = true || ${staffExpr}`;
  polls.viewRule = `published = true || ${staffExpr}`;
  polls.createRule = staffExpr;
  polls.updateRule = staffExpr;
  polls.deleteRule = staffExpr;
  app.save(polls);

  // 4. poll_options: staff-only direct API access; public visitors always go through POST /api/polls/{id}/ballot
  const pollOptions = app.findCollectionByNameOrId("poll_options");
  pollOptions.listRule = staffExpr;
  pollOptions.viewRule = staffExpr;
  pollOptions.createRule = staffExpr;
  pollOptions.updateRule = staffExpr;
  pollOptions.deleteRule = staffExpr;
  app.save(pollOptions);

  // 5. votes: keep existing user relation & historical rows intact, support invite-code guest voter_key
  const votes = app.findCollectionByNameOrId("votes");
  const userField = votes.fields.getByName("user");
  if (userField) {
    userField.required = false;
  }
  if (!votes.fields.getByName("voter_key")) {
    votes.fields.add(
      new TextField({
        name: "voter_key",
        required: false,
        max: 128,
        hidden: true,
      })
    );
  }
  votes.indexes = [
    "CREATE UNIQUE INDEX idx_votes_poll_user ON votes (poll, user) WHERE user != ''",
    "CREATE UNIQUE INDEX idx_votes_poll_voter_key ON votes (poll, voter_key) WHERE voter_key != ''",
  ];
  votes.listRule = staffExpr;
  votes.viewRule = staffExpr;
  votes.createRule = null; // All votes submitted through hardened POST /api/polls/{id}/vote
  votes.updateRule = null;
  votes.deleteRule = null;
  app.save(votes);

  // 6. zine_issues & zine_articles: remove members_only login gate (still governed by global zine_public toggle)
  const zineIssues = app.findCollectionByNameOrId("zine_issues");
  zineIssues.listRule = `published = true || ${staffExpr}`;
  zineIssues.viewRule = `published = true || ${staffExpr}`;
  zineIssues.createRule = staffExpr;
  zineIssues.updateRule = staffExpr;
  zineIssues.deleteRule = staffExpr;
  app.save(zineIssues);

  const zineArticles = app.findCollectionByNameOrId("zine_articles");
  zineArticles.listRule = `issue.published = true || ${staffExpr}`;
  zineArticles.viewRule = `issue.published = true || ${staffExpr}`;
  zineArticles.createRule = staffExpr;
  zineArticles.updateRule = staffExpr;
  zineArticles.deleteRule = staffExpr;
  app.save(zineArticles);

  // 7. works & historical reviews: public read-only display, writes strictly staff-only
  const works = app.findCollectionByNameOrId("works");
  works.listRule = `published = true || ${staffExpr}`;
  works.viewRule = `published = true || ${staffExpr}`;
  works.createRule = staffExpr;
  works.updateRule = staffExpr;
  works.deleteRule = staffExpr;
  app.save(works);

  const workRatings = app.findCollectionByNameOrId("work_ratings");
  workRatings.listRule = staffExpr;
  workRatings.viewRule = staffExpr;
  workRatings.createRule = staffExpr;
  workRatings.updateRule = staffExpr;
  workRatings.deleteRule = staffExpr;
  app.save(workRatings);

  const workComments = app.findCollectionByNameOrId("work_comments");
  workComments.listRule = `work.published = true || ${staffExpr}`;
  workComments.viewRule = `work.published = true || ${staffExpr}`;
  workComments.createRule = staffExpr;
  workComments.updateRule = staffExpr;
  workComments.deleteRule = staffExpr;
  app.save(workComments);

  const workCommentLikes = app.findCollectionByNameOrId("work_comment_likes");
  workCommentLikes.listRule = staffExpr;
  workCommentLikes.viewRule = staffExpr;
  workCommentLikes.createRule = null;
  workCommentLikes.updateRule = null;
  workCommentLikes.deleteRule = null;
  app.save(workCommentLikes);

  // 8. Tighten login anti-bruteforce rate limit: max 6 auth attempts per 60s per real IP
  const settings = app.settings();
  settings.rateLimits.enabled = true;
  if (settings.rateLimits && settings.rateLimits.rules) {
    for (const rule of settings.rateLimits.rules) {
      if (rule.label === "*:auth") {
        rule.duration = 60;
        rule.maxRequests = 6;
      }
    }
  }
  app.save(settings);
}, () => {
  // Intentionally non-destructive down migration to protect historical data
});
