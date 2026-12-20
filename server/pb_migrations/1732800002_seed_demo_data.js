/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Seed default university colleges
  const collegesCol = app.findCollectionByNameOrId("colleges");
  const collegeNames = [
    "机械工程学院",
    "电气与电子工程学院",
    "计算机与人工智能学院",
    "土木与建筑学院",
    "材料与化学工程学院",
    "生命科学与食品学院",
    "经济与管理学院",
    "艺术设计学院",
    "工业设计学院",
    "外国语学院",
    "理学院",
    "马克思主义学院",
    "体育学院",
    "国际交流学院",
    "人文与法学院",
    "信息与通信工程学院",
  ];

  let firstCollegeId = "";
  collegeNames.forEach((name, idx) => {
    const rec = new Record(collegesCol);
    rec.set("name", name);
    rec.set("sort", idx + 1);
    rec.set("active", true);
    app.save(rec);
    if (idx === 2) firstCollegeId = rec.id; // 计算机与人工智能学院
  });

  // Helper for ISO timestamps relative to now
  const offsetDays = (days, hourOffset = 0) => {
    const d = new Date(Date.now() + (days * 86400 + hourOffset * 3600) * 1000);
    return d.toISOString().replace("T", " ");
  };

  // 2. Seed demo events (即将开始 / 进行中 / 往期回顾)
  const eventsCol = app.findCollectionByNameOrId("events");
  const demoEvents = [
    {
      title: "「星海夜航」经典科幻观影夜：《降临》与语言决定论漫谈",
      summary: "大银幕重温维伦纽瓦科幻神作，映后围绕萨皮尔-沃尔夫假说与非线性时间观展开圆桌讨论。",
      content:
        "<p>如果一种外星语言能重塑你对时间的感知，你会选择明知结局仍全情奔赴吗？</p><p>本期观影夜将放映丹尼斯·维伦纽瓦执导、改编自特德·姜《你一生的故事》的电影<strong>《降临》</strong>。映后由协会读书部与影视部联合主持 30 分钟自由讨论，欢迎带上一杯热饮加入。</p><ul><li><strong>流程</strong>：19:00 签到入场 / 19:15 影片放映 / 21:15 映后对谈</li><li><strong>提示</strong>：无需提前阅读原著，现场提供原著节选折页。</li></ul>",
      location: "教一楼 204 阶梯教室",
      start_at: offsetDays(4, 2),
      end_at: offsetDays(4, 5),
      tags: ["观影", "读书会"],
      published: true,
      members_only: false,
    },
    {
      title: "第 14 期共读沙龙：《银河帝国：基地》与心理史学边界",
      summary: "探讨阿西莫夫如何把统计力学映射成人类文明史，并聊聊 AI 时代我们离“谢顿计划”还有多远。",
      content:
        "<p>当个体不可预测，而亿万人的群体规律却可以被方程写下——心理史学是硬科幻最迷人的思想实验之一。</p><p>本期沙龙正在进行中，大家可携带纸质书、电子书或读书笔记到场交流，现场备有科幻主题明信片留念。</p>",
      location: "图书馆四楼创客讨论室 B",
      start_at: offsetDays(0, -2),
      end_at: offsetDays(1, 4),
      tags: ["读书会", "讲座"],
      published: true,
      members_only: false,
    },
    {
      title: "「轨道共振」秋季微科幻征文分享暨桌游之夜",
      summary: "朗读秋季征文入围短篇，随后分组开局《重塑火星》与《星际探险队》。",
      content:
        "<p>感谢到场的 42 位同学！当晚共有 7 篇原创微科幻作品进行了现场朗读与互评，涵盖轨道电梯、意识备份与后人类考古等题材。</p><p>活动后半场进行了两轮《重塑火星》桌面推演，最终“塔尔西斯共和国”以 3 分微弱优势取胜。</p>",
      location: "大学生活动中心 308",
      start_at: offsetDays(-12, 0),
      end_at: offsetDays(-12, 3),
      tags: ["写作", "桌游"],
      published: true,
      members_only: false,
    },
  ];

  for (const ev of demoEvents) {
    const rec = new Record(eventsCol);
    Object.entries(ev).forEach(([k, v]) => rec.set(k, v));
    app.save(rec);
  }

  // 3. Seed demo polls & options
  const pollsCol = app.findCollectionByNameOrId("polls");
  const optionsCol = app.findCollectionByNameOrId("poll_options");

  // Poll 1: Ongoing multiple choice (visible after vote for quick demo testing)
  const poll1 = new Record(pollsCol);
  poll1.set("title", "下月「星海共读」书目票选（最多选 2 本）");
  poll1.set(
    "description",
    "由协会全体已审核成员共同决定下个月读书会精读书目。票数最高的两部作品将分别安排在月初和月末两场沙龙。"
  );
  poll1.set("mode", "multiple");
  poll1.set("max_choices", 2);
  poll1.set("start_at", offsetDays(-2));
  poll1.set("end_at", offsetDays(10));
  poll1.set("result_visibility", "after_vote");
  poll1.set("published", true);
  app.save(poll1);

  const poll1Options = [
    {
      title: "挽救计划",
      creator: "安迪·威尔",
      year: 2021,
      category: "小说",
      intro: "一名失忆的中学科学老师在距地球 12 光年的飞船上醒来，必须用硬核物理与跨物种友谊拯救太阳系。",
      sort: 1,
    },
    {
      title: "黑暗的左手",
      creator: "厄休拉·勒古恩",
      year: 1969,
      category: "小说",
      intro: "在冰雪覆盖的冬星，外交官与无固定性别的原住民穿越冰原，重新审视“他者”、政治与信任。",
      sort: 2,
    },
    {
      title: "你一生的故事",
      creator: "特德·姜",
      year: 2002,
      category: "小说",
      intro: "以语言学、巴别塔与数学哲思构筑的八篇中短篇神作，每一篇都是一枚精密的思想棱镜。",
      sort: 3,
    },
    {
      title: "盲视",
      creator: "彼得·沃茨",
      year: 2006,
      category: "小说",
      intro: "一艘载着改造人与吸血鬼船长的深空飞船奔赴奥尔特云，对“意识是否是进化的冗余”发起冷峻质问。",
      sort: 4,
    },
  ];

  const poll1OptIds = [];
  for (const opt of poll1Options) {
    const rec = new Record(optionsCol);
    rec.set("poll", poll1.id);
    Object.entries(opt).forEach(([k, v]) => rec.set(k, v));
    app.save(rec);
    poll1OptIds.push(rec.id);
  }

  // Poll 2: Closed single choice (results visible immediately)
  const poll2 = new Record(pollsCol);
  poll2.set("title", "秋季迎新观影：最想在大银幕重温的科幻电影");
  poll2.set("description", "本轮投票已结束，最终《星际穿越》以高票当选迎新夜主映影片。");
  poll2.set("mode", "single");
  poll2.set("max_choices", 1);
  poll2.set("start_at", offsetDays(-20));
  poll2.set("end_at", offsetDays(-5));
  poll2.set("result_visibility", "after_close");
  poll2.set("published", true);
  app.save(poll2);

  const poll2Options = [
    {
      title: "星际穿越",
      creator: "克里斯托弗·诺兰",
      year: 2014,
      category: "电影",
      intro: "穿越虫洞、卡冈图雅黑洞与五维超正方体，爱与引力跨越时空。",
      sort: 1,
    },
    {
      title: "银翼杀手 2049",
      creator: "丹尼斯·维伦纽瓦",
      year: 2017,
      category: "电影",
      intro: "漫天黄沙与霓虹雨夜交织的新黑色美学，追问复制人灵魂的边界。",
      sort: 2,
    },
    {
      title: "2001 太空漫游",
      creator: "斯坦利·库布里克",
      year: 1968,
      category: "电影",
      intro: "从骨棒到星孩，影史最具哲学纵深的太空史诗。",
      sort: 3,
    },
  ];

  const poll2OptIds = [];
  for (const opt of poll2Options) {
    const rec = new Record(optionsCol);
    rec.set("poll", poll2.id);
    Object.entries(opt).forEach(([k, v]) => rec.set(k, v));
    app.save(rec);
    poll2OptIds.push(rec.id);
  }

  // 4. Seed 1 demo approved user + sample votes on the closed poll so charts look alive
  const usersCol = app.findCollectionByNameOrId("users");
  const demoUser = new Record(usersCol);
  demoUser.set("email", "demo@scifi-club.local");
  demoUser.set("name", "航行员01（演示账号）");
  demoUser.set("student_id", "202310401001");
  demoUser.set("college", firstCollegeId);
  demoUser.set("role", "member");
  demoUser.set("status", "approved");
  demoUser.set("profile_locked_at", offsetDays(-10));
  demoUser.set("verified", true);
  demoUser.setPassword("DemoUser123!");
  app.save(demoUser);

  // Add a few mock voters for closed poll2 so the result bar chart has meaningful data
  const votesCol = app.findCollectionByNameOrId("votes");
  const mockVotes = [
    { sid: "202310401002", email: "m2@scifi-club.local", name: "测试社员A", opt: poll2OptIds[0] },
    { sid: "202310401003", email: "m3@scifi-club.local", name: "测试社员B", opt: poll2OptIds[0] },
    { sid: "202310401004", email: "m4@scifi-club.local", name: "测试社员C", opt: poll2OptIds[1] },
    { sid: "202310401005", email: "m5@scifi-club.local", name: "测试社员D", opt: poll2OptIds[2] },
  ];

  const voteDemo = new Record(votesCol);
  voteDemo.set("poll", poll2.id);
  voteDemo.set("user", demoUser.id);
  voteDemo.set("options", [poll2OptIds[0]]);
  app.save(voteDemo);

  for (const mv of mockVotes) {
    const u = new Record(usersCol);
    u.set("email", mv.email);
    u.set("name", mv.name);
    u.set("student_id", mv.sid);
    u.set("college", firstCollegeId);
    u.set("role", "member");
    u.set("status", "approved");
    u.set("profile_locked_at", offsetDays(-10));
    u.setPassword("MockPass123!");
    app.save(u);

    const v = new Record(votesCol);
    v.set("poll", poll2.id);
    v.set("user", u.id);
    v.set("options", [mv.opt]);
    app.save(v);
  }
}, (app) => {
  // Rollback intentionally left empty for seed data
});
