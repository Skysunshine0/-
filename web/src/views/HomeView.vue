<template>
  <div class="home-page">
    <!-- Full-Bleed A24 / MUBI Cinema Stage (Zero Box Wrapper) -->
    <section
      class="cinema-hero"
      @mouseenter="paused = true"
      @mouseleave="paused = false"
      @focusin="paused = true"
      @focusout="paused = false"
    >
      <!-- Layered Full-Bleed Cinema Backdrops -->
      <div class="hero-stage-media" aria-hidden="true">
        <div
          class="hero-bg-slide"
          :class="{ active: activeReel === 0 }"
          style="background-image: url('/hero/hero-accretion.jpg')"
        ></div>
        <div
          class="hero-bg-slide"
          :class="{ active: activeReel === 1 }"
          style="background-image: url('/hero/hero-rain-city.jpg')"
        ></div>
        <div class="hero-bg-slide hero-bg-archive" :class="{ active: activeReel === 2 }">
          <div class="archive-glow"></div>
        </div>
        <div class="hero-vignette"></div>
        <div class="hero-grain"></div>
      </div>

      <!-- Stage Foreground Content -->
      <div class="container hero-stage-inner">
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-kicker">
              <span class="kicker-index mono">{{ currentReel.num }}</span>
              <span class="kicker-sep"></span>
              <span class="kicker-text">{{ currentReel.kicker }}</span>
            </div>

            <h1 class="hero-headline">{{ currentReel.title }}</h1>

            <p class="hero-subline">{{ currentReel.subtitle }}</p>

            <p class="hero-desc">{{ currentReel.desc }}</p>

            <div class="hero-actions">
              <RouterLink :to="currentReel.primaryTo" class="hero-btn-solid">
                {{ currentReel.primaryLabel }}
              </RouterLink>
              <RouterLink :to="currentReel.secondaryTo" class="hero-btn-outline">
                {{ currentReel.secondaryLabel }}
              </RouterLink>
            </div>
          </div>

          <!-- Reel 03 Dynamic Floating Poster Composition (visible only on Reel 03) -->
          <div
            v-if="activeReel === 2 && featuredCoverWorks.length > 0"
            class="hero-poster-stage"
          >
            <RouterLink
              v-for="(w, idx) in featuredCoverWorks"
              :key="w.id"
              :to="`/reviews/${w.id}`"
              class="stage-poster-card"
              :class="`pos-${idx}`"
              :title="`${w.title}${w.creator ? ' · ' + w.creator : ''}`"
            >
              <img :src="fileUrl(w, w.cover, '400x600')" :alt="w.title" />
              <div class="stage-poster-cap">
                <strong>{{ w.title }}</strong>
                <span class="mono">{{ w.year || w.category }}</span>
              </div>
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- Bottom Cinema Reel Switcher Bar -->
      <div class="hero-reel-bar">
        <div class="container reel-bar-inner">
          <div class="reel-tabs" role="tablist" aria-label="首屏银幕专题切换">
            <button
              v-for="(reel, idx) in reels"
              :key="reel.id"
              type="button"
              role="tab"
              :aria-selected="activeReel === idx"
              class="reel-tab"
              :class="{ active: activeReel === idx }"
              @click="selectReel(idx)"
            >
              <span class="reel-progress" :class="{ running: activeReel === idx && !paused }"></span>
              <span class="reel-num mono">{{ reel.num }}</span>
              <span class="reel-name">{{ reel.tabLabel }}</span>
              <span class="reel-sub">{{ reel.tabSub }}</span>
            </button>
          </div>

          <div class="reel-meta mono">
            <span>校内放映 · 免登评鉴 · 邀请码投票</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Editorial Ledger Bar (Full-Width Hairline Strip, No Card Box) -->
    <div class="ledger-strip">
      <div class="container ledger-inner">
        <RouterLink to="/events" class="ledger-cell">
          <span class="ledger-label">社团活动</span>
          <strong class="ledger-num mono">{{ stats.events }}</strong>
          <span class="ledger-unit">场归档</span>
        </RouterLink>
        <RouterLink to="/events?type=voting" class="ledger-cell">
          <span class="ledger-label">作品比票</span>
          <strong class="ledger-num mono is-amber">{{ activeVotingCount }}</strong>
          <span class="ledger-unit">场进行中</span>
        </RouterLink>
        <RouterLink to="/reviews" class="ledger-cell">
          <span class="ledger-label">科幻书影档案</span>
          <strong class="ledger-num mono">{{ stats.works }}</strong>
          <span class="ledger-unit">部收录</span>
        </RouterLink>
        <RouterLink to="/about" class="ledger-cell">
          <span class="ledger-label">社团档案与加入</span>
          <strong class="ledger-num mono">04</strong>
          <span class="ledger-unit">个常设板块 →</span>
        </RouterLink>
      </div>
    </div>

    <!-- Main Editorial Content Below Hero -->
    <div class="container home-body">
      <div v-if="error" class="alert alert-error" style="margin-bottom: 28px">
        {{ error }}
        <button class="btn" style="margin-left: 12px; padding: 4px 12px" @click="loadData">重试</button>
      </div>

      <!-- 01: Club Activities & Voting -->
      <section class="home-section first-section">
        <div class="section-head">
          <div class="section-title-group">
            <span class="section-num">01</span>
            <div class="section-title-stack">
              <h2 class="section-title">社团活动与作品投票</h2>
              <p class="section-sub">线下观影夜、共读沙龙与群内邀请码作品比票</p>
            </div>
          </div>
          <div class="section-links">
            <RouterLink to="/events?type=voting" class="btn btn-ghost">只看投票活动</RouterLink>
            <RouterLink to="/events" class="btn btn-ghost">查看全部活动 →</RouterLink>
          </div>
        </div>

        <div v-if="loading" class="grid-2">
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
        </div>
        <EmptyState
          v-else-if="combinedEvents.length === 0"
          variant="radar"
          title="近期活动排期中"
          description="新一期科幻观影夜、共读沙龙与作品投票排定后会在这里公布。"
        >
          <RouterLink to="/about" class="btn">了解科幻协会 →</RouterLink>
        </EmptyState>
        <div v-else class="events-layout">
          <EventCard :event="combinedEvents[0]" :featured="true" />
          <div v-if="combinedEvents.length > 1" class="grid-2 secondary-events">
            <EventCard v-for="ev in combinedEvents.slice(1, 5)" :key="ev.id" :event="ev" />
          </div>
        </div>
      </section>

      <!-- 02: Frameless 2:3 Cinema & Book Poster Wall -->
      <section class="home-section">
        <div class="section-head">
          <div class="section-title-group">
            <span class="section-num">02</span>
            <div class="section-title-stack">
              <h2 class="section-title">作品评鉴</h2>
              <p class="section-sub">经典科幻电影、小说、动画与游戏档案，免登打星与楼层讨论</p>
            </div>
          </div>
          <RouterLink to="/reviews" class="btn btn-ghost">进入评鉴广场（{{ stats.works || works.length }} 部） →</RouterLink>
        </div>

        <div v-if="loading" class="grid-4">
          <div class="skeleton-card" style="height: 360px"></div>
          <div class="skeleton-card" style="height: 360px"></div>
          <div class="skeleton-card" style="height: 360px"></div>
          <div class="skeleton-card" style="height: 360px"></div>
        </div>

        <EmptyState
          v-else-if="works.length === 0"
          variant="radar"
          title="作品评鉴区筹备中"
          description="管理员录入科幻书目、影视或原创作品后，访客免登即可打星（满星 5 颗星）并参与楼层讨论。"
        >
          <RouterLink to="/reviews" class="btn">前往作品评鉴 →</RouterLink>
        </EmptyState>

        <div v-else class="grid-4">
          <WorkReviewCard
            v-for="w in works"
            :key="w.id"
            :work="w"
            :summary="workSummaryMap[w.id]"
          />
        </div>
      </section>

      <!-- 03: Zine Shelf -->
      <section class="home-section">
        <div class="section-head">
          <div class="section-title-group">
            <span class="section-num">03</span>
            <div class="section-title-stack">
              <h2 class="section-title">
                协会社刊
                <span v-if="!siteSettings.zine_public && isStaff" class="badge badge-amber" style="vertical-align: middle; margin-left: 8px">
                  仅管理层预览
                </span>
              </h2>
              <p class="section-sub">社员原创短篇小说、微科幻、书影评论与专题访谈</p>
            </div>
          </div>
          <RouterLink to="/zine" class="btn btn-ghost">进入社刊书架 →</RouterLink>
        </div>

        <div v-if="loading" class="grid-3">
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
        </div>

        <div v-else-if="!canSeeZine" class="zine-editorial-band">
          <div class="zine-band-copy">
            <span class="badge badge-amber" style="margin-bottom: 12px">内部审校中</span>
            <h3>社刊栏目暂未开放</h3>
            <p>
              协会社刊正在内部筹备与审校中，目前仅限管理层预览；正式开放后将面向全体读者免登开放阅览。
            </p>
          </div>
          <RouterLink to="/zine" class="btn">查看说明 →</RouterLink>
        </div>

        <div v-else-if="zines.length === 0" class="zine-editorial-band">
          <div class="zine-band-copy">
            <span class="badge badge-amber" style="margin-bottom: 12px">创刊号筹备中</span>
            <h3>高校科幻协会电子社刊</h3>
            <p>
              收录社员原创短篇小说、微科幻、书评影评与专题访谈，支持整期 PDF 阅读与在线分篇浏览。
            </p>
          </div>
          <RouterLink to="/zine" class="btn">查看社刊栏目 →</RouterLink>
        </div>

        <div v-else class="grid-3">
          <ZineCard v-for="issue in zines" :key="issue.id" :issue="issue" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import {
  canAccessZine,
  currentUser,
  fileUrl,
  getOrCreateVoterToken,
  getTimePhase,
  isStaffUser,
  loadSiteSettings,
  pb,
  siteSettings,
} from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import EventCard from "../components/EventCard.vue";
import WorkReviewCard from "../components/WorkReviewCard.vue";
import ZineCard from "../components/ZineCard.vue";

