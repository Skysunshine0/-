/// <reference path="../pb_data/types.d.ts" />

// ============================================================================
// 1. Users: Management-Only Auth, Public Registration Closed & Anti-Lockout
// ============================================================================

onRecordEnrich((e) => {
  if (e.requestInfo && e.requestInfo.auth) {
    const role = e.requestInfo.auth.getString("role");
    const status = e.requestInfo.auth.getString("status");
    if (status === "approved" && (role === "admin" || role === "officer")) {
      e.record.ignoreEmailVisibility(true);
    }
  }
  e.next();
}, "users");

onRecordCreateRequest((e) => {
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }
  throw new ForbiddenError("本站已关闭公开注册，前台免登访问；管理层账号请由超级管理员在后台创建");
}, "users");

onRecordAuthWithPasswordRequest((e) => {
  if (e.record && e.record.validatePassword(e.password)) {
    const role = e.record.getString("role");
    const status = e.record.getString("status");
    if (status !== "approved" || (role !== "admin" && role !== "officer")) {
      throw new ForbiddenError("当前站点仅开放管理层登录，普通访客免登即可浏览前台内容");
    }
  }
  e.next();
}, "users");

onRecordAuthRefreshRequest((e) => {
  if (e.record) {
    const role = e.record.getString("role");
    const status = e.record.getString("status");
    if (status !== "approved" || (role !== "admin" && role !== "officer")) {
      throw new ForbiddenError("当前登录凭证已失效或无管理层权限");
    }
  }
  e.next();
}, "users");

onRecordUpdateRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }

  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("仅管理层有权修改账号资料");
  }

  const orig = e.record.original();
  const origRole = orig.getString("role") || "member";
  const origStatus = orig.getString("status") || "pending";
  const actor = e.auth;
  const actorRole = actor.getString("role");

  // Always preserve qq_openid
  e.record.set("qq_openid", orig.getString("qq_openid"));

  // Branch A: Admin managing another account
  if (actor.id !== orig.id) {
    if (actorRole !== "admin") {
      throw new ForbiddenError("仅超级管理员可管理其他账号");
    }

    const nextRole = e.record.getString("role") || origRole;
    if (!["member", "officer", "admin"].includes(nextRole)) {
      throw new BadRequestError("无效的角色类型");
    }
    const nextStatus = e.record.getString("status") || origStatus;
    if (!["incomplete", "pending", "approved", "rejected", "banned"].includes(nextStatus)) {
      throw new BadRequestError("无效的账号状态");
    }

    // Prevent removing/disabling the last active admin
    if (origRole === "admin" && origStatus === "approved" && (nextRole !== "admin" || nextStatus !== "approved")) {
      const cnt = new DynamicModel({ count: 0 });
      e.app
        .db()
        .newQuery("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND status = 'approved'")
        .one(cnt);
      if (cnt.count <= 1) {
        throw new BadRequestError("至少保留一名处于启用状态的超级管理员，防止后台锁死");
      }
    }

    const sid = String(e.record.get("student_id") || "").trim();
    if (sid && !/^\d{10,12}$/.test(sid)) {
      throw new BadRequestError("学号格式不正确，请输入 10 到 12 位数字");
    }
    e.record.set("student_id", sid);

    const qq = String(e.record.get("qq") || "").trim();
    if (qq && !/^[1-9]\d{4,11}$/.test(qq)) {
      throw new BadRequestError("QQ 号格式不正确，请输入 5 到 12 位数字");
    }
    e.record.set("qq", qq);

    e.record.set("role", nextRole);
    e.record.set("status", nextStatus);
    if (nextStatus === "approved" && !orig.getString("profile_locked_at")) {
      e.record.set("profile_locked_at", new Date().toISOString().replace("T", " "));
    } else {
      e.record.set("profile_locked_at", orig.get("profile_locked_at"));
    }

    e.next();
    return;
  }

  // Branch B: Staff editing their own profile (lock role/status/student_id/qq)
  e.record.set("role", origRole);
  e.record.set("status", origStatus);
  e.record.set("student_id", orig.getString("student_id"));
  e.record.set("qq", orig.getString("qq"));
  e.record.set("profile_locked_at", orig.get("profile_locked_at"));

  e.next();
}, "users");

// ============================================================================
// 2. Invite-Code Gated Voting & Public Results Routes
// ============================================================================

onRecordCreateRequest((e) => {
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }
  throw new ForbiddenError("请通过标准投票接口提交选票");
}, "votes");

