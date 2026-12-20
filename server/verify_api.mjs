// Automated end-to-end API & security rules verification script
// Usage: node server/verify_api.mjs

const BASE = process.env.BASE_URL || "http://127.0.0.1:5173";

let passed = 0;
let failed = 0;

async function req(path, { method = "GET", token = "", body = null } = {}) {
  const headers = {};
  if (token) headers["Authorization"] = token;
  if (body !== null) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (_) {}
  return { status: res.status, json, text };
}

function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}`);
  }
}

async function main() {
  console.log(`Running API verification against ${BASE}...\n`);

  // 1. Health & Stats
  const health = await req("/api/health");
  assert(health.status === 200, "GET /api/health returns 200");

  const stats = await req("/api/sf/stats");
  assert(
    stats.status === 200 &&
      stats.json.events === 0 &&
      stats.json.polls === 0 &&
      stats.json.ongoing_polls === 0 &&
      stats.json.members >= 1 &&
      stats.json.zines === 0 &&
      stats.json.works >= 44 &&
      stats.json.work_comments === 0 &&
      stats.json.zine_public === false,
    "GET /api/sf/stats returns clean initial counts (events=0, polls=0, ongoing_polls=0, members>=1, zines=0, works>=44, work_comments=0, zine_public=false)"
  );

  const settingsRes = await req("/api/collections/site_settings/records");
  const zineSetting = settingsRes.json?.items?.find((x) => x.key === "zine_public");
  assert(
    settingsRes.status === 200 && zineSetting && zineSetting.value === "false",
    "site_settings has zine_public=false by default"
  );

  // 2. Public Collections
  const colleges = await req("/api/collections/colleges/records?perPage=50");
  assert(
    colleges.status === 200 &&
      colleges.json.items.length === 17 &&
      colleges.json.items.some((c) => c.name === "工程技术学院"),
    "17 colleges seeded including 工程技术学院"
  );
  const collegeId = colleges.json.items[0].id;

  const events = await req("/api/collections/events/records");
  assert(events.status === 200 && events.json.items.length === 0, "Events cleared to 0");

  const pollsInit = await req("/api/collections/polls/records");
  assert(pollsInit.status === 200 && pollsInit.json.items.length === 0, "Polls cleared to 0");

  const zinesLockedGuest = await req("/api/collections/zine_issues/records");
  assert(zinesLockedGuest.status === 403, "Guest blocked (403) from zine_issues when locked");

  // Authenticate superuser early to create temporary test polls
  const suAuthEarly = await req("/api/collections/_superusers/auth-with-password", {
    method: "POST",
    body: { identity: "admin@scifi-club.local", password: "Admin123456!" },
  });
  const suTokenEarly = suAuthEarly.json.token;

  const offsetIso = (days) => new Date(Date.now() + days * 86400 * 1000).toISOString();
  const activePoll = (
    await req("/api/collections/polls/records", {
      method: "POST",
      token: suTokenEarly,
      body: {
        title: "临时测试多选投票",
        mode: "multiple",
        max_choices: 2,
        start_at: offsetIso(-1),
        end_at: offsetIso(3),
        result_visibility: "after_vote",
        published: true,
      },
    })
  ).json;
  const closedPoll = (
    await req("/api/collections/polls/records", {
      method: "POST",
      token: suTokenEarly,
      body: {
        title: "临时测试已截止投票",
        mode: "single",
        max_choices: 1,
        start_at: offsetIso(-10),
        end_at: offsetIso(-2),
        result_visibility: "after_close",
        published: true,
      },
    })
  ).json;

  const activeOpts = [];
  for (const title of ["测试小说A", "测试小说B", "测试小说C"]) {
    activeOpts.push(
      (
        await req("/api/collections/poll_options/records", {
          method: "POST",
          token: suTokenEarly,
          body: { poll: activePoll.id, title, category: "小说", sort: 1 },
        })
      ).json
    );
  }
  const closedOpts = [];
  for (const title of ["测试电影X", "测试电影Y"]) {
    closedOpts.push(
      (
        await req("/api/collections/poll_options/records", {
          method: "POST",
          token: suTokenEarly,
          body: { poll: closedPoll.id, title, category: "电影", sort: 1 },
        })
      ).json
    );
  }
  assert(Boolean(activePoll.id && closedPoll.id && activeOpts.length === 3 && closedOpts.length === 2), "Created temporary active and closed polls");

  // 3. Closed poll results visible publicly
  const closedRes = await req(`/api/polls/${closedPoll.id}/results`);
  assert(closedRes.status === 200 && closedRes.json.visible === true, "Closed poll results endpoint publicly accessible");

  // 4. Registration guardrails
  const badSid = await req("/api/collections/users/records", {
    method: "POST",
    body: {
      name: "坏学号",
      student_id: "123456789", // 9 digits -> must reject
      college: collegeId,
      qq: "656000099",
      password: "TestPassword123!",
      passwordConfirm: "TestPassword123!",
    },
  });
  assert(badSid.status === 400, "9-digit student_id rejected with 400");

  const badQq = await req("/api/collections/users/records", {
    method: "POST",
    body: {
      name: "坏QQ",
      student_id: "202499990098",
      college: collegeId,
      qq: "0123", // starts with 0 and <5 digits -> must reject
      password: "TestPassword123!",
      passwordConfirm: "TestPassword123!",
    },
  });
  assert(badQq.status === 400, "Invalid QQ number rejected with 400");

  const testSid = "202499990099";
  const testQq = "656000100";
  const reg = await req("/api/collections/users/records", {
    method: "POST",
    body: {
      name: "自动化测试员",
      student_id: testSid,
      college: collegeId,
      qq: testQq, // omit email -> hook auto-fills ${qq}@qq.com
      password: "TestPassword123!",
      passwordConfirm: "TestPassword123!",
      // Attempt privilege escalation on register
      role: "admin",
      status: "approved",
    },
  });
  assert(
    reg.status === 200 &&
      reg.json.role === "member" &&
      reg.json.status === "pending" &&
      reg.json.qq === testQq,
    "New user registered with QQ (without explicit email) and forced to role=member & status=pending"
  );
  const testUserId = reg.json.id;

  // Login by student_id
  const loginPending = await req("/api/collections/users/auth-with-password", {
    method: "POST",
    body: { identity: testSid, password: "TestPassword123!" },
  });
  assert(loginPending.status === 200 && Boolean(loginPending.json.token), "Login with student_id + password works");
  const pendingToken = loginPending.json.token;

  // Login by QQ number
  const loginByQq = await req("/api/collections/users/auth-with-password", {
    method: "POST",
    body: { identity: testQq, password: "TestPassword123!" },
  });
  assert(loginByQq.status === 200 && Boolean(loginByQq.json.token), "Login with QQ number + password works");

  // Attempt self-approval via PATCH
  const selfApprove = await req(`/api/collections/users/records/${testUserId}`, {
    method: "PATCH",
    token: pendingToken,
    body: { status: "approved", role: "admin", name: "自动化测试员-改名" },
  });
  assert(
    selfApprove.status === 200 && selfApprove.json.status === "pending" && selfApprove.json.role === "member",
    "Self-escalation via PATCH blocked; status remains pending & role remains member"
  );

  // Pending user cannot vote
  const pendingVote = await req("/api/collections/votes/records", {
    method: "POST",
    token: pendingToken,
    body: { poll: activePoll.id, user: testUserId, options: [activeOpts[0].id] },
  });
  assert(pendingVote.status === 403 || pendingVote.status === 400, "Pending user blocked from voting");

  // 5. Superuser approves test user, then test voting rules
  const suAuth = await req("/api/collections/_superusers/auth-with-password", {
    method: "POST",
    body: { identity: "admin@scifi-club.local", password: "Admin123456!" },
  });
  assert(suAuth.status === 200, "Superuser auth works");
  const suToken = suAuth.json.token;

  await req(`/api/collections/users/records/${testUserId}`, {
    method: "PATCH",
    token: suToken,
    body: { status: "approved" },
  });

  // Refresh approved user token
  const loginApproved = await req("/api/collections/users/auth-with-password", {
    method: "POST",
    body: { identity: testSid, password: "TestPassword123!" },
  });
  const approvedToken = loginApproved.json.token;

  // Approved user cannot change locked student_id
  const lockCheck = await req(`/api/collections/users/records/${testUserId}`, {
    method: "PATCH",
    token: approvedToken,
    body: { student_id: "202488880088" },
  });
  assert(lockCheck.json.student_id === testSid, "Approved user student_id is locked against modification");

  // Cannot vote on closed poll
  const voteClosed = await req("/api/collections/votes/records", {
    method: "POST",
    token: approvedToken,
    body: { poll: closedPoll.id, user: testUserId, options: [closedOpts[0].id] },
  });
  assert(voteClosed.status === 400, "Voting on closed poll rejected with 400");

  // Cannot exceed max_choices (activePoll max_choices=2 -> pass 3)
  const voteTooMany = await req("/api/collections/votes/records", {
    method: "POST",
    token: approvedToken,
    body: { poll: activePoll.id, user: testUserId, options: [activeOpts[0].id, activeOpts[1].id, activeOpts[2].id] },
  });
  assert(voteTooMany.status === 400, "Exceeding max_choices rejected with 400");

  // Cannot submit option belonging to another poll
  const voteWrongOpt = await req("/api/collections/votes/records", {
    method: "POST",
    token: approvedToken,
    body: { poll: activePoll.id, user: testUserId, options: [closedOpts[0].id] },
  });
  assert(voteWrongOpt.status === 400, "Option from another poll rejected with 400");

  // Valid vote succeeds
  const voteOk = await req("/api/collections/votes/records", {
    method: "POST",
    token: approvedToken,
    body: { poll: activePoll.id, user: testUserId, options: [activeOpts[0].id, activeOpts[1].id] },
  });
  assert(voteOk.status === 200, "Valid multi-choice vote accepted");

  // Duplicate vote rejected
  const voteDup = await req("/api/collections/votes/records", {
    method: "POST",
    token: approvedToken,
    body: { poll: activePoll.id, user: testUserId, options: [activeOpts[2].id] },
  });
  assert(voteDup.status === 400, "Duplicate vote on same poll rejected with 400");

  // After-vote results visible to voter
  const afterVoteRes = await req(`/api/polls/${activePoll.id}/results`, { token: approvedToken });
  assert(
    afterVoteRes.status === 200 && afterVoteRes.json.visible === true && afterVoteRes.json.has_voted === true,
    "after_vote results visible immediately after voting"
  );

  // 6. Zine Lock, Admin Preview, Public Unlock & Cascade Delete
  const adminLoginEarly = await req("/api/collections/users/auth-with-password", {
    method: "POST",
    body: { identity: "admin@scifi-club.local", password: "Admin123456!" },
  });
  const adminTokenEarly = adminLoginEarly.json.token;

  const zinesLockedMember = await req("/api/collections/zine_issues/records", { token: approvedToken });
  assert(zinesLockedMember.status === 403, "Normal approved member blocked (403) from zine_issues when locked");

  const zineArtsLockedMember = await req("/api/collections/zine_articles/records", { token: approvedToken });
  assert(zineArtsLockedMember.status === 403, "Normal approved member blocked (403) from zine_articles when locked");

  const adminZineList = await req("/api/collections/zine_issues/records", { token: adminTokenEarly });
  assert(adminZineList.status === 200 && adminZineList.json.items.length === 0, "Admin can inspect zine_issues while locked (currently 0)");

  const tempIssue = await req("/api/collections/zine_issues/records", {
    method: "POST",
    token: adminTokenEarly,
    body: {
      issue_no: "Vol.99",
      title: "临时测试社刊",
      subtitle: "自动化验证专用",
      published: true,
      members_only: false,
      sort: 1,
    },
  });
  assert(tempIssue.status === 200 && Boolean(tempIssue.json.id), "Admin created temp public zine issue while locked");
  const issueId = tempIssue.json.id;

  const art1 = await req("/api/collections/zine_articles/records", {
    method: "POST",
    token: adminTokenEarly,
    body: {
      issue: issueId,
      title: "测试篇目一",
      author: "星海测试员",
      category: "卷首语",
      content: "<p>测试正文内容</p>",
      sort: 1,
    },
  });
  const art2 = await req("/api/collections/zine_articles/records", {
    method: "POST",
    token: adminTokenEarly,
    body: {
      issue: issueId,
      title: "测试篇目二",
      author: "星海测试员",
      category: "短篇小说",
      content: "<p>第二篇正文</p>",
      sort: 2,
    },
  });
  assert(art1.status === 200 && art2.status === 200, "Admin created 2 test zine articles");

  const adminReadWhileLocked = await req(`/api/collections/zine_issues/records/${issueId}`, { token: adminTokenEarly });
  assert(adminReadWhileLocked.status === 200, "Admin can view zine issue while locked");

  // Normal member cannot change site_settings
  const memberHackSetting = await req(`/api/collections/site_settings/records/${zineSetting.id}`, {
    method: "PATCH",
    token: approvedToken,
    body: { value: "true" },
  });
  assert(memberHackSetting.status === 403 || memberHackSetting.status === 404, "Normal member cannot unlock zine via site_settings");

  // Admin unlocks zine_public -> "true"
  const unlockRes = await req(`/api/collections/site_settings/records/${zineSetting.id}`, {
    method: "PATCH",
    token: adminTokenEarly,
    body: { value: "true" },
  });
  assert(unlockRes.status === 200 && unlockRes.json.value === "true", "Admin unlocked zine_public=true");

  const publicArts = await req(
    `/api/collections/zine_articles/records?filter=${encodeURIComponent(`issue="${issueId}"`)}`
  );
  assert(publicArts.status === 200 && publicArts.json.items.length === 2, "Once unlocked, public zine articles readable by guest");

  // Switch issue to members_only: true
  await req(`/api/collections/zine_issues/records/${issueId}`, {
    method: "PATCH",
    token: adminTokenEarly,
    body: { members_only: true },
  });

  const guestViewBlocked = await req(`/api/collections/zine_issues/records/${issueId}`);
  assert(guestViewBlocked.status === 404, "Guest blocked (404) from members_only zine issue");

  const guestArtsBlocked = await req(
    `/api/collections/zine_articles/records?filter=${encodeURIComponent(`issue="${issueId}"`)}`
  );
  assert(guestArtsBlocked.status === 200 && guestArtsBlocked.json.items.length === 0, "Guest sees 0 articles for members_only issue");

  const memberViewOk = await req(`/api/collections/zine_issues/records/${issueId}`, { token: approvedToken });
  const memberArtsOk = await req(
    `/api/collections/zine_articles/records?filter=${encodeURIComponent(`issue="${issueId}"`)}`,
    { token: approvedToken }
  );
  assert(
    memberViewOk.status === 200 && memberArtsOk.status === 200 && memberArtsOk.json.items.length === 2,
    "Once unlocked, approved member can read members_only zine issue and its articles"
  );

  // Delete temp issue & re-lock zine_public back to "false"
  const delIssue = await req(`/api/collections/zine_issues/records/${issueId}`, {
    method: "DELETE",
    token: adminTokenEarly,
  });
  const relockRes = await req(`/api/collections/site_settings/records/${zineSetting.id}`, {
    method: "PATCH",
    token: adminTokenEarly,
    body: { value: "false" },
  });
  const leftoverArts = await req(
    `/api/collections/zine_articles/records?filter=${encodeURIComponent(`issue="${issueId}"`)}`,
    { token: suToken }
  );
  assert(
    delIssue.status === 204 && relockRes.json.value === "false" && leftoverArts.json.items.length === 0,
    "Deleted temp zine issue, cascade-deleted articles, and restored zine_public=false"
  );

  // Cleanup test user (cascades test vote) and temp polls
  const del = await req(`/api/collections/users/records/${testUserId}`, {
    method: "DELETE",
    token: suToken,
  });
  const delP1 = await req(`/api/collections/polls/records/${activePoll.id}`, { method: "DELETE", token: suToken });
  const delP2 = await req(`/api/collections/polls/records/${closedPoll.id}`, { method: "DELETE", token: suToken });
  assert(del.status === 204 && delP1.status === 204 && delP2.status === 204, "Cleaned up temp test user, vote, and temp polls");

  // 7. Chinese Admin Console RBAC & Approval Tests
  const adminLogin = await req("/api/collections/users/auth-with-password", {
    method: "POST",
    body: { identity: "admin@scifi-club.local", password: "Admin123456!" },
  });
  assert(
    adminLogin.status === 200 && adminLogin.json.record?.role === "admin",
    "Frontend admin login succeeds with role=admin"
  );
  const adminToken = adminLogin.json.token;
  const adminUserId = adminLogin.json.record.id;

  // Create two temp pending users to test admin/officer workflows
  const u1 = await req("/api/collections/users/records", {
    method: "POST",
    body: {
      name: "干事候选人",
      student_id: "202499990101",
      college: collegeId,
      qq: "656000101",
      password: "TestPassword123!",
      passwordConfirm: "TestPassword123!",
    },
  });
  const u2 = await req("/api/collections/users/records", {
    method: "POST",
    body: {
      name: "待审新社员",
      student_id: "202499990102",
      college: collegeId,
      qq: "656000102",
      password: "TestPassword123!",
      passwordConfirm: "TestPassword123!",
    },
  });
  assert(u1.status === 200 && u2.status === 200, "Created temp pending users for RBAC test");

  // Admin approves u1 (auto sets profile_locked_at) and promotes to officer
  const approveU1 = await req(`/api/collections/users/records/${u1.json.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "approved", role: "officer" },
  });
  assert(
    approveU1.status === 200 &&
      approveU1.json.status === "approved" &&
      approveU1.json.role === "officer" &&
      Boolean(approveU1.json.profile_locked_at),
    "Admin can approve user, promote to officer, and auto-fill profile_locked_at"
  );

  // Admin can create and delete a temp college
  const tempCol = await req("/api/collections/colleges/records", {
    method: "POST",
    token: adminToken,
    body: { name: "临时测试学院", sort: 99, active: true },
  });
  assert(tempCol.status === 200 && tempCol.json.name === "临时测试学院", "Admin can create college");
  const delCol = await req(`/api/collections/colleges/records/${tempCol.json.id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert(delCol.status === 204, "Admin can delete temp college");

  // Officer logs in and reviews u2, but cannot escalate u2 to admin or touch adminUserId
  const officerLogin = await req("/api/collections/users/auth-with-password", {
    method: "POST",
    body: { identity: "202499990101", password: "TestPassword123!" },
  });
  const officerToken = officerLogin.json.token;

  const officerApproveU2 = await req(`/api/collections/users/records/${u2.json.id}`, {
    method: "PATCH",
    token: officerToken,
    body: { status: "approved", role: "admin" },
  });
  assert(
    officerApproveU2.status === 200 &&
      officerApproveU2.json.status === "approved" &&
      officerApproveU2.json.role === "member",
    "Officer can approve member, while role escalation attempt is blocked (stays member)"
  );

  const officerTouchAdmin = await req(`/api/collections/users/records/${adminUserId}`, {
    method: "PATCH",
    token: officerToken,
    body: { status: "rejected" },
  });
  assert(officerTouchAdmin.status === 403, "Officer blocked (403) from modifying admin user");

  // Clean up temp RBAC users
  const delU1 = await req(`/api/collections/users/records/${u1.json.id}`, { method: "DELETE", token: suToken });
  const delU2 = await req(`/api/collections/users/records/${u2.json.id}`, { method: "DELETE", token: suToken });
  assert(delU1.status === 204 && delU2.status === 204, "Cleaned up temp RBAC test users");

  // 8. Unified Voting-Event Creation & Expand Verification
  const vPoll = (
    await req("/api/collections/polls/records", {
      method: "POST",
      token: adminToken,
      body: {
        title: "统一活动测试投票",
        mode: "multiple",
        max_choices: 2,
        start_at: offsetIso(-1),
        end_at: offsetIso(2),
        result_visibility: "after_vote",
        published: true,
      },
    })
  ).json;
  const vEvent = (
    await req("/api/collections/events/records", {
      method: "POST",
      token: adminToken,
      body: {
        event_type: "voting",
        linked_poll: vPoll.id,
        title: "统一活动测试投票",
        summary: "测试将作品投票并入社团活动",
        start_at: offsetIso(-1),
        end_at: offsetIso(2),
        tags: ["投票"],
        published: true,
        members_only: false,
      },
    })
  ).json;
  const expandedList = await req("/api/collections/events/records?expand=linked_poll");
  const foundVotingEv = expandedList.json?.items?.find((e) => e.id === vEvent.id);
  const statsDuring = await req("/api/sf/stats");
  assert(
    Boolean(foundVotingEv && foundVotingEv.event_type === "voting" && foundVotingEv.expand?.linked_poll?.id === vPoll.id) &&
      statsDuring.json.ongoing_polls === 1,
    "Unified voting event with expanded linked_poll works and increments ongoing_polls"
  );
  const delVE = await req(`/api/collections/events/records/${vEvent.id}`, { method: "DELETE", token: adminToken });
  const delVP = await req(`/api/collections/polls/records/${vPoll.id}`, { method: "DELETE", token: adminToken });
  assert(delVE.status === 204 && delVP.status === 204, "Cleaned up temp unified voting event & poll");

  // 9. Work Reviews, 5-Star Ratings & Forum Comments RBAC
  const revPendingUser = (
    await req("/api/collections/users/records", {
      method: "POST",
      body: {
        name: "待审评鉴员",
        student_id: "202499990201",
        college: collegeId,
        qq: "656000201",
        password: "TestPassword123!",
        passwordConfirm: "TestPassword123!",
      },
    })
  ).json;
  const revApprovedUser = (
    await req("/api/collections/users/records", {
      method: "POST",
      body: {
        name: "星海评鉴社员",
        student_id: "202499990202",
        college: collegeId,
        qq: "656000202",
        password: "TestPassword123!",
        passwordConfirm: "TestPassword123!",
      },
    })
  ).json;
  await req(`/api/collections/users/records/${revApprovedUser.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "approved" },
  });

  const revPendingToken = (
    await req("/api/collections/users/auth-with-password", {
      method: "POST",
      body: { identity: "202499990201", password: "TestPassword123!" },
    })
  ).json.token;
  const revMemberToken = (
    await req("/api/collections/users/auth-with-password", {
      method: "POST",
      body: { identity: "202499990202", password: "TestPassword123!" },
    })
  ).json.token;

  // Normal member cannot create work
  const memberCreateWork = await req("/api/collections/works/records", {
    method: "POST",
    token: revMemberToken,
    body: { title: "越权创建作品", category: "小说", published: true, allow_comments: true },
  });
  assert(memberCreateWork.status === 403 || memberCreateWork.status === 400, "Approved normal member blocked from creating work");

  // Admin creates work
  const workRes = await req("/api/collections/works/records", {
    method: "POST",
    token: adminToken,
    body: {
      title: "临时评鉴测试作品",
      creator: "自动化测试",
      category: "小说",
      year: 2026,
      summary: "测试作品评鉴评分与论坛讨论逻辑。",
      allow_comments: true,
      published: true,
      pinned: true,
      sort: 10,
    },
  });
  assert(workRes.status === 200 && Boolean(workRes.json?.id), "Admin created published work for review");
  const workId = workRes.json.id;

  // Guest can view work & summary, but blocked from rating/commenting/liking
  const guestWorkList = await req("/api/collections/works/records");
  const guestSummaryAll = await req("/api/works/summary");
  const guestSummaryOne = await req(`/api/works/${workId}/summary`);
  assert(
    guestWorkList.status === 200 &&
      guestSummaryAll.status === 200 &&
      guestSummaryOne.status === 200 &&
      guestSummaryOne.json.avg_rating === 0,
    "Guest can browse published works and summary endpoints"
  );

  const guestRate = await req(`/api/works/${workId}/rate`, { method: "POST", body: { stars: 5 } });
  const pendingRate = await req(`/api/works/${workId}/rate`, {
    method: "POST",
    token: revPendingToken,
    body: { stars: 5 },
  });
  const pendingComment = await req("/api/collections/work_comments/records", {
    method: "POST",
    token: revPendingToken,
    body: { work: workId, content: "待审用户不能发言" },
  });
  assert(
    guestRate.status === 403 &&
      pendingRate.status === 403 &&
      (pendingComment.status === 403 || pendingComment.status === 400),
    "Guest and pending user blocked from rating (403) and commenting (400/403)"
  );

  // Approved member rates 4 stars then updates to 5 stars
  const rate4 = await req(`/api/works/${workId}/rate`, {
    method: "POST",
    token: revMemberToken,
    body: { stars: 4 },
  });
  const rate5 = await req(`/api/works/${workId}/rate`, {
    method: "POST",
    token: revMemberToken,
    body: { stars: 5 },
  });
  assert(
    rate4.status === 200 &&
      rate5.status === 200 &&
      rate5.json.rating_count === 1 &&
      rate5.json.avg_rating === 5 &&
      rate5.json.distribution["5"] === 1,
    "Approved member can rate and update rating without duplicating count"
  );

  // Member posts #1 comment and #2 floor reply
  const c1 = await req("/api/collections/work_comments/records", {
    method: "POST",
    token: revMemberToken,
    body: { work: workId, content: "黄金时代科幻的巅峰叙事，谢顿危机令人拍案叫绝。", rating: 5, pinned: true },
  });
  assert(
    c1.status === 200 &&
      c1.json.floor === 1 &&
      c1.json.author_name === "星海评鉴社员" &&
      c1.json.author_role === "member" &&
      c1.json.pinned === false,
    "Server sets floor=1, author snapshot, and blocks non-staff self-pin on comment create"
  );

  const c2 = await req("/api/collections/work_comments/records", {
    method: "POST",
    token: revMemberToken,
    body: { work: workId, content: "同感，而且第二部骡的出现彻底打破了线性预期。", parent: c1.json.id },
  });
  assert(
    c2.status === 200 &&
      c2.json.floor === 2 &&
      c2.json.reply_to_floor === 1 &&
      c2.json.reply_to_author === "星海评鉴社员" &&
      Boolean(c2.json.reply_to_excerpt),
    "Floor reply populates reply_to_floor, reply_to_author, and reply_to_excerpt"
  );

  // Anti-spam duplicate comment within 60s blocked
  const dupComment = await req("/api/collections/work_comments/records", {
    method: "POST",
    token: revMemberToken,
    body: { work: workId, content: "同感，而且第二部骡的出现彻底打破了线性预期。" },
  });
  assert(dupComment.status === 400, "Duplicate identical comment within 60s rejected with 400");

  // Like toggle & staff pin check
  const likeOn = await req(`/api/work-comments/${c1.json.id}/like`, { method: "POST", token: revMemberToken });
  const likeOff = await req(`/api/work-comments/${c1.json.id}/like`, { method: "POST", token: revMemberToken });
  assert(
    likeOn.status === 200 &&
      likeOn.json.liked === true &&
      likeOn.json.likes_count === 1 &&
      likeOff.status === 200 &&
      likeOff.json.liked === false &&
      likeOff.json.likes_count === 0,
    "Comment like toggle increments and decrements likes_count accurately"
  );

  const memberSelfPin = await req(`/api/collections/work_comments/records/${c1.json.id}`, {
    method: "PATCH",
    token: revMemberToken,
    body: { content: c1.json.content, pinned: true },
  });
  const adminPin = await req(`/api/collections/work_comments/records/${c1.json.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { content: c1.json.content, pinned: true },
  });
  assert(
    memberSelfPin.status === 200 &&
      memberSelfPin.json.pinned === false &&
      adminPin.status === 200 &&
      adminPin.json.pinned === true,
    "Member cannot self-pin on PATCH while admin can pin comment"
  );

  // Clean up test work (cascade deletes comments/ratings/likes) and temp review test users
  const delWork = await req(`/api/collections/works/records/${workId}`, { method: "DELETE", token: adminToken });
  const delRP = await req(`/api/collections/users/records/${revPendingUser.id}`, { method: "DELETE", token: suToken });
  const delRA = await req(`/api/collections/users/records/${revApprovedUser.id}`, { method: "DELETE", token: suToken });
  assert(delWork.status === 204 && delRP.status === 204 && delRA.status === 204, "Cleaned up temp work review data & users");

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
