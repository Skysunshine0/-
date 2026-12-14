/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  const COVER_MAP = [
    { title: "星际穿越", file: "01_interstellar.jpg" },
    { title: "三体", file: "02_threebody.jpg" },
    { title: "攻壳机动队（1995）", file: "03_ghost_in_the_shell.jpg" },
    { title: "流浪地球2", file: "04_wandering_earth_2.jpg" },
    { title: "沙丘", file: "05_dune.jpg" },
    { title: "银翼杀手2049", file: "06_blade_runner_2049.jpg" },
    { title: "阿基拉", file: "07_akira.jpg" },
    { title: "降临", file: "08_arrival.jpg" },
    { title: "基地", file: "09_foundation.jpg" },
    { title: "黑客帝国", file: "10_the_matrix.png" },
    { title: "银河系漫游指南", file: "11_hitchhiker.jpg" },
    { title: "红辣椒（盗梦侦探）", file: "12_paprika.jpg" },
    { title: "2001太空漫游", file: "13_2001_odyssey.jpg" },
    { title: "神经漫游者", file: "14_neuromancer.jpg" },
    { title: "盗梦空间", file: "15_inception.jpg" },
    { title: "穿越时空的少女", file: "16_girl_leapt_time.jpg" },
    { title: "你一生的故事", file: "17_stories_your_life.jpg" },
    { title: "机器人总动员（WALL·E）", file: "18_wall_e.jpg" },
    { title: "瞬息全宇宙", file: "19_eeaao.jpg" },
    { title: "安德的游戏", file: "20_enders_game.jpg" },
    { title: "蜘蛛侠：平行宇宙", file: "21_spider_verse.png" },
    { title: "挽救计划", file: "22_project_hail_mary.jpg" },
    { title: "新·福音战士剧场版：终", file: "23_eva_thrice.png" },
    { title: "风之谷", file: "24_nausicaa.jpg" },
  ];

  const baseDir = app.dataDir() + "/../seed_covers/";

  for (const item of COVER_MAP) {
    let rec = null;
    try {
      rec = app.findFirstRecordByFilter("works", "title = {:title}", { title: item.title });
    } catch (_) {}

    if (!rec || rec.getString("cover")) {
      continue;
    }

    const file = $filesystem.fileFromPath(baseDir + item.file);
    rec.set("cover", file);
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
      if (rec && rec.getString("cover")) {
        rec.set("cover", "");
        app.save(rec);
      }
    } catch (_) {}
  }
});