routerAdd("POST", "/api/polls/{id}/ballot", (e) => {
  const {
    isApprovedStaffAuth,
    normalizeInviteCode,
    buildSafePollPayload,
    computePollResults,
  } = require(`${__hooks}/sf_helpers.js`);

  const pollId = e.request.pathValue("id");
  let poll;
  try {
    poll = e.app.findRecordById("polls", pollId);
  } catch (_) {
    throw new NotFoundError("投票不存在");
  }

  const isStaff = isApprovedStaffAuth(e);
  if (!poll.getBool("published") && !isStaff) {
    throw new NotFoundError("投票不存在");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const expectedCode = normalizeInviteCode(poll.getString("invite_code"));
  const submittedCode = normalizeInviteCode(body.invite_code || e.request.header.get("X-Poll-Invite-Code"));
  const voterToken = String(body.voter_token || e.request.header.get("X-Voter-Token") || "").trim();

  if (expectedCode && !isStaff) {
    if (!submittedCode) {
      return e.json(200, {
        poll: buildSafePollPayload(poll),
        requires_invite_code: true,
        unlocked: false,
        options: [],
        results: {
          poll_id: pollId,
          unlocked: false,
          requires_invite_code: true,
          visible: false,
          reason: "请输入本次投票的预设邀请码后进入",
          has_voted: false,
          my_choices: [],
          total_voters: 0,
          items: [],
        },
      });
    }
    if (submittedCode !== expectedCode) {
      throw new ForbiddenError("邀请码不正确，请核对后重试");
    }
  }

  const options = e.app.findRecordsByFilter(
    "poll_options",
    "poll = {:pollId}",
    "sort,created",
    100,
    0,
    { pollId }
  );

  let voterKey = "";
  let userId = "";
  if (isStaff && e.auth) {
    userId = e.auth.id;
    voterKey = "user:" + e.auth.id;
  } else if (voterToken.length >= 16 && voterToken.length <= 128) {
    voterKey = "guest:" + $security.sha256(pollId + ":" + voterToken);
  }

  const results = computePollResults(e.app, poll, voterKey, userId, isStaff);

  return e.json(200, {
    poll: buildSafePollPayload(poll),
    requires_invite_code: Boolean(expectedCode),
    unlocked: true,
    options,
    results,
  });
});

routerAdd("POST", "/api/polls/{id}/vote", (e) => {
  const {
    isApprovedStaffAuth,
    normalizeInviteCode,
    computePollResults,
  } = require(`${__hooks}/sf_helpers.js`);

  const pollId = e.request.pathValue("id");
  let poll;
  try {
    poll = e.app.findRecordById("polls", pollId);
  } catch (_) {
    throw new NotFoundError("投票不存在");
  }

  const isStaff = isApprovedStaffAuth(e);
  if (!poll.getBool("published")) {
    throw new ForbiddenError("该投票尚未发布");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const expectedCode = normalizeInviteCode(poll.getString("invite_code"));
  const submittedCode = normalizeInviteCode(body.invite_code || e.request.header.get("X-Poll-Invite-Code"));

  if (expectedCode && !isStaff) {
    if (!submittedCode || submittedCode !== expectedCode) {
      throw new ForbiddenError("邀请码不正确，无法提交选票");
    }
  }

  // Server time window validation (UTC)
  const nowMs = Date.now();
  const startMs = Date.parse(poll.getDateTime("start_at").string().replace(" ", "T"));
  const endMs = Date.parse(poll.getDateTime("end_at").string().replace(" ", "T"));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    throw new BadRequestError("投票时间配置异常");
  }
  if (nowMs < startMs) {
    throw new BadRequestError("投票尚未开始");
  }
  if (nowMs >= endMs) {
    throw new BadRequestError("投票已截止");
  }

  const rawOptions = Array.isArray(body.options) ? body.options.map((x) => String(x || "").trim()) : [];
  const uniqueOptions = Array.from(new Set(rawOptions.filter(Boolean)));
  if (uniqueOptions.length === 0) {
    throw new BadRequestError("请至少选择一个候选作品");
  }

  const mode = poll.getString("mode");
  const maxChoices = mode === "single" ? 1 : Math.max(1, poll.getInt("max_choices") || 1);
  if (mode === "single" && uniqueOptions.length !== 1) {
    throw new BadRequestError("本投票为单选，只能选择 1 项");
  }
  if (uniqueOptions.length > maxChoices) {
    throw new BadRequestError("最多只能选择 " + maxChoices + " 项");
  }

  for (const optId of uniqueOptions) {
    let opt;
    try {
      opt = e.app.findRecordById("poll_options", optId);
    } catch (_) {
      throw new BadRequestError("包含无效的候选项");
    }
    if (opt.getString("poll") !== pollId) {
      throw new BadRequestError("候选项不属于当前投票");
    }
  }

  let userId = "";
  let voterKey = "";
  if (isStaff && e.auth) {
    userId = e.auth.id;
    voterKey = "user:" + e.auth.id;
  } else {
    const voterToken = String(body.voter_token || e.request.header.get("X-Voter-Token") || "").trim();
    if (voterToken.length < 16 || voterToken.length > 128) {
      throw new BadRequestError("缺少有效的投票凭证，请刷新页面后重试");
    }
    voterKey = "guest:" + $security.sha256(pollId + ":" + voterToken);
  }

  // Check duplicate vote explicitly for clear message
  let duplicate = null;
  try {
    duplicate = e.app.findFirstRecordByFilter(
      "votes",
      "poll = {:poll} && voter_key = {:vk}",
      { poll: pollId, vk: voterKey }
    );
  } catch (_) {}
  if (!duplicate && userId) {
    try {
      duplicate = e.app.findFirstRecordByFilter(
        "votes",
        "poll = {:poll} && user = {:uid}",
        { poll: pollId, uid: userId }
      );
    } catch (_) {}
  }
  if (duplicate) {
    throw new BadRequestError("你已经投过票了，每人限投一次");
  }

  const votesCol = e.app.findCollectionByNameOrId("votes");
  const voteRec = new Record(votesCol);
  voteRec.set("poll", pollId);
  if (userId) voteRec.set("user", userId);
  voteRec.set("voter_key", voterKey);
  voteRec.set("options", uniqueOptions);
  e.app.save(voteRec);

  const results = computePollResults(e.app, poll, voterKey, userId, isStaff);
  return e.json(200, {
    ok: true,
    vote_id: voteRec.id,
    results,
  });
});

routerAdd("GET", "/api/polls/{id}/results", (e) => {
  const {
    isApprovedStaffAuth,
    normalizeInviteCode,
    computePollResults,
  } = require(`${__hooks}/sf_helpers.js`);

  const pollId = e.request.pathValue("id");

  let poll;
  try {
    poll = e.app.findRecordById("polls", pollId);
  } catch (_) {
    throw new NotFoundError("投票不存在");
  }

  const isStaff = isApprovedStaffAuth(e);
  if (!poll.getBool("published") && !isStaff) {
    throw new NotFoundError("投票不存在");
  }

  const expectedCode = normalizeInviteCode(poll.getString("invite_code"));
  const submittedCode = normalizeInviteCode(
    e.request.header.get("X-Poll-Invite-Code") || e.request.url.query().get("invite_code")
  );

  if (expectedCode && !isStaff && submittedCode !== expectedCode) {
    return e.json(200, {
      poll_id: pollId,
      unlocked: false,
      requires_invite_code: true,
      visible: false,
      reason: "请输入本次投票的预设邀请码后查看",
      has_voted: false,
      my_choices: [],
      total_voters: 0,
      items: [],
    });
  }

  const voterToken = String(
    e.request.header.get("X-Voter-Token") || e.request.url.query().get("voter_token") || ""
  ).trim();
  let voterKey = "";
  let userId = "";
  if (isStaff && e.auth) {
    userId = e.auth.id;
    voterKey = "user:" + e.auth.id;
  } else if (voterToken.length >= 16 && voterToken.length <= 128) {
    voterKey = "guest:" + $security.sha256(pollId + ":" + voterToken);
  }

  return e.json(200, computePollResults(e.app, poll, voterKey, userId, isStaff));
});

routerAdd("GET", "/api/admin/polls/codes", (e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("仅管理层有权查看投票邀请码");
  }
  const allPolls = e.app.findRecordsByFilter("polls", "id != ''", "-created", 500, 0);
  const codes = {};
  for (const p of allPolls) {
    codes[p.id] = p.getString("invite_code") || "";
  }
  return e.json(200, { codes });
});

