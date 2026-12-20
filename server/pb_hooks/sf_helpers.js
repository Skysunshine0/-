/// <reference path="../pb_data/types.d.ts" />

function isApprovedStaffAuth(e) {
  if (e.hasSuperuserAuth()) return true;
  if (!e.auth) return false;
  const role = e.auth.getString("role");
  return e.auth.getString("status") === "approved" && (role === "admin" || role === "officer");
}

function isApprovedAdminAuth(e) {
  if (e.hasSuperuserAuth()) return true;
  if (!e.auth) return false;
  return e.auth.getString("status") === "approved" && e.auth.getString("role") === "admin";
}

function normalizeInviteCode(val) {
  return String(val || "").trim().toUpperCase();
}

function buildSafePollPayload(poll) {
  const hasCode = Boolean(normalizeInviteCode(poll.getString("invite_code")));
  return {
    id: poll.id,
    collectionId: poll.collection().id,
    collectionName: "polls",
    title: poll.getString("title"),
    description: poll.getString("description"),
    cover: poll.getString("cover"),
    mode: poll.getString("mode"),
    max_choices: poll.getInt("max_choices") || 1,
    start_at: poll.getDateTime("start_at").string(),
    end_at: poll.getDateTime("end_at").string(),
    result_visibility: poll.getString("result_visibility") || "after_close",
    published: poll.getBool("published"),
    requires_invite_code: hasCode,
    created: poll.getDateTime("created").string(),
    updated: poll.getDateTime("updated").string(),
  };
}

function computePollResults(app, poll, voterKey, userId, isStaff) {
  const pollId = poll.id;
  const visibility = poll.getString("result_visibility") || "after_close";
  const endMs = Date.parse(poll.getDateTime("end_at").string().replace(" ", "T"));
  const isClosed = Number.isFinite(endMs) && Date.now() >= endMs;

  let hasVoted = false;
  let myChoices = [];
  if (voterKey || userId) {
    try {
      let myVote = null;
      if (voterKey) {
        try {
          myVote = app.findFirstRecordByFilter(
            "votes",
            "poll = {:poll} && voter_key = {:vk}",
            { poll: pollId, vk: voterKey }
          );
        } catch (_) {}
      }
      if (!myVote && userId) {
        try {
          myVote = app.findFirstRecordByFilter(
            "votes",
            "poll = {:poll} && user = {:uid}",
            { poll: pollId, uid: userId }
          );
        } catch (_) {}
      }
      if (myVote) {
        hasVoted = true;
        myChoices = myVote.getStringSlice("options") || [];
      }
    } catch (_) {}
  }

  let canView = false;
  let hiddenReason = "";
  if (isStaff || visibility === "always") {
    canView = true;
  } else if (visibility === "after_close") {
    canView = isClosed;
    if (!canView) hiddenReason = "本投票设置为截止后公开结果";
  } else if (visibility === "after_vote") {
    canView = isClosed || hasVoted;
    if (!canView) hiddenReason = "完成投票或等待截止后即可查看结果";
  }

  const totalModel = new DynamicModel({ count: 0 });
  app
    .db()
    .newQuery("SELECT COUNT(*) AS count FROM votes WHERE poll = {:pollId}")
    .bind({ pollId })
    .one(totalModel);

  if (!canView) {
    return {
      poll_id: pollId,
      unlocked: true,
      requires_invite_code: Boolean(normalizeInviteCode(poll.getString("invite_code"))),
      visible: false,
      reason: hiddenReason,
      has_voted: hasVoted,
      my_choices: myChoices,
      total_voters: totalModel.count,
      items: [],
    };
  }

  const rows = arrayOf(
    new DynamicModel({
      option_id: "",
      count: 0,
    })
  );

  app
    .db()
    .newQuery(
      "SELECT j.value AS option_id, COUNT(*) AS count FROM votes, json_each(votes.options) AS j WHERE votes.poll = {:pollId} GROUP BY j.value"
    )
    .bind({ pollId })
    .all(rows);

  const countMap = {};
  let totalSelections = 0;
  for (const r of rows) {
    countMap[r.option_id] = r.count;
    totalSelections += r.count;
  }

  const options = app.findRecordsByFilter(
    "poll_options",
    "poll = {:pollId}",
    "sort,created",
    100,
    0,
    { pollId }
  );

  const items = options.map((opt) => {
    const count = countMap[opt.id] || 0;
    const voterPercent = totalModel.count > 0 ? Math.round((count / totalModel.count) * 1000) / 10 : 0;
    const sharePercent = totalSelections > 0 ? Math.round((count / totalSelections) * 1000) / 10 : 0;
    return {
      option_id: opt.id,
      title: opt.getString("title"),
      creator: opt.getString("creator"),
      count,
      voter_percent: voterPercent,
      share_percent: sharePercent,
    };
  });

  return {
    poll_id: pollId,
    unlocked: true,
    requires_invite_code: Boolean(normalizeInviteCode(poll.getString("invite_code"))),
    visible: true,
    reason: "",
    has_voted: hasVoted,
    my_choices: myChoices,
    total_voters: totalModel.count,
    total_selections: totalSelections,
    items,
  };
}