const loading = ref(true);
const error = ref("");
const events = ref([]);
const polls = ref([]);
const works = ref([]);
const workSummaryMap = ref({});
const zines = ref([]);
const stats = ref({ events: 0, polls: 0, ongoing_polls: 0, members: 0, works: 0, zines: 0 });
const isStaff = computed(() => isStaffUser(currentUser.value));
const canSeeZine = computed(() => canAccessZine(currentUser.value));

const activeReel = ref(0);
const paused = ref(false);
let reelTimer = 0;

const featuredCoverWorks = computed(() =>
  works.value.filter((w) => Boolean(w.cover)).slice(0, 4)
);

const reels = computed(() => [
  {
    id: "cosmos",
    num: "01",
    tabLabel: "深空放映",
    tabSub: "社团主站 · 活动与比票",
    kicker: "高校学生科幻社团 · 线下放映与共读",
    title: "高校科幻协会",
    subtitle: "读小说、看电影、写短篇、聊设定。",
    desc: "每周在校园银幕重温影史经典，每月共读一部科幻小说，用社刊记录社员的原创想象。前台全免登开放，投票凭群内邀请码即可参与。",
    primaryLabel: "浏览近期活动 →",
    primaryTo: "/events",
    secondaryLabel: "作品评鉴广场",
    secondaryTo: "/reviews",
  },
  {
    id: "rain",
    num: "02",
    tabLabel: "雨夜放映厅",
    tabSub: "经典科幻影史与映后漫谈",
    kicker: "主题放映夜 · 映后自由对谈",
    title: "雨夜银幕与未来城市",
    subtitle: "从《银翼杀手》到《攻壳机动队》，大银幕重看经典。",
    desc: "定期在校内举办科幻电影放映与映后圆桌，一起聊科学设定、技术伦理与银幕美学。无需提前读原著，带上热饮就能加入。",
    primaryLabel: "查看活动排期 →",
    primaryTo: "/events",
    secondaryLabel: "科幻电影档案",
    secondaryTo: "/reviews?category=电影",
  },
  {
    id: "archive",
    num: "03",
    tabLabel: "馆藏书影",
    tabSub: `收录 ${stats.value.works || 44} 部科幻作品`,
    kicker: "免登评鉴档案 · 社团共荐片单",
    title: `馆藏 ${stats.value.works || 44} 部科幻档案`,
    subtitle: "免登打星、自由留评，给同好留下一份校园书影清单。",
    desc: "涵盖硬科幻长篇、影史经典、赛博动画与太空探索游戏。点开右侧任意一部作品即可打分，或在讨论楼层留下你的推荐与槽点。",
    primaryLabel: "进入评鉴广场 →",
    primaryTo: "/reviews",
    secondaryLabel: "关于协会与日常",
    secondaryTo: "/about",
  },
]);