routerAdd("POST", "/api/admin/polls/{id}/invite-code", (e) => {
  const { isApprovedStaffAuth, normalizeInviteCode } = require(`${__hooks}/sf_helpers.js`);
  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("仅管理层有权设置投票邀请码");
  }

  const pollId = e.request.pathValue("id");
  let poll;
  try {
    poll = e.app.findRecordById("polls", pollId);
  } catch (_) {
    throw new NotFoundError("投票不存在");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const code = normalizeInviteCode(body.invite_code);
  if (code.length > 64) {
    throw new BadRequestError("邀请码长度不能超过 64 位");
  }

  poll.set("invite_code", code);
  e.app.save(poll);

  return e.json(200, {
    ok: true,
    poll_id: poll.id,
    invite_code: code,
  });
});

// ============================================================================
// 3. Custom Route: GET /api/sf/stats (Public Homepage HUD aggregate metrics)
// ============================================================================

routerAdd("GET", "/api/sf/stats", (e) => {
  const eventsCount = new DynamicModel({ count: 0 });
  const pollsCount = new DynamicModel({ count: 0 });
  const zinesCount = new DynamicModel({ count: 0 });
  const worksCount = new DynamicModel({ count: 0 });
  const workCommentsCount = new DynamicModel({ count: 0 });

  e.app.db().newQuery("SELECT COUNT(*) AS count FROM events WHERE published = 1").one(eventsCount);
  e.app.db().newQuery("SELECT COUNT(*) AS count FROM polls WHERE published = 1").one(pollsCount);
  e.app.db().newQuery("SELECT COUNT(*) AS count FROM zine_issues WHERE published = 1").one(zinesCount);
  e.app.db().newQuery("SELECT COUNT(*) AS count FROM works WHERE published = 1").one(worksCount);
  e.app.db().newQuery("SELECT COUNT(*) AS count FROM work_comments").one(workCommentsCount);

  let zinePublic = false;
  try {
    const rec = e.app.findFirstRecordByFilter("site_settings", "key = 'zine_public'");
    zinePublic = rec.getString("value") === "true";
  } catch (_) {}

  let ongoingPolls = 0;
  try {
    const allPubPolls = e.app.findRecordsByFilter("polls", "published = true");
    const nowMs = Date.now();
    for (const p of allPubPolls) {
      const s = Date.parse(p.getDateTime("start_at").string().replace(" ", "T"));
      const end = Date.parse(p.getDateTime("end_at").string().replace(" ", "T"));
      if (Number.isFinite(s) && Number.isFinite(end) && nowMs >= s && nowMs < end) {
        ongoingPolls++;
      }
    }
  } catch (_) {}

  return e.json(200, {
    events: eventsCount.count,
    polls: pollsCount.count,
    ongoing_polls: ongoingPolls,
    zines: zinesCount.count,
    works: worksCount.count,
    work_comments: workCommentsCount.count,
    zine_public: zinePublic,
    server_time: new Date().toISOString(),
  });
});

// ============================================================================
// 4. Zine Lock Guard: When zine_public != 'true', only approved staff can preview
// ============================================================================

onRecordsListRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  let zinePublic = false;
  try {
    const rec = e.app.findFirstRecordByFilter("site_settings", "key = 'zine_public'");
    zinePublic = rec.getString("value") === "true";
  } catch (_) {}

  if (!zinePublic && !isApprovedStaffAuth(e)) {
    throw new ForbiddenError("社刊栏目暂未开放，正在整理排版中");
  }
  e.next();
}, "zine_issues", "zine_articles");

onRecordViewRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  let zinePublic = false;
  try {
    const rec = e.app.findFirstRecordByFilter("site_settings", "key = 'zine_public'");
    zinePublic = rec.getString("value") === "true";
  } catch (_) {}

  if (!zinePublic && !isApprovedStaffAuth(e)) {
    throw new ForbiddenError("社刊栏目暂未开放，正在整理排版中");
  }
  e.next();
}, "zine_issues", "zine_articles");

// ============================================================================
// 5. Work Reviews: Public Guest Rating, Commenting, Liking & Staff Moderation
// ============================================================================

onRecordCreateRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }
  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("请通过标准评鉴接口提交评分");
  }
  e.next();
}, "work_ratings");

onRecordUpdateRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }
  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("请通过标准评鉴接口修改评分");
  }
  e.next();
}, "work_ratings");

onRecordCreateRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }
  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("请通过标准评鉴接口发表评论");
  }
  e.next();
}, "work_comments");

onRecordUpdateRequest((e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (e.hasSuperuserAuth()) {
    e.next();
    return;
  }
  if (!isApprovedStaffAuth(e)) {
    throw new ForbiddenError("仅管理层可维护评议楼层");
  }

  const orig = e.record.original();
  const content = String(e.record.getString("content") || "").trim();
  if (content.length < 2) throw new BadRequestError("评论内容至少需要 2 个字");
  if (content.length > 2000) throw new BadRequestError("评论内容不能超过 2000 字");

  e.record.set("work", orig.getString("work"));
  e.record.set("user", orig.getString("user"));
  e.record.set("guest_key", orig.getString("guest_key"));
  e.record.set("author_name", orig.getString("author_name"));
  e.record.set("author_tag", orig.getString("author_tag"));
  e.record.set("author_role", orig.getString("author_role"));
  e.record.set("floor", orig.getInt("floor"));
  e.record.set("parent", orig.getString("parent"));
  e.record.set("reply_to_floor", orig.getInt("reply_to_floor"));
  e.record.set("reply_to_author", orig.getString("reply_to_author"));
  e.record.set("reply_to_excerpt", orig.getString("reply_to_excerpt"));
  e.record.set("pinned", e.record.getBool("pinned"));
  e.record.set("rating", orig.getInt("rating"));
  e.record.set("content", content);
  e.record.set("edited", orig.getBool("edited") || content !== orig.getString("content"));

  e.next();
}, "work_comments");

routerAdd("GET", "/api/works/summary", (e) => {
  const { resolveReviewActor } = require(`${__hooks}/sf_helpers.js`);
  const actor = resolveReviewActor(e, null);

  const ratingRows = arrayOf(
    new DynamicModel({ work: "", rating_count: 0, stars_sum: 0 })
  );
  e.app
    .db()
    .newQuery(
      "SELECT work, COUNT(*) AS rating_count, COALESCE(SUM(stars), 0) AS stars_sum FROM work_ratings GROUP BY work"
    )
    .all(ratingRows);

  const commentRows = arrayOf(new DynamicModel({ work: "", comment_count: 0 }));
  e.app
    .db()
    .newQuery("SELECT work, COUNT(*) AS comment_count FROM work_comments GROUP BY work")
    .all(commentRows);

  const items = {};
  for (const r of ratingRows) {
    const cnt = r.rating_count || 0;
    const avg = cnt > 0 ? Math.round(((r.stars_sum || 0) / cnt) * 10) / 10 : 0;
    items[r.work] = { avg_rating: avg, rating_count: cnt, comment_count: 0, my_rating: 0 };
  }
  for (const c of commentRows) {
    if (!items[c.work]) {
      items[c.work] = { avg_rating: 0, rating_count: 0, comment_count: 0, my_rating: 0 };
    }
    items[c.work].comment_count = c.comment_count || 0;
  }

  if (actor.actorKey || actor.userId) {
    const myRows = arrayOf(new DynamicModel({ work: "", stars: 0 }));
    if (actor.userId) {
      e.app
        .db()
        .newQuery("SELECT work, stars FROM work_ratings WHERE user = {:uid} OR rater_key = {:ak}")
        .bind({ uid: actor.userId, ak: actor.actorKey })
        .all(myRows);
    } else {
      e.app
        .db()
        .newQuery("SELECT work, stars FROM work_ratings WHERE rater_key = {:ak}")
        .bind({ ak: actor.actorKey })
        .all(myRows);
    }
    for (const m of myRows) {
      if (!items[m.work]) {
        items[m.work] = { avg_rating: 0, rating_count: 0, comment_count: 0, my_rating: 0 };
      }
      items[m.work].my_rating = m.stars || 0;
    }
  }

  return e.json(200, { items });
});

