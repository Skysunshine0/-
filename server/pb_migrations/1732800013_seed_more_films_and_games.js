/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const worksCol = app.findCollectionByNameOrId("works");
  const baseDir = app.dataDir() + "/../seed_covers/";

  const ITEMS = [
    // 8 Movies
    {
      title: "沙丘2",
      creator: "丹尼斯·维伦纽瓦",
      category: "电影",
      year: 2024,
      sort: 94,
      file: "25_dune2.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E6%B2%99%E4%B8%98%EF%BC%9A%E7%AC%AC%E4%BA%8C%E9%83%A8",
      summary: "承接前作的宏大史诗终章。保罗·厄崔迪深入厄拉科斯沙漠与弗雷曼人同行，在驾驭沙虫与饮下生命之水后，直面救世主预言与圣战风暴的宿命抉择。",
      content:
        "<p>丹尼斯·维伦纽瓦执导的科幻大片，将弗兰克·赫伯特原著后半部搬上银幕，以极致的巨物美学、黑白红外竞技场与震颤沙丘视听刷新当代影院体验。</p><p>社团讨论看点：保罗一步步走向“天选救世主”神坛究竟是解放还是更大的灾难？契妮最后的凝视如何呼应原著反英雄内核。</p>",
    },
    {
      title: "火星救援",
      creator: "雷德利·斯科特",
      category: "电影",
      year: 2015,
      sort: 93,
      file: "26_martian.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E7%B5%95%E5%9C%B0%E6%95%91%E6%8F%B4",
      summary: "改编自安迪·威尔同名硬科幻小说。植物学家马克在沙尘暴撤离后意外孤留火星，用屎培土豆、造水反应和“科学硬死磕”撑到地球与战神号联手营救。",
      content:
        "<p>雷德利·斯科特将硬核航空工程细节拍出了明快乐观的幽默质感，成为当代最受理工科同学欢迎的硬科幻代表作之一。</p><p>社团讨论看点：火星大气压强、肼燃料分解造水与引力弹弓轨道计算有多写实？绝境中“一次解决一个问题”的工程师精神。</p>",
    },
    {
      title: "头号玩家",
      creator: "史蒂文·斯皮尔伯格",
      category: "电影",
      year: 2018,
      sort: 92,
      file: "27_ready_player_one.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E4%B8%80%E7%B4%9A%E7%8E%A9%E5%AE%B6",
      summary: "2045 年破败现实之外，全人类沉溺于 VR 宇宙“绿洲”。少年韦德解开创始人留下的三枚彩蛋密钥，并在《闪灵》与高达机械哥斯拉混战里对抗财阀垄断。",
      content:
        "<p>斯皮尔伯格集结电子游戏、动漫与电影史上海量流行符号打造的狂欢盛典，也提前预演了“元宇宙”虚拟身份与现实羁绊的关系。</p><p>社团讨论看点：你最震撼哪个跨作品联动瞬间（元祖高达出击、三把钥匙解谜）？“现实才是唯一真实”的结尾是否略显保守。</p>",
    },
    {
      title: "楚门的世界",
      creator: "彼得·威尔",
      category: "电影",
      year: 1998,
      sort: 91,
      file: "28_truman_show.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E6%A5%9A%E9%96%80%E7%9A%84%E4%B8%96%E7%95%8C",
      summary: "桃源岛上看似温和的推销员楚门并不知道，自己出生起三十年的每一次呼吸都在巨大穹顶摄影棚里向全球直播——直到天空突然掉下一盏聚光灯。",
      content:
        "<p>金·凯瑞贡献了影史留名的深情表演，用近未来媒介控制与人造乌托邦设定，完成了一曲反抗被观测、走向未知自由的现代寓言。</p><p>社团讨论看点：楚门走上通天阶梯说出经典告别台词那一刻，如果早知门外可能布满危险与欺骗，留在完美缸中世界真的错了吗？</p>",
    },
    {
      title: "终结者2：审判日",
      creator: "詹姆斯·卡梅隆",
      category: "电影",
      year: 1991,
      sort: 90,
      file: "29_terminator2.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E7%BB%88%E7%BB%93%E8%80%852%EF%BC%9A%E5%AE%A1%E5%88%A4%E6%97%A5",
      summary: "好莱坞动作科幻巅峰续集。曾经的冷酷杀手 T-800 化身为保护者，与液态金属杀手 T-1000 交锋，试图在“天网”苏醒前改写人类核毁灭的时间线。",
      content:
        "<p>卡梅隆以工业光魔液态金属 CGI 与惊人的实拍卡车追逐树立了科幻动作片标杆，结尾沉入熔炉时竖起的大拇指成为无数影迷的泪点。</p><p>社团讨论看点：机器为何能够理解人类“为何流泪”？时间悖论在《终结者》系列中的自洽性与宿命论改写。</p>",
    },
    {
      title: "第九区",
      creator: "尼尔·布洛姆坎普",
      category: "电影",
      year: 2009,
      sort: 89,
      file: "30_district9.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E7%AC%AC%E4%B9%9D%E5%8C%BA",
      summary: "一艘巨型外星飞船却只是故障停泊在约翰内斯堡上空，百万“大虾”难民被隔离在贫民窟“第九区”。在被外星体液感染后，官僚威库斯被迫体会异类命运。",
      content:
        "<p>伪纪录片手感搭配极低预算却以假乱真的外星生物特效，犀利映射种族隔离、难民政治与跨国军工利益集团的冷酷面目。</p><p>社团讨论看点：从欺压外星人到自己逐渐异化，威库斯最后叠出一朵铁皮花等“三年之约”的复杂人性张力。</p>",
    },
    {
      title: "银翼杀手",
      creator: "雷德利·斯科特",
      category: "电影",
      year: 1982,
      sort: 88,
      file: "31_blade_runner.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E9%93%B6%E7%BF%BC%E6%9D%80%E6%89%8B",
      summary: "赛博朋克视觉美学的鼻祖。2019 年酸雨不停的洛杉矶，银翼杀手戴克追捕四名仅有四年寿命却渴望求生的连锁六型复制人，在霓虹与废墟中直面“雨中泪水”。",
      content:
        "<p>灵感源于菲利普·K·迪克《仿生人会梦见电子羊吗？》，范吉利斯的合成器配乐与东方广告牌霓虹至今仍在定义赛博城市图景。</p><p>社团讨论看点：洛伊在屋顶念出的那段“我见过你们人类无法置信的事……都将消逝在时间中，就像雨中泪水”，以及“戴克本身是不是复制人”的百年公案。</p>",
    },
    {
      title: "回到未来",
      creator: "罗伯特·泽米吉斯",
      category: "电影",
      year: 1985,
      sort: 87,
      file: "32_back_to_future.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E5%9B%9E%E5%88%B0%E6%9C%AA%E6%9D%A5",
      summary: "鬼马高中生马丁开着布朗博士用 DMC-12 跑车改装的时空机器意外跌回 1955 年，还一不小心弄乱了父母相恋的因果，必须在毕业舞会前借助闪电重返未来。",
      content:
        "<p>三幕剧结构精准到教科书级别的泛科幻青春冒险神作，通量电容器与 88 英里时速的火焰胎印早已成为流行文化经典图腾。</p><p>社团讨论看点：照片人物逐渐消失的“祖母悖论”通俗化演出，以及轻快浪漫主义视野下的时间旅行叙事。</p>",
    },
    // 12 Games
    {
      title: "赛博朋克2077",
      creator: "CD Projekt Red",
      category: "游戏",
      year: 2020,
      sort: 86,
      file: "33_cyberpunk2077.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E8%B5%9B%E5%8D%9A%E6%9C%8B%E5%85%8B2077",
      summary: "第一人称开放世界赛博朋克 RPG。雇佣兵 V 因一次 Relic 芯片盗窃陷入脑内记忆覆盖危机，与强尼·银手的电子幽灵共处一脑，穿行于巨型公司主宰的夜之城。",
      content:
        "<p>结合桌游《Cyberpunk 2020》世界观、《往日之影》谍战扩展与动画《边缘行者》，立体呈现出义体赛博精神病、黑墙 AI 与跨国巨头权谋。</p><p>社团讨论看点：太阳、星星、恶魔还是高塔结局最打动你？当灵魂只剩芯片里的神经数据，什么叫作“在夜之城留下传奇”。</p>",
    },
    {
      title: "星际拓荒",
      creator: "Mobius Digital",
      category: "游戏",
      year: 2019,
      sort: 85,
      file: "34_outer_wilds.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E6%98%9F%E9%9A%9B%E6%8B%93%E8%8D%92",
      summary: "没有经验值与升级，仅靠好奇心和 22 分钟超新星循环驱动的太空探索神作。驾驶木质飞船造访沙漏双星、深巨星与黑洞碎空星，拼凑挪麦人的宇宙之眼谜题。",
      content:
        "<p>每颗星球都按真实引力与轨道即时演算物理规则，玩家在每一次循环死亡间积累的唯有纯正的知识与震撼。</p><p>社团讨论看点：不靠战斗而纯靠考古解谜推进的“知识锁”精妙设计，以及当全部旅伴围坐在宇宙终焉篝火前共同奏响乐器时的宇宙级浪漫。</p>",
    },
    {
      title: "传送门2",
      creator: "Valve",
      category: "游戏",
      year: 2011,
      sort: 84,
      file: "35_portal2.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E5%82%B3%E9%80%81%E9%96%802",
      summary: "光圈科技废墟里苏醒的试验体雪儿，手持双色空间传送门枪，再度与毒舌人工智能 GLaDOS、话痨核心惠特利以及变成土豆电池的前宿主展开智斗与逃亡。",
      content:
        "<p>第一人称物理空间解谜巅峰之作，“动量守恒：速入速出”加上排斥凝胶、光桥、牵引光束营造出无懈可击的心流关卡节奏。</p><p>社团讨论看点：黑色幽默语音演出背后的光圈科技悲剧史、惠特利从笨拙向导变为疯狂主宰的反转，以及结尾射向月亮的那一枪。</p>",
    },
    {
      title: "底特律：化身为人",
      creator: "Quantic Dream",
      category: "游戏",
      year: 2018,
      sort: 83,
      file: "36_detroit.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E5%BA%95%E7%89%B9%E5%BE%8B%EF%BC%9A%E8%AE%8A%E4%BA%BA",
      summary: "2038 年仿生人遍布底特律的近未来，调查官康纳、保姆卡菈与领袖马库斯三条网状分岐交汇——每一次按钮抉择都将决定仿生人平权运动走向温和还是战火。",
      content:
        "<p>以电影化互动叙事与庞大树状流程图闻名，直观摆出“异常仿生人究竟是程序故障还是自由意志觉醒”的伦理考题。</p><p>社团讨论看点：如果人类与仿生人共同面临生存资源冲突，康纳该选择做忠诚的机器还是变成“异常者”？汉克与康纳的忘年拍档线。</p>",
    },
    {
      title: "尼尔：机械纪元",
      creator: "白金工作室 / 横尾太郎",
      category: "游戏",
      year: 2017,
      sort: 82,
      file: "37_nier_automata.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E5%B0%BC%E7%88%BE%EF%BC%9A%E8%87%AA%E5%8B%95%E4%BA%BA%E5%BD%A2",
      summary: "人类退居月球万年后的废土地球，寄叶人造人 2B 与 9S 对抗外星机械生物群，却在多周目视角翻转中剥开“人类早已灭绝”与虚无轮回战争的残酷真相。",
      content:
        "<p>横尾太郎将弹幕、3D 动作与元叙事结合得淋漓尽致，冈部启一的交响吟唱与真结局 E 中全球玩家跨越存档牺牲接力的瞬间令人终身难忘。</p><p>社团讨论看点：没有造物主之后的意义追寻、9S 执念崩溃线的痛感，以及把“删除个人存档拯救陌生玩家”变成机制的一部分有多天才。</p>",
    },
    {
      title: "泰坦陨落2",
      creator: "Respawn Entertainment",
      category: "游戏",
      year: 2016,
      sort: 81,
      file: "38_titanfall2.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E6%B3%B0%E5%9D%A6%E9%99%8D%E8%87%A82",
      summary: "步兵库珀在战火中接手先锋级泰坦 BT-7274，借高速滑墙跑酷与机械重炮突破星际边境，其中仅用一台时空切换腕表的《因果效应》一关至今被奉为关卡圣殿。",
      content:
        "<p>短短六小时单人战役每一关都塞入全新玩法机制，人机搭档从公事公办的“协议三：保护铁驭”一步步沉淀出过命默契。</p><p>社团讨论看点：对比“过去/现在瞬切时间跳跃”的关卡奇迹，以及最后“相信我（Trust me）”抛投瞬间直击心扉的机甲情谊。</p>",
    },
    {
      title: "质量效应2",
      creator: "BioWare",
      category: "游戏",
      year: 2010,
      sort: 80,
      file: "39_mass_effect2.png",
      external_url: "https://zh.wikipedia.org/wiki/%E8%B4%A8%E9%87%8F%E6%95%88%E5%BA%942",
      summary: "美式太空歌剧 RPG 王冠。死而复生的薛帕德指挥官驶向欧米伽-4 质量中继器，一边招募十位跨种族怪才完成各自忠诚任务，一边准备全员可能阵亡的自杀小队总攻。",
      content:
        "<p>以极其扎实的星系百科设定、鲜活的外星队友塑造（盖拉斯、莫丁、塔莉、塞恩等）与全船生死挂钩的终局任务闻名业界。</p><p>社团讨论看点：零号元素驱动的质量效应宇宙观、不同种族文化冲突，以及最后根据准备工作与分配决定生死的“自杀任务”设计。</p>",
    },
    {
      title: "死亡搁浅",
      creator: "小岛工作室 / 小岛秀夫",
      category: "游戏",
      year: 2019,
      sort: 79,
      file: "40_death_stranding.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E6%AD%BB%E4%BA%A1%E6%93%B1%E6%B7%BA",
      summary: "大灭绝“死亡搁浅”引发时间雨、BT 幽灵与冥滩降临。送货员山姆背起 BB 育婴舱穿过冰岛地貌般的破碎大陆，用滑索与脚印把孤立的人类城市重新连入开罗尔网络。",
      content:
        "<p>小岛秀夫大胆把“送快递与克服地形摩擦力”做成核心玩法，通过异步联机系统让素昧平生的玩家共修高速公路与避雨亭。</p><p>社团讨论看点：当孤独行路忽然听见远方玩家留下的“点赞”与 Low Roar 歌声时的救赎感，以及作品在“绳索与棍棒”隐喻上的后现代预言性。</p>",
    },
    {
      title: "半条命2",
      creator: "Valve",
      category: "游戏",
      year: 2004,
      sort: 78,
      file: "41_half_life2.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E5%8D%8A%E8%A1%B0%E6%9C%9F2",
      summary: "理论物理学家戈登·弗里曼从 G-Man 冻结的时空中唤醒，置身于外星“联合军”极权高压统治的 17 号城市，举起能吸起锯片和暗能量球的重力枪掀起反抗。",
      content:
        "<p>2004 年以 Source 引擎惊人的实时物理演算与微表情塑造震撼游戏史，全程第一人称无缝长镜头叙事拒绝传统过场动画。</p><p>社团讨论看点：“拿起那只罐头”的无形压迫开场、莱温霍姆僵尸镇用重力枪配合锯片的物理玩法自由度，以及令人念念不忘的未完悬念。</p>",
    },
    {
      title: "戴森球计划",
      creator: "柚子猫游戏",
      category: "游戏",
      year: 2021,
      sort: 77,
      file: "42_dyson_sphere.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E6%88%B4%E6%A3%AE%E7%90%83%E8%AE%A1%E5%88%92",
      summary: "国产硬核科幻自动化建造神作。玩家操控机甲“伊卡洛斯”降落随机星团，从手搓铁块起步一路铺设跨星系物流塔，最终把整颗恒星包裹在壮丽的戴森球巨构之中。",
      content:
        "<p>由重庆五人初创团队起步开发，却精准击中了全人类对“卡尔达肖夫 II 型文明恒星工程”与工业流线美学的极致渴望。</p><p>社团讨论看点：当第一批太阳帆射入轨道、戴森壳层在行星天际线徐徐旋转遮天蔽日时的工业奇观，以及跨星系供应链优化的爽感。</p>",
    },
    {
      title: "群星（Stellaris）",
      creator: "Paradox Development Studio",
      category: "游戏",
      year: 2016,
      sort: 76,
      file: "43_stellaris.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E7%BE%A4%E6%98%9F_(%E6%B8%B8%E6%88%8F)",
      summary: "终极太空大战略“4X 科幻模拟器”。自建种族政体跨越超空间航道探索未知星域，遭遇失落帝国与三大天灾危机，亦可化身守护和平或吞噬星海的银河天灾。",
      content:
        "<p>被科幻迷戏称为“星海第四天灾生成器”，几乎囊括了黄金时代以来所有硬核与太空歌剧概念：环形世界、物质解压器、灵能飞升、合成人飞升与黑洞巨构。</p><p>社团讨论看点：你最常玩哪种思潮与飞升路线（机械飞升、灵能还是基因飞升）？遇到“高维恶魔/肃正协议”天灾时如何守住防线。</p>",
    },
    {
      title: "命运石之门",
      creator: "5pb. / Nitroplus",
      category: "游戏",
      year: 2009,
      sort: 75,
      file: "44_steins_gate.jpg",
      external_url: "https://zh.wikipedia.org/wiki/%E5%91%BD%E9%81%8B%E7%9F%B3%E4%B9%8B%E9%96%80",
      summary: "自称疯狂科学家“凤凰院凶真”的大学生冈部伦太郎，在秋叶原租屋里用微波炉与旧手机偶然造出发送过去短信的“D-Mail”，结果世界线收束将挚友推向既定悲剧。",
      content:
        "<p>结合 2000 年真实网络“约翰·提托”都市传说与严密的“世界线收束”因果论，前期中二日常与中期突如其来的绝望时间循环反差极强。</p><p>社团讨论看点：如何在“世界线收束必死”的法则下借助“欺骗自己过去感知”的逆向闭环，踏入那唯一 1% 阻隔之外的命运石之门（Steins;Gate）。</p>",
    },
  ];

  for (const item of ITEMS) {
    let existing = null;
    try {
      existing = app.findFirstRecordByFilter(
        "works",
        "title = {:title} && category = {:category}",
        { title: item.title, category: item.category }
      );
    } catch (_) {}

    if (existing) {
      if (!existing.getString("cover")) {
        const file = $filesystem.fileFromPath(baseDir + item.file);
        existing.set("cover", file);
        app.save(existing);
      }
      continue;
    }

    const rec = new Record(worksCol);
    rec.set("title", item.title);
    rec.set("creator", item.creator);
    rec.set("category", item.category);
    rec.set("year", item.year);
    rec.set("summary", item.summary);
    rec.set("content", item.content);
    rec.set("external_url", item.external_url);
    rec.set("allow_comments", true);
    rec.set("published", true);
    rec.set("pinned", false);
    rec.set("sort", item.sort);
    const file = $filesystem.fileFromPath(baseDir + item.file);
    rec.set("cover", file);
    app.save(rec);
  }
}, (app) => {
  const titles = [
    "沙丘2",
    "火星救援",
    "头号玩家",
    "楚门的世界",
    "终结者2：审判日",
    "第九区",
    "银翼杀手",
    "回到未来",
    "赛博朋克2077",
    "星际拓荒",
    "传送门2",
    "底特律：化身为人",
    "尼尔：机械纪元",
    "泰坦陨落2",
    "质量效应2",
    "死亡搁浅",
    "半条命2",
    "戴森球计划",
    "群星（Stellaris）",
    "命运石之门",
  ];
  for (const title of titles) {
    try {
      const rec = app.findFirstRecordByFilter("works", "title = {:title}", { title });
      if (rec) app.delete(rec);
    } catch (_) {}
  }
});