const currentReel = computed(() => reels.value[activeReel.value] || reels.value[0]);

function selectReel(idx) {
  activeReel.value = idx;
  restartReelTimer();
}

function restartReelTimer() {
  if (reelTimer) clearInterval(reelTimer);
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  reelTimer = window.setInterval(() => {
    if (!paused.value && !document.hidden) {
      activeReel.value = (activeReel.value + 1) % 3;
    }
  }, 7000);
}

const activeVotingCount = computed(() => {
  if (typeof stats.value.ongoing_polls === "number") return stats.value.ongoing_polls;
  return polls.value.filter((p) => getTimePhase(p.start_at, p.end_at) === "ongoing").length;
});

const combinedEvents = computed(() => {
  const linkedIds = new Set(events.value.map((e) => e.linked_poll).filter(Boolean));
  const standalonePolls = polls.value
    .filter((p) => !linkedIds.has(p.id))
    .map((p) => ({
      ...p,
      event_type: "voting",
      isStandalonePoll: true,
      summary: p.description,
    }));
  return [...events.value, ...standalonePolls].sort((a, b) =>
    String(b.start_at || "").localeCompare(String(a.start_at || ""))
  );
});

async function loadData() {
  loading.value = true;
  error.value = "";
  try {
    await loadSiteSettings();
    const zinePromise = canAccessZine(currentUser.value)
      ? pb.collection("zine_issues").getList(1, 3, { sort: "-sort,-published_at,-created" }).catch(() => ({ items: [] }))
      : Promise.resolve({ items: [] });

    const [evRes, pollRes, workRes, workSumRes, zineRes, statRes] = await Promise.all([
      pb.collection("events").getList(1, 6, { expand: "linked_poll", sort: "-start_at" }),
      pb.collection("polls").getList(1, 6, { sort: "-start_at" }),
      pb.collection("works").getList(1, 8, { sort: "-pinned,-sort,-created" }).catch(() => ({ items: [] })),
      pb.send("/api/works/summary", {
        method: "GET",
        headers: { "X-Voter-Token": getOrCreateVoterToken() },
      }).catch(() => ({ items: {} })),
      zinePromise,
      pb.send("/api/sf/stats", { method: "GET" }).catch(() => ({ events: 0, polls: 0, ongoing_polls: 0, members: 0, works: 0, zines: 0 })),
    ]);
    events.value = evRes.items;
    polls.value = pollRes.items;
    works.value = workRes.items.filter((w) => w.published);
    workSummaryMap.value = workSumRes?.items || {};
    zines.value = zineRes.items;
    stats.value = statRes;
  } catch (_) {
    error.value = "暂时无法连接到后端服务，请确认 PocketBase 已启动。";
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadData();
  restartReelTimer();
});