routerAdd("GET", "/api/works/{id}/summary", (e) => {
  const { resolveReviewActor, deriveGuestCallsign } = require(`${__hooks}/sf_helpers.js`);
  const workId = e.request.pathValue("id");

  let work;
  try {
    work = e.app.findRecordById("works", workId);
  } catch (_) {
    throw new NotFoundError("作品不存在");
  }

  const actor = resolveReviewActor(e, null);
  if (!work.getBool("published") && !actor.isStaff) {
    throw new NotFoundError("作品不存在");
  }

  const distRows = arrayOf(new DynamicModel({ stars: 0, count: 0 }));
  e.app
    .db()
    .newQuery("SELECT stars, COUNT(*) AS count FROM work_ratings WHERE work = {:workId} GROUP BY stars")
    .bind({ workId })
    .all(distRows);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingCount = 0;
  let starsSum = 0;
  for (const row of distRows) {
    const s = Number(row.stars);
    const cnt = row.count || 0;
    if (s >= 1 && s <= 5) {
      distribution[s] = cnt;
      ratingCount += cnt;
      starsSum += s * cnt;
    }
  }
  const avgRating = ratingCount > 0 ? Math.round((starsSum / ratingCount) * 10) / 10 : 0;

  const commentCountModel = new DynamicModel({ count: 0 });
  e.app
    .db()
    .newQuery("SELECT COUNT(*) AS count FROM work_comments WHERE work = {:workId}")
    .bind({ workId })
    .one(commentCountModel);

  const likeRows = arrayOf(new DynamicModel({ comment_id: "", count: 0 }));
  e.app
    .db()
    .newQuery(
      "SELECT l.comment AS comment_id, COUNT(*) AS count FROM work_comment_likes l INNER JOIN work_comments c ON c.id = l.comment WHERE c.work = {:workId} GROUP BY l.comment"
    )
    .bind({ workId })
    .all(likeRows);

  const likeCounts = {};
  for (const l of likeRows) {
    likeCounts[l.comment_id] = l.count || 0;
  }

  let myRating = 0;
  const myLikes = [];
  if (actor.actorKey || actor.userId) {
    let myRec = null;
    if (actor.actorKey) {
      try {
        myRec = e.app.findFirstRecordByFilter(
          "work_ratings",
          "work = {:work} && rater_key = {:ak}",
          { work: workId, ak: actor.actorKey }
        );
      } catch (_) {}
    }
    if (!myRec && actor.userId) {
      try {
        myRec = e.app.findFirstRecordByFilter(
          "work_ratings",
          "work = {:work} && user = {:uid}",
          { work: workId, uid: actor.userId }
        );
      } catch (_) {}
    }
    if (myRec) {
      myRating = myRec.getInt("stars") || 0;
    }

    const myLikeRows = arrayOf(new DynamicModel({ comment_id: "" }));
    if (actor.userId) {
      e.app
        .db()
        .newQuery(
          "SELECT DISTINCT l.comment AS comment_id FROM work_comment_likes l INNER JOIN work_comments c ON c.id = l.comment WHERE c.work = {:workId} AND (l.user = {:uid} OR l.liker_key = {:ak})"
        )
        .bind({ workId, uid: actor.userId, ak: actor.actorKey })
        .all(myLikeRows);
    } else {
      e.app
        .db()
        .newQuery(
          "SELECT DISTINCT l.comment AS comment_id FROM work_comment_likes l INNER JOIN work_comments c ON c.id = l.comment WHERE c.work = {:workId} AND l.liker_key = {:ak}"
        )
        .bind({ workId, ak: actor.actorKey })
        .all(myLikeRows);
    }

    for (const row of myLikeRows) {
      myLikes.push(row.comment_id);
    }
  }

  return e.json(200, {
    work_id: workId,
    avg_rating: avgRating,
    rating_count: ratingCount,
    comment_count: commentCountModel.count || 0,
    distribution,
    my_rating: myRating,
    my_callsign: actor.isStaff ? "" : deriveGuestCallsign(actor.actorKey),
    like_counts: likeCounts,
    my_likes: myLikes,
  });
});

