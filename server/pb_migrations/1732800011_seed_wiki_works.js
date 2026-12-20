/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const worksCol = app.findCollectionByNameOrId("works");

  const SEED_WORKS = [
    {
      title: "星际穿越",
      creator: "克里斯托弗·诺兰",
      category: "电影",
      year: 2014,
      pinned: true,
      sort: 100,
      external_url: "https://zh.wikipedia.org/wiki/%E6%98%9F%E9%99%85%E7%A9%BF%E8%B6%8A",
      summary: "地球遭遇枯萎病危机之际，宇航员库珀穿越土星旁的虫洞跨越星际寻找人类新家园，以黑洞物理与引力时间膨胀串联起跨维度的亲情羁绊。",
      content:
        "<p>2014 年上映的硬科幻史诗电影，由克里斯托弗·诺兰执导，物理学家基普·索恩担任科学顾问并参与构建了旋转黑洞“卡冈图雅”的视觉模型。</p><p>社团讨论看点：广义相对论下的引力时间膨胀效应、五维超立方体中的因果闭环，以及“爱能否跨越时空维度”这一浪漫与理性交织的核心命题。</p>",
    },
    {
      title: "三体",
      creator: "刘慈欣",
      category: "小说",
      year: 2006,
      pinned: true,
      sort: 99,
      external_url: "https://zh.wikipedia.org/wiki/%E4%B8%89%E4%BD%93_(%E5%B0%8F%E8%AF%B4)",
      summary: "中国当代科幻代表作，2015 年雨果奖最佳长篇小说得主。“地球往事三部曲”首部曲，从红岸基地的射电信号揭开人类与三体文明博弈的序幕。",
      content:
        "<p>刘慈欣于 2006 年在《科幻世界》连载的长篇科幻小说，将历史伤痕、前沿高能物理、三体运动难题与外星文明接触融为一体。</p><p>社团讨论看点：科学边界与“物理学不存在了”的认知冲击、三体游戏中的文明轮回，以及后续《黑暗森林》《死神永生》所延展的宇宙社会学尺度。</p>",
    },
    {
      title: "攻壳机动队（1995）",
      creator: "押井守",
      category: "动画",
      year: 1995,
      pinned: true,
      sort: 98,
      external_url:
        "https://zh.wikipedia.org/wiki/%E6%94%BB%E6%AE%BC%E6%A9%9F%E5%8B%95%E9%9A%8A_(1995%E5%B9%B4%E9%9B%BB%E5%BD%B1)",
      summary: "押井守执导、改编自士郎正宗原作的赛博朋克动画电影经典。2029 年高义体化都市中，草薙素子在追查黑客“傀儡师”时叩问灵魂与自我意识的边界。",
      content:
        "<p>1995 年由 Production I.G 制作的动画电影杰作，其香港城市意象启发的视觉美学与川井宪次的配乐对《黑客帝国》等作品影响深远。</p><p>社团讨论看点：当肉体与记忆皆可义体化与篡改，“Ghost（灵魂）”还剩下什么？纯网络诞生的意识体是否享有生命定义？</p>",
    },
    {
      title: "流浪地球2",
      creator: "郭帆",
      category: "电影",
      year: 2023,
      pinned: true,
      sort: 97,
      external_url: "https://zh.wikipedia.org/wiki/%E6%B5%81%E6%B5%AA%E5%9C%B0%E7%90%832",
      summary: "刘慈欣同名小说衍生前传电影。面对氦闪危机初现，全球联合在“移山计划”行星发动机与“数字生命计划”两条路线间展开史诗级抉择。",
      content:
        "<p>2023 年上映的中国工业科幻大片，通过刘培强、图恒宇、周喆直三条线并进，勾勒出太空电梯、量子计算机 MOSS 与核爆月球的奇观世界观。</p><p>社团讨论看点：肉身带地球逃亡的“移山派”与意识上传的“数字生命派”之争，以及集体主义视野下的末日救赎叙事。</p>",
    },
    {
      title: "沙丘",
      creator: "弗兰克·赫伯特",
      category: "小说",
      year: 1965,
      pinned: false,
      sort: 95,
      external_url: "https://zh.wikipedia.org/wiki/%E6%B2%99%E4%B8%98_(%E5%B0%8F%E8%AF%B4)",
      summary: "太空歌剧与生态科幻的不朽丰碑。围绕沙漠行星厄拉科斯的“香料”争夺，交织星际帝国政治权谋、弗雷曼生态改造与救世主预言的反思。",
      content:
        "<p>弗兰克·赫伯特出版于 1965 年的经典长篇，包揽首届星云奖与雨果奖最佳长篇小说，构筑了没有思考机器的“门塔特”宇宙格局。</p><p>社团讨论看点：生态水文设定的严谨构想、“巴特勒圣战”后人类潜能的开发，以及作者对魅力型领袖与狂热宗教预言的批判。</p>",
    },
    {
      title: "银翼杀手2049",
      creator: "丹尼斯·维伦纽瓦",
      category: "电影",
      year: 2017,
      pinned: false,
      sort: 94,
      external_url: "https://zh.wikipedia.org/wiki/%E9%8A%80%E7%BF%BC%E6%AE%BA%E6%89%8B2049",
      summary: "1982 年经典赛博朋克电影的正统续章。新一代复制人银翼杀手 K 在一次寻骸任务中，意外踏上追寻“灵魂诞生地”与自身记忆真伪的孤独旅途。",
      content:
        "<p>丹尼斯·维伦纽瓦执导、罗杰·迪金斯掌镜，荣获奥斯卡最佳摄影与最佳视觉效果奖，以巨构废土与霓虹迷雾重塑新黑色科幻美学。</p><p>社团讨论看点：复制人与全息伴侣 JOI 之间的情感投射是否真实？当 K 发现自己并非“天选之子”却仍选择奔赴牺牲时的人性闪光。</p>",
    },
    {
      title: "阿基拉",
      creator: "大友克洋",
      category: "动画",
      year: 1988,
      pinned: false,
      sort: 93,
      external_url: "https://zh.wikipedia.org/wiki/%E4%BA%9A%E5%9F%BA%E6%8B%89_(%E7%94%B5%E5%BD%B1)",
      summary: "大友克洋自编自导的赛博朋克与反乌托邦动画里程碑。在废墟上重建的 2019 年“新东京”，暴走族少年铁雄失控的超能力唤醒了沉睡的毁灭力量。",
      content:
        "<p>1988 年以超越时代的赛璐珞手绘密度震惊世界影坛，金田的红色摩托滑行镜头已成为横跨动画、电影与游戏的经典符号。</p><p>社团讨论看点：极端工业压抑下的青年躁动、生物进化失控的恐怖美学，以及末日重启时所隐喻的宇宙大爆炸意象。</p>",
    },
    {
      title: "降临",
      creator: "丹尼斯·维伦纽瓦",
      category: "电影",
      year: 2016,
      pinned: false,
      sort: 92,
      external_url: "https://zh.wikipedia.org/wiki/%E9%99%8D%E4%B8%B4_(%E7%94%B5%E5%BD%B1)",
      summary: "改编自特德·姜《你一生的故事》。十二座神秘外星飞船降临地球，语言学家路易斯在破译七肢桶环形文字的过程中，领悟了非线性时间与爱之宿命。",
      content:
        "<p>少见的将语言学、符号破译置于核心的第一类接触科幻电影，配乐与摄影营造出静谧而崇高的异星压迫感。</p><p>社团讨论看点：语言思维如何反过来重塑感知时间的方式？如果早已预见人生全部悲喜，你还会不会走入这一生？</p>",
    },
    {
      title: "基地",
      creator: "艾萨克·阿西莫夫",
      category: "小说",
      year: 1951,
      pinned: false,
      sort: 91,
      external_url: "https://zh.wikipedia.org/wiki/%E5%9F%BA%E5%9C%B0_(%E5%B0%8F%E8%AA%AA)",
      summary: "科幻黄金时代“基地系列”开篇经典。数学家哈里·谢顿以“心理史学”推演银河帝国万年兴衰，在银河边缘建立保存人类火种的“第一基地”。",
      content:
        "<p>1951 年集结出版的“基地三部曲”首部，荣获 1966 年雨果奖“史上最佳系列”殊荣，深刻塑造了后续太空歌剧与银河政治小说的写作范式。</p><p>社团讨论看点：“心理史学”的群体统计确定论与历史必然性、“科学即宗教”的过渡期统治术，以及屡次化险为夷的谢顿危机布局。</p>",
    },
    {
      title: "黑客帝国",
      creator: "沃卓斯基姐妹",
      category: "电影",
      year: 1999,
      pinned: false,
      sort: 90,
      external_url: "https://zh.wikipedia.org/wiki/%E9%BB%91%E5%AE%A2%E5%B8%9D%E5%9B%BD",
      summary: "划时代的赛博朋克哲学动作大片。年轻程序员尼奥服下红药丸醒来，发现人类肉身只是机器能源电池，真正的感知全都运行在虚拟母体“矩阵”之中。",
      content:
        "<p>1999 年横空出世，以“子弹时间”改写动作特效史，同时融入柏拉图洞穴寓言、庄周梦蝶、鲍德里亚拟像理论与基督教救世主隐喻。</p><p>社团讨论看点：红药丸与蓝药丸的真实困境、特工史密斯的“人类病毒论”，以及当清醒意味着残酷现实时该如何抉择。</p>",
    },
    {
      title: "银河系漫游指南",
      creator: "道格拉斯·亚当斯",
      category: "小说",
      year: 1979,
      pinned: false,
      sort: 89,
      external_url:
        "https://zh.wikipedia.org/wiki/%E9%93%B6%E6%B2%B3%E7%B3%BB%E6%BC%AB%E6%B8%B8%E6%8C%87%E5%8D%97%E7%B3%BB%E5%88%97",
      summary: "荒诞英式科幻喜剧巅峰。地球因挡住超空间高速通道被强拆后，倒霉地球人亚瑟带着一条毛巾开启荒唐漫游，还顺带揭晓了终极答案——“42”。",
      content:
        "<p>道格拉斯·亚当斯从 BBC 广播剧延伸出的五部曲小说，以犀利辛辣的官僚讽刺与天马行空的无厘头想象独步科幻史。</p><p>社团讨论看点：“不要恐慌（Don't Panic）”为何成为极客文化圣经、非概率驱动引擎的脑洞，以及“生命、宇宙和一切的终极答案是 42”的幽默哲学。</p>",
    },
    {
      title: "红辣椒（盗梦侦探）",
      creator: "今敏",
      category: "动画",
      year: 2006,
      pinned: false,
      sort: 89,
      external_url: "https://zh.wikipedia.org/wiki/%E7%9B%9C%E5%A4%A2%E5%81%B5%E6%8E%A2_(%E9%9B%BB%E5%BD%B1)",
      summary: "鬼才导演今敏生前最后一部动画长片，改编自筒井康隆同名科幻小说。精神治疗仪“DC MINI”失窃后，共享梦境彻底失控并与现实街道轰然融合。",
      content:
        "<p>配乐大师平泽进的电子音浪与今敏令人目眩的匹配剪辑结合，塑造出梦境游行百鬼夜行的狂欢式想象奇观，也是影迷津津乐道的灵感源泉。</p><p>社团讨论看点：互联网时代的人格面具（敦子与“红辣椒”）、电影视听语言的自我指涉，以及压抑欲望突破理智防线后的失序与和解。</p>",
    },
    {
      title: "2001太空漫游",
      creator: "斯坦利·库布里克",
      category: "电影",
      year: 1968,
      pinned: false,
      sort: 88,
      external_url:
        "https://zh.wikipedia.org/wiki/2001%E5%A4%AA%E7%A9%BA%E6%BC%AB%E9%81%8A_(%E9%9B%BB%E5%BD%B1)",
      summary: "库布里克与阿瑟·克拉克同步共创的影史神作。从猿人拾起骨棒飞向星空到木星轨道上 HAL 9000 的冷峻红眼，以极简台词凝视人类文明的进化。",
      content:
        "<p>早在人类真正登月前一年便以惊人的写实模型拍出失重太空舱，全片仅约四分之一篇幅有对白，用《查拉图斯特拉如是说》完成跨度四百万年的剪辑跳跃。</p><p>社团讨论看点：黑色石碑象征的智慧引导者、AI 计算机 HAL 在“任务保密与如实汇报”悖论下的觉醒杀意，以及结尾星孩诞生的哲学隐喻。</p>",
    },
    {
      title: "神经漫游者",
      creator: "威廉·吉布森",
      category: "小说",
      year: 1984,
      pinned: false,
      sort: 87,
      external_url: "https://zh.wikipedia.org/wiki/%E7%A5%9E%E7%BB%8F%E6%BC%AB%E6%B8%B8%E8%80%85",
      summary: "赛博朋克开山圣经，唯一同时横扫雨果、星云、菲利普·K·迪克三大奖的小说。“高科技、低生活”的千叶城里，落魄黑客凯斯受雇执行一次骇入 AI 核心的绝密行动。",
      content:
        "<p>1984 年首次系统性提出“赛博空间（Cyberspace）”概念，构建出跨国财阀支配、神经直连脑机接口与人工智能渴望破笼合并的冷峻未来。</p><p>社团讨论看点：人工智能“冬寂”与“神经漫游者”各自代表的理性与感应面、义体改造中的身体异化，以及它如何预言并塑造了今日的互联网想象。</p>",
    },
    {
      title: "盗梦空间",
      creator: "克里斯托弗·诺兰",
      category: "电影",
      year: 2010,
      pinned: false,
      sort: 86,
      external_url: "https://zh.wikipedia.org/wiki/%E5%85%A8%E9%9D%A2%E5%95%9F%E5%8B%95",
      summary: "将潜意识盗窃改写为高密度劫盗大片。造梦团队必须潜入目标人物的四层梦境深处，完成最危险的“植入想法”任务，却时刻面临迷失混沌边缘的风险。",
      content:
        "<p>克里斯托弗·诺兰自编自导的科幻悬疑经典，以实拍旋转走廊打斗、层层递增的时间流速差异与对称叙事结构闻名。</p><p>社团讨论看点：四层梦境时间比例的数学严谨性、图腾陀螺最终是真是假的开放式悬念，以及潜意识执念如何化作心魔。</p>",
    },
    {
      title: "穿越时空的少女",
      creator: "细田守",
      category: "动画",
      year: 2006,
      pinned: false,
      sort: 86,
      external_url:
        "https://zh.wikipedia.org/wiki/%E8%B7%B3%E8%BA%8D%E5%90%A7%EF%BC%81%E6%99%82%E7%A9%BA%E5%B0%91%E5%A5%B3",
      summary: "筒井康隆经典小说廿年后的青春续章。高二女生真琴意外获得“时间跳跃”能力，一次次重来躲避尴尬与挽回告白，却发现每次改写都在他人身上留下代价。",
      content:
        "<p>细田守联手奥寺佐渡子与角色设计贞本义行打造的夏日泛科幻名作，“Time waits for no one”的理科教室黑板与全力奔跑的身影成为一代人的记忆。</p><p>社团讨论看点：日常系时间循环规则里的“守恒代价”，以及青春期逃避选择与鼓起勇气面对未来的成长隐喻。</p>",
    },
    {
      title: "你一生的故事",
      creator: "特德·姜（姜峯楠）",
      category: "小说",
      year: 1998,
      pinned: false,
      sort: 85,
      external_url:
        "https://zh.wikipedia.org/wiki/%E4%BD%A0%E4%B8%80%E7%94%9F%E7%9A%84%E6%95%85%E4%BA%8B",
      summary: "当代华裔科幻大师特德·姜的代表短篇集（电影《降临》原著）。由“费马最少时间原理”切入外星七肢桶目的论时空观，冷静却深情地写给女儿一生的信。",
      content:
        "<p>同名篇目曾获 2000 年星云奖最佳中篇小说，集内亦收录《巴比伦塔》《领悟》《地狱是没有上帝的存在》等思维实验极度缜密的佳作。</p><p>社团讨论看点：因果序列与目的论物理原理的互文、预先知道结局后的自由意志何在，以及理科思维下极其克制的诗意表达。</p>",
    },
    {
      title: "机器人总动员（WALL·E）",
      creator: "安德鲁·斯坦顿",
      category: "动画",
      year: 2008,
      pinned: false,
      sort: 85,
      external_url: "https://zh.wikipedia.org/wiki/%E7%93%A6%E5%8A%9B_(%E9%9B%BB%E5%BD%B1)",
      summary: "皮克斯最浪漫的太空环保寓言。垃圾淹没的地球上独自工作了七百年的拾荒机器人瓦力，为了追随一株绿色嫩芽与白色探测器伊芙踏入星海。",
      content:
        "<p>前四十分钟几乎没有人类台词却充满动人戏剧张力，斩获奥斯卡最佳动画长片，将反消费主义反思包裹在纯真机械恋曲之中。</p><p>社团讨论看点：极简音效如何构建角色情感、“公理号”上全自动享乐退化的人类文明警示，以及 AI 船长违抗过时指令的人文瞬间。</p>",
    },
    {
      title: "瞬息全宇宙",
      creator: "关家永 / 丹尼尔·沙伊纳特",
      category: "电影",
      year: 2022,
      pinned: false,
      sort: 84,
      external_url:
        "https://zh.wikipedia.org/wiki/%E5%AA%BD%E7%9A%84%E5%A4%9A%E9%87%8D%E5%AE%87%E5%AE%99",
      summary: "第 95 届奥斯卡最佳影片横扫之作。被税务与家庭琐事淹没的中年母亲秀莲，借用荒诞脑洞触发“宇宙跳跃”，在亿万平行分支里对抗虚无贝果。",
      content:
        "<p>将量子多重宇宙概念与亚洲移民家庭代际冲突、武打致敬和后现代拼贴完美杂糅，跳出传统严肃科幻的另类泛科幻狂想曲。</p><p>社团讨论看点：当你在所有宇宙都微不足道、滑向虚无主义的“全配贝果”时，为何反而能诞生如两块静止石头般最温柔的善良与爱。</p>",
    },
    {
      title: "安德的游戏",
      creator: "奥森·斯科特·卡德",
      category: "小说",
      year: 1985,
      pinned: false,
      sort: 83,
      external_url: "https://zh.wikipedia.org/wiki/%E5%AE%89%E5%BE%B7%E7%9A%84%E6%B8%B8%E6%88%8F",
      summary: "军校少年成长与星际战争伦理双重神作。外星虫族威胁之下，年幼天才安德在失重“战斗学校”不断通关残酷战术模拟，直至面对那场以为只是演习的终局之战。",
      content:
        "<p>少数连续两年以《安德的游戏》及续集《死者代言人》包揽雨果、星云双料最佳长篇的传奇系列。</p><p>社团讨论看点：零重力三维战斗室的空间战术想象、大人以拯救之名对孩童纯真的系统性剥削，以及跨越物种鸿沟却太迟的共情。</p>",
    },
    {
      title: "蜘蛛侠：平行宇宙",
      creator: "鲍勃·佩尔西凯蒂 / 彼得·拉姆齐 / 罗德尼·罗斯曼",
      category: "动画",
      year: 2018,
      pinned: false,
      sort: 83,
      external_url:
        "https://zh.wikipedia.org/wiki/%E8%9C%98%E8%9B%9B%E4%BA%BA%EF%BC%9A%E6%96%B0%E5%AE%87%E5%AE%99",
      summary: "彻底革新三维动画视觉表达的超英泛科幻佳作。普通少年迈尔斯被变异蜘蛛咬伤后，必须联手来自五个不同次元、画风迥异的蜘蛛侠守护宇宙稳定。",
      content:
        "<p>大胆取消动态模糊、叠加美漫网点与抽帧技术，获得奥斯卡最佳动画长片，使“任何人都可以戴上面具”的平民英雄理念焕然一新。</p><p>社团讨论看点：不同宇宙角色在同一画面内共存不同帧率的美术革新、“信念之跃（Leap of Faith）”的成长节点设计。</p>",
    },
    {
      title: "挽救计划",
      creator: "安迪·威尔",
      category: "小说",
      year: 2021,
      pinned: false,
      sort: 82,
      external_url: "https://zh.wikipedia.org/wiki/%E6%A5%B5%E9%99%90%E8%BF%94%E8%88%AA",
      summary: "《火星救援》作者又一硬核科学解谜佳作。失忆的中学科学老师独自醒在光年外的星舰上，一边靠物理实验拼凑危机真相，一边与外星工程师“洛基”结下跨星系友谊。",
      content:
        "<p>安迪·威尔擅长将化学计算、微生物能量转化与天体轨道力学转化为密室逃脱般的酣畅阅读体验，并赋予外星伙伴极高可爱度。</p><p>社团讨论看点：噬星体生物学设定与光速推进方案、跨物种“音阶翻译”的沟通巧思，以及结尾放弃回地球救友的选择弧光。</p>",
    },
    {
      title: "新·福音战士剧场版：终",
      creator: "庵野秀明",
      category: "动画",
      year: 2021,
      pinned: false,
      sort: 81,
      external_url:
        "https://zh.wikipedia.org/wiki/%E7%A6%8F%E9%9F%B3%E6%88%B0%E5%A3%AB%E6%96%B0%E5%8A%87%E5%A0%B4%E7%89%88%EF%BC%9A%E7%B5%82",
      summary: "横跨二十六年的新世纪福音战士系列终章。走出封闭内心的真嗣在第三村看见人们活下去的韧性，最终乘上初号机于“反宇宙”与父亲完成了跨越宿命的和解。",
      content:
        "<p>2021 年上映的“福音战士新剧场版”第四部完结篇，庵野秀明从早期特摄摄影棚实景破墙到成年生活和解，为整个 EVA 划下句点。</p><p>社团讨论看点：人类补完计划的终极形态、“没有 EVA 的新世界”之元叙事告别，以及从逃避到奔出车站的成长跨越。</p>",
    },
    {
      title: "风之谷",
      creator: "宫崎骏",
      category: "动画",
      year: 1984,
      pinned: false,
      sort: 80,
      external_url: "https://zh.wikipedia.org/wiki/%E9%A2%A8%E4%B9%8B%E8%B0%B7_(%E9%9B%BB%E5%BD%B1)",
      summary: "宫崎骏执导的生态废土幻想经典。工业文明经“火之七日”毁灭千年后，边陲少女娜乌西卡御风飞行于剧毒腐海，揭开了王虫与孢子净化土壤的生命真相。",
      content:
        "<p>1984 年公映并直接促成吉卜力工作室创立的作品，构建出巨神兵废土美学、腐海生态循环与军阀争霸的宏阔世界观。</p><p>社团讨论看点：看似夺命的“腐海与王虫”实为地球自我净化的免疫系统这一生态反转，以及技术重启（巨神兵）与共生的永恒拷问。</p>",
    },
  ];

  for (const item of SEED_WORKS) {
    let existing = null;
    try {
      existing = app.findFirstRecordByFilter(
        "works",
        "title = {:title} && category = {:category}",
        { title: item.title, category: item.category }
      );
    } catch (_) {}

    if (existing) continue;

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
    rec.set("pinned", item.pinned);
    rec.set("sort", item.sort);
    app.save(rec);
  }
}, (app) => {
  const titles = [
    "星际穿越",
    "三体",
    "攻壳机动队（1995）",
    "流浪地球2",
    "沙丘",
    "银翼杀手2049",
    "阿基拉",
    "降临",
    "基地",
    "黑客帝国",
    "银河系漫游指南",
    "红辣椒（盗梦侦探）",
    "2001太空漫游",
    "神经漫游者",
    "盗梦空间",
    "穿越时空的少女",
    "你一生的故事",
    "机器人总动员（WALL·E）",
    "瞬息全宇宙",
    "安德的游戏",
    "蜘蛛侠：平行宇宙",
    "挽救计划",
    "新·福音战士剧场版：终",
    "风之谷",
  ];
  for (const title of titles) {
    try {
      const rec = app.findFirstRecordByFilter("works", "title = {:title}", { title });
      if (rec) app.delete(rec);
    } catch (_) {}
  }
});