onUnmounted(() => {
  if (reelTimer) clearInterval(reelTimer);
});
</script>

<style scoped>
.home-page {
  margin-top: -32px;
}

/* ============================================================================
   Full-Bleed A24 / MUBI Cinema Hero Stage
   ============================================================================ */
.cinema-hero {
  position: relative;
  width: 100%;
  min-height: clamp(540px, 80vh, 740px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: #050507;
  color: #f4f2ec;
  overflow: hidden;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}

.hero-stage-media {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.hero-bg-slide {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: 62% center;
  opacity: 0;
  transform: scale(1.045);
  transition: opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1), transform 7.5s linear;
}

.hero-bg-slide.active {
  opacity: 1;
  transform: scale(1);
}

.hero-bg-archive {
  background: radial-gradient(ellipse 75% 75% at 72% 45%, #191612 0%, #09090d 55%, #050507 100%);
}

.archive-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 74% 48%, rgba(235, 168, 52, 0.14), transparent 54%);
}

/* Art-directed cinema vignette: keeps left typography razor sharp, right frame vivid */
.hero-vignette {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      95deg,
      rgba(5, 5, 7, 0.92) 0%,
      rgba(5, 5, 7, 0.76) 36%,
      rgba(5, 5, 7, 0.22) 68%,
      rgba(5, 5, 7, 0.28) 100%
    ),
    linear-gradient(
      180deg,
      rgba(5, 5, 7, 0.34) 0%,
      rgba(5, 5, 7, 0.04) 24%,
      rgba(5, 5, 7, 0.25) 72%,
      rgba(5, 5, 7, 0.96) 100%
    );
}