routerAdd("POST", "/api/works/{id}/rate", (e) => {
  const { resolveReviewActor } = require(`${__hooks}/sf_helpers.js`);

  const workId = e.request.pathValue("id");
  let work;
  try {
    work = e.app.findRecordById("works", workId);
  } catch (_) {
    throw new NotFoundError("作品不存在");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const actor = resolveReviewActor(e, body);

  if (!work.getBool("published") && !actor.isStaff) {
    throw new NotFoundError("作品不存在");
  }
  if (!actor.isStaff && !work.getBool("allow_comments")) {
    throw new ForbiddenError("该作品已关闭评分与评论");
  }
  if (!actor.actorKey) {
    throw new BadRequestError("缺少有效的访客凭证，请刷新页面后重试");
  }

  const stars = Number(body.stars);
  if (!Number.isInteger(stars) || stars < 0 || stars > 5) {
    throw new BadRequestError("评分必须为 0 到 5 的整数（0 表示取消评分）");
  }

  let existing = null;
  try {
    existing = e.app.findFirstRecordByFilter(
      "work_ratings",
      "work = {:work} && rater_key = {:ak}",
      { work: workId, ak: actor.actorKey }
    );
  } catch (_) {}
  if (!existing && actor.userId) {
    try {
      existing = e.app.findFirstRecordByFilter(
        "work_ratings",
        "work = {:work} && user = {:uid}",
        { work: workId, uid: actor.userId }
      );
    } catch (_) {}
  }

  if (stars === 0) {
    if (existing) e.app.delete(existing);
  } else if (existing) {
    existing.set("stars", stars);
    if (!existing.getString("rater_key")) existing.set("rater_key", actor.actorKey);
    e.app.save(existing);
  } else {
    const ratingsCol = e.app.findCollectionByNameOrId("work_ratings");
    const rec = new Record(ratingsCol);
    rec.set("work", workId);
    if (actor.userId) rec.set("user", actor.userId);
    rec.set("rater_key", actor.actorKey);
    rec.set("stars", stars);
    e.app.save(rec);
  }

  const distRows = arrayOf(new DynamicModel({ stars: 0, count: 0 }));
  e.app
    .db()
    .newQuery("SELECT stars, COUNT(*) AS count FROM work_ratings WHERE work = {:workId} GROUP BY stars")
    .bind({ workId })
    .all(distRows);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingCount = 0;
  let starsSum = 0;
  for (const row of distRows) {
    const s = Number(row.stars);
    const cnt = row.count || 0;
    if (s >= 1 && s <= 5) {
      distribution[s] = cnt;
      ratingCount += cnt;
      starsSum += s * cnt;
    }
  }
  const avgRating = ratingCount > 0 ? Math.round((starsSum / ratingCount) * 10) / 10 : 0;

  return e.json(200, {
    work_id: workId,
    my_rating: stars,
    avg_rating: avgRating,
    rating_count: ratingCount,
    distribution,
  });
});

routerAdd("POST", "/api/works/{id}/comments", (e) => {
  const {
    resolveReviewActor,
    deriveGuestCallsign,
    sanitizeAndValidateGuestNickname,
  } = require(`${__hooks}/sf_helpers.js`);

  const workId = e.request.pathValue("id");
  let work;
  try {
    work = e.app.findRecordById("works", workId);
  } catch (_) {
    throw new NotFoundError("作品不存在");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const actor = resolveReviewActor(e, body);

  if (!work.getBool("published") && !actor.isStaff) {
    throw new NotFoundError("作品不存在");
  }
  if (!actor.isStaff && !work.getBool("allow_comments")) {
    throw new ForbiddenError("该作品讨论区已关闭");
  }
  if (!actor.actorKey) {
    throw new BadRequestError("缺少有效的访客凭证，请刷新页面后重试");
  }

  const content = String(body.content || "").trim();
  if (content.length < 2) throw new BadRequestError("评论内容至少需要 2 个字");
  if (content.length > 2000) throw new BadRequestError("评论内容不能超过 2000 字");

  const rawRating = body.rating;
  const rating = rawRating === null || rawRating === undefined || rawRating === "" ? 0 : Number(rawRating);
  if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
    throw new BadRequestError("附带评分必须为 0 到 5 的整数");
  }

  // Anti-spam cooldown & duplicate check for guest visitors
  if (!actor.isStaff) {
    try {
      const recentList = e.app.findRecordsByFilter(
        "work_comments",
        "guest_key = {:gk}",
        "-created",
        3,
        0,
        { gk: actor.actorKey }
      );
      if (recentList && recentList.length > 0) {
        const latest = recentList[0];
        const latestMs = Date.parse(latest.getDateTime("created").string().replace(" ", "T"));
        if (Number.isFinite(latestMs) && Date.now() - latestMs < 10000) {
          throw new TooManyRequestsError("发言太快了，请稍等 10 秒后再试");
        }
        for (const item of recentList) {
          const itemMs = Date.parse(item.getDateTime("created").string().replace(" ", "T"));
          if (
            item.getString("work") === workId &&
            item.getString("content").trim() === content &&
            Number.isFinite(itemMs) &&
            Date.now() - itemMs < 300000
          ) {
            throw new BadRequestError("请勿重复发送相同评论内容");
          }
        }
      }
    } catch (err) {
      if (err && (err.status === 429 || err.status === 400)) throw err;
    }
  }

  const parentId = String(body.parent || "").trim();
  let replyToFloor = 0;
  let replyToAuthor = "";
  let replyToExcerpt = "";
  if (parentId) {
    let parentRec;
    try {
      parentRec = e.app.findRecordById("work_comments", parentId);
    } catch (_) {
      throw new BadRequestError("被回复的楼层不存在或已被删除");
    }
    if (parentRec.getString("work") !== workId) {
      throw new BadRequestError("被回复的楼层不属于当前作品");
    }
    const parentRaw = String(parentRec.getString("content") || "").replace(/\s+/g, " ").trim();
    const parentName = parentRec.getString("author_name") || "观星者";
    const parentTag = parentRec.getString("author_tag") || "";
    replyToFloor = parentRec.getInt("floor");
    replyToAuthor = parentTag ? parentName + " · " + parentTag : parentName;
    replyToExcerpt = parentRaw.length > 60 ? parentRaw.slice(0, 60) + "…" : parentRaw;
  }

  let authorName = "观星者";
  let authorTag = "";
  let authorRole = "guest";
  if (actor.isStaff && e.auth) {
    authorName = e.auth.getString("name") || "协会编辑部";
    authorRole = e.auth.getString("role") || "officer";
  } else {
    authorName = sanitizeAndValidateGuestNickname(body.author_name);
    authorTag = deriveGuestCallsign(actor.actorKey);
  }

  const maxFloorModel = new DynamicModel({ max_floor: 0 });
  e.app
    .db()
    .newQuery("SELECT COALESCE(MAX(floor), 0) AS max_floor FROM work_comments WHERE work = {:workId}")
    .bind({ workId })
    .one(maxFloorModel);

  const commentsCol = e.app.findCollectionByNameOrId("work_comments");
  const rec = new Record(commentsCol);
  rec.set("work", workId);
  if (actor.userId) rec.set("user", actor.userId);
  rec.set("guest_key", actor.actorKey);
  rec.set("author_name", authorName);
  rec.set("author_tag", authorTag);
  rec.set("author_role", authorRole);
  rec.set("floor", (maxFloorModel.max_floor || 0) + 1);
  rec.set("rating", rating);
  rec.set("content", content);
  rec.set("parent", parentId);
  rec.set("reply_to_floor", replyToFloor);
  rec.set("reply_to_author", replyToAuthor);
  rec.set("reply_to_excerpt", replyToExcerpt);
  rec.set("pinned", false);
  rec.set("edited", false);
  e.app.save(rec);

  if (rating >= 1 && rating <= 5) {
    let existing = null;
    try {
      existing = e.app.findFirstRecordByFilter(
        "work_ratings",
        "work = {:work} && rater_key = {:ak}",
        { work: workId, ak: actor.actorKey }
      );
    } catch (_) {}
    if (!existing && actor.userId) {
      try {
        existing = e.app.findFirstRecordByFilter(
          "work_ratings",
          "work = {:work} && user = {:uid}",
          { work: workId, uid: actor.userId }
        );
      } catch (_) {}
    }
    if (existing) {
      existing.set("stars", rating);
      if (!existing.getString("rater_key")) existing.set("rater_key", actor.actorKey);
      e.app.save(existing);
    } else {
      const ratingsCol = e.app.findCollectionByNameOrId("work_ratings");
      const rRec = new Record(ratingsCol);
      rRec.set("work", workId);
      if (actor.userId) rRec.set("user", actor.userId);
      rRec.set("rater_key", actor.actorKey);
      rRec.set("stars", rating);
      e.app.save(rRec);
    }
  }

  return e.json(200, {
    ok: true,
    record: rec,
  });
});

routerAdd("POST", "/api/work-comments/{id}/like", (e) => {
  const { resolveReviewActor } = require(`${__hooks}/sf_helpers.js`);

  const commentId = e.request.pathValue("id");
  let comment;
  try {
    comment = e.app.findRecordById("work_comments", commentId);
  } catch (_) {
    throw new NotFoundError("评论不存在或已被删除");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const actor = resolveReviewActor(e, body);

  if (!actor.isStaff) {
    try {
      const work = e.app.findRecordById("works", comment.getString("work"));
      if (!work.getBool("published")) {
        throw new NotFoundError("评论不存在或已被删除");
      }
    } catch (_) {
      throw new NotFoundError("评论不存在或已被删除");
    }
  }
  if (!actor.actorKey) {
    throw new BadRequestError("缺少有效的访客凭证，请刷新页面后重试");
  }

  let existing = null;
  try {
    existing = e.app.findFirstRecordByFilter(
      "work_comment_likes",
      "comment = {:cid} && liker_key = {:ak}",
      { cid: commentId, ak: actor.actorKey }
    );
  } catch (_) {}
  if (!existing && actor.userId) {
    try {
      existing = e.app.findFirstRecordByFilter(
        "work_comment_likes",
        "comment = {:cid} && user = {:uid}",
        { cid: commentId, uid: actor.userId }
      );
    } catch (_) {}
  }

  let liked = false;
  if (existing) {
    e.app.delete(existing);
    liked = false;
  } else {
    const likesCol = e.app.findCollectionByNameOrId("work_comment_likes");
    const rec = new Record(likesCol);
    rec.set("comment", commentId);
    if (actor.userId) rec.set("user", actor.userId);
    rec.set("liker_key", actor.actorKey);
    e.app.save(rec);
    liked = true;
  }

  const countModel = new DynamicModel({ count: 0 });
  e.app
    .db()
    .newQuery("SELECT COUNT(*) AS count FROM work_comment_likes WHERE comment = {:cid}")
    .bind({ cid: commentId })
    .one(countModel);

  return e.json(200, {
    comment_id: commentId,
    liked,
    likes_count: countModel.count || 0,
  });
});

// ============================================================================
// 6. Management Security & Handover Routes (Change Password, Add Staff, Reset)
// ============================================================================

routerAdd("POST", "/api/auth/change-password", (e) => {
  const { isApprovedStaffAuth } = require(`${__hooks}/sf_helpers.js`);
  if (!isApprovedStaffAuth(e) || !e.auth) {
    throw new ForbiddenError("仅已认证的管理层账号可修改密码");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const oldPassword = String(body.oldPassword || "");
  const newPassword = String(body.newPassword || "");
  const confirmPassword = String(body.confirmPassword || "");

  if (!oldPassword) throw new BadRequestError("请输入当前密码");
  if (newPassword.length < 8) throw new BadRequestError("新密码至少需要 8 位字符");
  if (newPassword.length > 72) throw new BadRequestError("新密码长度不能超过 72 位");
  if (newPassword !== confirmPassword) throw new BadRequestError("两次输入的新密码不一致");
  if (newPassword === oldPassword) throw new BadRequestError("新密码不能与当前密码相同");

  const user = e.app.findRecordById("users", e.auth.id);
  if (!user.validatePassword(oldPassword)) {
    throw new BadRequestError("当前密码不正确，请重新输入");
  }

  user.setPassword(newPassword);
  user.refreshTokenKey();
  e.app.save(user);

  const token = user.newAuthToken();
  user.ignoreEmailVisibility(true);
  try {
    e.app.expandRecord(user, ["college"], null);
  } catch (_) {}

  return e.json(200, {
    ok: true,
    token,
    record: user,
    message: "密码修改成功，旧登录凭证已失效",
  });
});

routerAdd("POST", "/api/auth/forgot-password", () => {
  throw new ForbiddenError("公开找回密码已关闭；管理层忘密请联系超级管理员重置或通过服务器运维通道恢复");
});

routerAdd("POST", "/api/admin/staff", (e) => {
  const { isApprovedAdminAuth } = require(`${__hooks}/sf_helpers.js`);
  if (!isApprovedAdminAuth(e)) {
    throw new ForbiddenError("仅超级管理员有权新增管理层账号");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const sid = String(body.student_id || "").trim();
  const qq = String(body.qq || "").trim();
  const collegeId = String(body.college || "").trim();
  const role = String(body.role || "officer").trim();
  let initialPassword = String(body.password || "").trim();

  if (!name || name.length > 40) {
    throw new BadRequestError("请输入 1–40 字的管理层昵称");
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestError("请输入有效的登录邮箱");
  }
  if (sid && !/^\d{10,12}$/.test(sid)) {
    throw new BadRequestError("学号格式不正确，留空或输入 10–12 位数字");
  }
  if (qq && !/^[1-9]\d{4,11}$/.test(qq)) {
    throw new BadRequestError("QQ 号格式不正确，留空或输入 5–12 位数字");
  }
  if (role !== "officer" && role !== "admin") {
    throw new BadRequestError("管理层角色仅支持 officer（干事）或 admin（超级管理员）");
  }
  if (collegeId) {
    try {
      e.app.findRecordById("colleges", collegeId);
    } catch (_) {
      throw new BadRequestError("所选学院不存在");
    }
  }

  if (initialPassword) {
    if (initialPassword.length < 8 || initialPassword.length > 72) {
      throw new BadRequestError("初始密码长度需在 8–72 位之间");
    }
  } else {
    initialPassword = "SF-" + $security.randomStringWithAlphabet(8, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789");
  }

  const usersCol = e.app.findCollectionByNameOrId("users");
  const rec = new Record(usersCol);
  rec.set("name", name);
  rec.set("email", email);
  if (sid) rec.set("student_id", sid);
  if (qq) rec.set("qq", qq);
  if (collegeId) rec.set("college", collegeId);
  rec.set("role", role);
  rec.set("status", "approved");
  rec.set("verified", true);
  rec.set("profile_locked_at", new Date().toISOString().replace("T", " "));
  rec.setPassword(initialPassword);

  try {
    e.app.save(rec);
  } catch (err) {
    throw new BadRequestError("创建失败：邮箱、学号或 QQ 号可能已被占用");
  }

  rec.ignoreEmailVisibility(true);
  return e.json(200, {
    ok: true,
    record: rec,
    initial_password: initialPassword,
    message: "已创建新的管理层账号，请将登录账号与初始密码私发交接人，并提醒其登录后及时改密。",
  });
});

routerAdd("POST", "/api/admin/users/{id}/reset-password", (e) => {
  const { isApprovedAdminAuth } = require(`${__hooks}/sf_helpers.js`);
  if (!isApprovedAdminAuth(e)) {
    throw new ForbiddenError("仅超级管理员有权重置账号密码");
  }

  const targetId = e.request.pathValue("id");
  let target;
  try {
    target = e.app.findRecordById("users", targetId);
  } catch (_) {
    throw new NotFoundError("账号不存在");
  }

  if (target.getString("role") === "admin" && (!e.auth || target.id === e.auth.id)) {
    throw new ForbiddenError("请在个人中心修改自己的密码，或通过服务器运维通道重置超管密码");
  }

  const info = e.requestInfo();
  const body = (info && info.body) || {};
  let nextPassword = String(body.newPassword || "").trim();

  if (nextPassword) {
    if (nextPassword.length < 8 || nextPassword.length > 72) {
      throw new BadRequestError("新密码长度需在 8–72 位之间");
    }
  } else {
    nextPassword = "SF-" + $security.randomStringWithAlphabet(8, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789");
  }

  target.setPassword(nextPassword);
  target.refreshTokenKey();
  e.app.save(target);

  let resolvedCount = 0;
  try {
    const pendingReqs = e.app.findRecordsByFilter(
      "password_reset_requests",
      "user = {:uid} && status = 'pending'",
      "-created",
      20,
      0,
      { uid: target.id }
    );
    const nowStr = new Date().toISOString().replace("T", " ");
    for (const req of pendingReqs) {
      req.set("status", "resolved");
      if (e.auth) req.set("handled_by", e.auth.id);
      req.set("handled_at", nowStr);
      e.app.save(req);
      resolvedCount++;
    }
  } catch (_) {}

  return e.json(200, {
    ok: true,
    user_id: target.id,
    temporary_password: nextPassword,
    resolved_requests: resolvedCount,
    message: "已重置密码并作废该账号旧登录态，请将临时密码私发对方并提醒登录后及时改密。",
  });
});