function resolveReviewActor(e, body) {
  const isStaff = isApprovedStaffAuth(e);
  if (isStaff && e.auth) {
    return {
      isStaff: true,
      userId: e.auth.id,
      actorKey: "user:" + e.auth.id,
    };
  }
  const rawToken =
    (body && body.voter_token) ||
    e.request.header.get("X-Voter-Token") ||
    e.request.url.query().get("voter_token") ||
    "";
  const voterToken = String(rawToken).trim();
  if (voterToken.length >= 16 && voterToken.length <= 128) {
    return {
      isStaff: false,
      userId: "",
      actorKey: "guest:" + $security.sha256("review:" + voterToken),
    };
  }
  return {
    isStaff: false,
    userId: "",
    actorKey: "",
  };
}

function deriveGuestCallsign(actorKey) {
  if (!actorKey || !String(actorKey).startsWith("guest:")) return "";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 unambiguous chars (no 0/O/1/I)
  const hex = $security.sha256("callsign:" + actorKey);
  let out = "";
  for (let i = 0; i < 4; i++) {
    const byteVal = parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0;
    out += alphabet[byteVal % alphabet.length];
  }
  return out;
}

const RESERVED_GUEST_NICK_TERMS = [
  "管理员",
  "超管",
  "超级管理",
  "管理层",
  "协会管理",
  "后台管理",
  "站长",
  "版主",
  "干事",
  "协会干事",
  "会长",
  "副会长",
  "社长",
  "副社长",
  "团支书",
  "指导老师",
  "官方",
  "协会官方",
  "科幻协会官方",
  "编辑部",
  "系统通知",
  "系统消息",
  "admin",
  "administrator",
  "root",
  "superuser",
  "moderator",
  "official",
  "staff",
  "officer",
  "system",
];

function sanitizeAndValidateGuestNickname(rawName) {
  const cleaned = String(rawName || "")
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "观星者";
  }
  if (cleaned.length > 20) {
    throw new BadRequestError("署名昵称不能超过 20 个字");
  }

  const normalized = cleaned
    .toLowerCase()
    .replace(/[\s\-_·.•.,，。!！?？:：;；/\\|()（）\[\]【】{}<>《》"'`~@#$%^&*+=]+/g, "");

  for (const term of RESERVED_GUEST_NICK_TERMS) {
    if (normalized.includes(term)) {
      throw new BadRequestError("该昵称包含协会管理或官方保留字样，请换一个昵称或点击「随机代号」");
    }
  }

  return cleaned;
}

module.exports = {
  isApprovedStaffAuth,
  isApprovedAdminAuth,
  normalizeInviteCode,
  buildSafePollPayload,
  computePollResults,
  resolveReviewActor,
  deriveGuestCallsign,
  sanitizeAndValidateGuestNickname,
};