.hero-grain {
  position: absolute;
  inset: 0;
  opacity: 0.055;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='h'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23h)'/%3E%3C/svg%3E");
  background-size: 160px 160px;
}

.hero-stage-inner {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  align-items: center;
  padding-top: clamp(46px, 7vh, 84px);
  padding-bottom: clamp(36px, 5vh, 62px);
}

.hero-grid {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 36px;
  align-items: center;
}

.hero-copy {
  max-width: 600px;
}

.hero-kicker {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: rgba(244, 242, 236, 0.72);
}

.kicker-index {
  color: #eba834;
  font-weight: 700;
}

.kicker-sep {
  width: 24px;
  height: 1px;
  background: rgba(235, 168, 52, 0.65);
}

.hero-headline {
  margin: 0 0 16px;
  font-family: var(--font-display);
  font-size: clamp(34px, 4.9vw, 60px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: #ffffff;
  text-shadow: 0 4px 28px rgba(0, 0, 0, 0.55);
}

.hero-subline {
  margin: 0 0 16px;
  font-size: clamp(16.5px, 1.9vw, 20px);
  font-weight: 600;
  color: #eba834;
  line-height: 1.45;
}

.hero-desc {
  margin: 0 0 30px;
  font-size: 15px;
  line-height: 1.8;
  color: rgba(235, 232, 224, 0.8);
  max-width: 520px;
}

.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.hero-btn-solid {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 26px;
  border-radius: 2px;
  background: #f4f2ec;
  border: 1px solid #f4f2ec;
  color: #050507;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
  transition: all var(--transition);
}

.hero-btn-solid:hover {
  background: #eba834;
  border-color: #eba834;
  color: #050507;
}

.hero-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  border-radius: 2px;
  background: rgba(5, 5, 7, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.34);
  color: #f4f2ec;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
  transition: all var(--transition);
}

.hero-btn-outline:hover {
  border-color: #ffffff;
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

/* Reel 03 Floating Spotlight Poster Gallery */
.hero-poster-stage {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  align-items: end;
}

.stage-poster-card {
  display: flex;
  flex-direction: column;
  color: #f4f2ec;
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-poster-card.pos-0 { transform: translateY(10px); }
.stage-poster-card.pos-1 { transform: translateY(-12px); }
.stage-poster-card.pos-2 { transform: translateY(4px); }
.stage-poster-card.pos-3 { transform: translateY(-16px); }

.stage-poster-card:hover {
  transform: translateY(-22px);
  color: #eba834;
}

.stage-poster-card img {
  width: 100%;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.72);
  transition: border-color var(--transition);
}

.stage-poster-card:hover img {
  border-color: #eba834;
}

.stage-poster-cap {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stage-poster-cap strong {
  font-size: 12.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stage-poster-cap span {
  font-size: 11px;
  color: rgba(244, 242, 236, 0.56);
}

/* Bottom Reel Switcher Bar */
.hero-reel-bar {
  position: relative;
  z-index: 3;
  border-top: 1px solid rgba(255, 255, 255, 0.13);
  background: rgba(5, 5, 7, 0.68);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.reel-bar-inner {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 20px;
}

.reel-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  flex: 1;
  max-width: 780px;
}

.reel-tab {
  position: relative;
  padding: 15px 18px 16px 0;
  margin-right: 20px;
  background: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: auto auto;
  column-gap: 10px;
  row-gap: 2px;
  color: rgba(244, 242, 236, 0.52);
  transition: color var(--transition);
}

.reel-tab:hover {
  color: rgba(244, 242, 236, 0.88);
}

.reel-tab.active {
  color: #ffffff;
}

.reel-progress {
  position: absolute;
  top: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: transparent;
  overflow: hidden;
}

.reel-tab.active .reel-progress {
  background: rgba(235, 168, 52, 0.28);
}

.reel-progress.running::after {
  content: "";
  display: block;
  width: 100%;
  height: 100%;
  background: #eba834;
  transform-origin: left center;
  animation: reelFill 7s linear forwards;
}

.reel-tab.active .reel-progress:not(.running)::after {
  content: "";
  display: block;
  width: 100%;
  height: 100%;
  background: #eba834;
}

@keyframes reelFill {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

.reel-num {
  grid-row: 1 / 3;
  font-size: 13px;
  font-weight: 700;
  color: rgba(235, 168, 52, 0.55);
  padding-top: 2px;
}

.reel-tab.active .reel-num {
  color: #eba834;
}

.reel-name {
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.reel-sub {
  font-size: 11.5px;
  color: rgba(244, 242, 236, 0.45);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.reel-tab.active .reel-sub {
  color: rgba(244, 242, 236, 0.72);
}

.reel-meta {
  display: flex;
  align-items: center;
  font-size: 11.5px;
  color: rgba(244, 242, 236, 0.48);
  letter-spacing: 0.04em;
  white-space: nowrap;
}

/* ============================================================================
   Full-Width Editorial Ledger Strip
   ============================================================================ */
.ledger-strip {
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface-sub);
}

.ledger-inner {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ledger-cell {
  padding: 18px 20px 18px 0;
  margin-right: 20px;
  border-right: 1px solid var(--border-subtle);
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--text-primary);
  transition: color var(--transition);
}

.ledger-cell:last-child {
  border-right: none;
  margin-right: 0;
  padding-right: 0;
}

.ledger-cell:hover {
  color: var(--accent-amber);
}

.ledger-label {
  font-size: 12.5px;
  color: var(--text-muted);
  margin-right: auto;
}

.ledger-num {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-strong);
  line-height: 1;
}

.ledger-num.is-amber {
  color: var(--accent-amber);
}

.ledger-unit {
  font-size: 12px;
  color: var(--text-secondary);
}

/* ============================================================================
   Content Sections Below Hero
   ============================================================================ */
.home-body {
  padding-top: 52px;
}

.home-section {
  margin-top: 68px;
}

.home-section.first-section {
  margin-top: 0;
}

.section-links {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.events-layout {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* Stark Architectural Zine Band (No Card Box) */
.zine-editorial-band {
  padding: 32px 0 32px 24px;
  border-left: 3px solid var(--accent-amber);
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}

.zine-band-copy {
  max-width: 640px;
}

.zine-band-copy h3 {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  color: var(--text-strong);
}

.zine-band-copy p {
  margin: 0;
  font-size: 14.5px;
  color: var(--text-secondary);
  line-height: 1.75;
}

/* Responsive */
@media (max-width: 960px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }
  .hero-poster-stage {
    max-width: 520px;
    margin-top: 12px;
  }
  .stage-poster-card.pos-0,
  .stage-poster-card.pos-1,
  .stage-poster-card.pos-2,
  .stage-poster-card.pos-3 {
    transform: none;
  }
  .reel-meta {
    display: none;
  }
  .ledger-inner {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ledger-cell {
    margin-right: 0;
    padding: 14px 16px 14px 0;
    border-bottom: 1px solid var(--border-subtle);
  }
  .ledger-cell:nth-child(2n) {
    border-right: none;
    padding-left: 16px;
    padding-right: 0;
  }
  .ledger-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
}

@media (max-width: 640px) {
  .home-page {
    margin-top: -20px;
  }
  .cinema-hero {
    min-height: 520px;
  }
  .hero-bg-slide {
    background-position: 68% center;
  }
  .hero-vignette {
    background:
      linear-gradient(
        180deg,
        rgba(5, 5, 7, 0.45) 0%,
        rgba(5, 5, 7, 0.62) 55%,
        rgba(5, 5, 7, 0.96) 100%
      );
  }
  .reel-tabs {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .reel-tab {
    margin-right: 8px;
    padding: 12px 6px 13px 0;
    grid-template-columns: 1fr;
  }
  .reel-num {
    grid-row: auto;
    font-size: 11px;
  }
  .reel-sub {
    display: none;
  }
  .ledger-inner {
    grid-template-columns: 1fr;
  }
  .ledger-cell,
  .ledger-cell:nth-child(2n) {
    border-right: none;
    border-bottom: 1px solid var(--border-subtle);
    padding: 12px 0;
  }
  .ledger-cell:last-child {
    border-bottom: none;
  }
  .home-body {
    padding-top: 36px;
  }
  .home-section {
    margin-top: 48px;
  }
}
</style>
