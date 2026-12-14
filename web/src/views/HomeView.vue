<template>
  <div class="container">
    <!-- Hero Observatory -->
    <section class="panel hud-frame hero">
      <div class="hero-grid-bg" aria-hidden="true"></div>

      <div class="hero-main">
        <div class="hero-content">
          <div class="hero-status mono">
            <span class="pulse-dot status-online"></span>
            ORBITAL STATION ONLINE // 30.48°N 114.31°E
          </div>

          <h1 class="hero-title">
            仰望星海，推演未来<br />
            <span class="hero-gradient">湖北工业大学科幻协会</span>
          </h1>

          <p class="hero-desc">
            这里是湖工大科幻爱好者的深空共读观测站。查阅最新观影夜与读书沙龙预告，并为你心目中的经典与新锐科幻作品投出关键一票。
          </p>

          <div class="hero-actions">
            <RouterLink to="/events" class="btn btn-primary">浏览社团活动 →</RouterLink>
            <RouterLink to="/reviews" class="btn">作品评鉴广场</RouterLink>
            <RouterLink to="/about" class="btn btn-ghost">关于科幻协会</RouterLink>
          </div>
        </div>

        <!-- SVG Orbital Astrolabe -->
        <div class="hero-astrolabe" aria-hidden="true">
          <svg viewBox="0 0 360 360" fill="none" class="astrolabe-svg">
            <defs>
              <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" class="astro-stop-core" stop-opacity="0.45" />
                <stop offset="65%" class="astro-stop-core" stop-opacity="0.06" />
                <stop offset="100%" class="astro-stop-core" stop-opacity="0" />
              </radialGradient>
            </defs>

            <!-- Glow core -->
            <circle cx="180" cy="180" r="110" fill="url(#coreGlow)" class="astro-glow-circle" />

            <!-- Crosshairs -->
            <line x1="20" y1="180" x2="340" y2="180" stroke="var(--border-subtle)" stroke-width="1" />
            <line x1="180" y1="20" x2="180" y2="340" stroke="var(--border-subtle)" stroke-width="1" />

            <!-- Outer tick ring -->
            <circle
              cx="180"
              cy="180"
              r="146"
              stroke="var(--border-accent-soft)"
              stroke-width="1"
              stroke-dasharray="2 8"
            />
            <circle cx="180" cy="180" r="118" stroke="var(--border-mid)" stroke-width="1" />

            <!-- Rotating Ring 1 -->
            <g class="astro-ring-cw">
              <ellipse
                cx="180"
                cy="180"
                rx="132"
                ry="56"
                transform="rotate(-28 180 180)"
                stroke="var(--accent-cyan)"
                stroke-opacity="0.55"
                stroke-width="1.4"
              />
              <circle cx="295" cy="119" r="4" fill="var(--accent-cyan)" />
            </g>

            <!-- Rotating Ring 2 -->
            <g class="astro-ring-ccw">
              <ellipse
                cx="180"
                cy="180"
                rx="116"
                ry="44"
                transform="rotate(34 180 180)"
                stroke="var(--accent-amber)"
                stroke-opacity="0.62"
                stroke-width="1.4"
                stroke-dasharray="5 4"
              />
              <circle cx="84" cy="115" r="3.5" fill="var(--accent-amber)" />
            </g>

            <!-- Inner Core Planet -->
            <circle cx="180" cy="180" r="32" fill="var(--bg-panel-solid)" stroke="var(--accent-cyan)" stroke-width="1.8" />
            <circle cx="180" cy="180" r="14" fill="var(--accent-cyan)" fill-opacity="0.2" stroke="var(--accent-cyan)" stroke-width="1.2" />
            <circle cx="180" cy="180" r="4.5" fill="var(--accent-cyan)" />

            <!-- Telemetry labels -->
            <text x="26" y="34" fill="var(--accent-cyan)" fill-opacity="0.72" font-family="monospace" font-size="10" letter-spacing="1.5">
              HBUT-SF // 01
            </text>
            <text x="246" y="336" fill="var(--accent-amber)" fill-opacity="0.78" font-family="monospace" font-size="10" letter-spacing="1.5">
              NANHU SECTOR
            </text>
          </svg>
        </div>
      </div>

      <!-- Telemetry Ribbon -->
      <div class="telemetry-ribbon">
        <div class="tele-item">
          <span class="tele-label mono">PUBLISHED EVENTS</span>
          <span class="tele-val mono">{{ stats.events }}</span>
          <span class="tele-sub">已发布社团活动</span>
        </div>
        <div class="tele-item">
          <span class="tele-label mono">ACTIVE VOTING</span>
          <span class="tele-val mono text-cyan">{{ activeVotingCount }}</span>
          <span class="tele-sub">进行中的投票活动</span>
        </div>
        <RouterLink to="/reviews" class="tele-item tele-link">
          <span class="tele-label mono">ARCHIVE WORKS</span>
          <span class="tele-val mono">{{ stats.works }}</span>
          <span class="tele-sub">收录科幻作品</span>
        </RouterLink>
        <div class="tele-item">
          <span class="tele-label mono">BEIJING TIME (UTC+8)</span>
          <span class="tele-val mono text-amber">{{ beijingClock }}</span>
          <span class="tele-sub">观测站同步星历</span>
        </div>
      </div>
    </section>

    <div v-if="error" class="alert alert-error" style="margin-top: 24px">
      {{ error }}
      <button class="btn" style="margin-left: 12px; padding: 4px 12px" @click="loadData">重试</button>
    </div>

    <!-- Unified Club Activities & Voting -->
    <section class="home-section">
      <div class="section-head">
        <div>
          <div class="eyebrow">MISSION & VOTING DECK</div>
          <h2 class="section-title">社团活动与作品投票</h2>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <RouterLink to="/events?type=voting" class="btn btn-ghost">只看投票活动</RouterLink>
          <RouterLink to="/events" class="btn btn-ghost">查看全部活动 →</RouterLink>
        </div>
      </div>

      <div v-if="loading" class="grid-3">
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
      </div>
      <EmptyState
        v-else-if="combinedEvents.length === 0"
        variant="radar"
        code="TELEMETRY // STANDBY"
        title="近期活动筹备中"
        description="新一期科幻观影夜、共读沙龙与多作品比票活动即将排期上线，敬请期待。"
      >
        <RouterLink to="/about" class="btn">了解科幻协会 →</RouterLink>
      </EmptyState>
      <div v-else class="grid-3">
        <EventCard v-for="ev in combinedEvents.slice(0, 6)" :key="ev.id" :event="ev" />
      </div>
    </section>

    <!-- Work Reviews Plaza -->
    <section class="home-section">
      <div class="section-head">
        <div>
          <div class="eyebrow">REVIEW ARCHIVE</div>
          <h2 class="section-title">作品评鉴</h2>
        </div>
        <RouterLink to="/reviews" class="btn btn-ghost">进入评鉴广场 →</RouterLink>
      </div>

      <div v-if="loading" class="grid-3">
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
      </div>

      <EmptyState
        v-else-if="works.length === 0"
        variant="radar"
        code="REVIEW // STANDBY"
        title="作品评鉴区筹备中"
        description="管理员录入科幻书目、影视或原创作品后，访客免登即可打星（满星 5 颗星）并参与楼层讨论。"
      >
        <RouterLink to="/reviews" class="btn">前往作品评鉴 →</RouterLink>
      </EmptyState>

      <div v-else class="grid-3">
        <WorkReviewCard
          v-for="w in works"
          :key="w.id"
          :work="w"
          :summary="workSummaryMap[w.id]"
        />
      </div>
    </section>

    <!-- Zine Shelf -->
    <section class="home-section">
      <div class="section-head">
        <div>
          <div class="eyebrow">ZINE SHELF</div>
          <h2 class="section-title">
            协会社刊
            <span v-if="!siteSettings.zine_public && isStaff" class="badge badge-amber" style="vertical-align: middle; margin-left: 8px">
              仅管理层预览
            </span>
          </h2>
        </div>
        <RouterLink to="/zine" class="btn btn-ghost">进入社刊书架 →</RouterLink>
      </div>

      <div v-if="loading" class="grid-3">
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
      </div>

      <div v-else-if="!canSeeZine" class="panel hud-frame zine-banner">
        <div class="zine-banner-info">
          <div class="badge badge-amber mono" style="margin-bottom: 10px">ZINE // LOCKED</div>
          <h3>社刊栏目暂未开放</h3>
          <p>
            协会社刊正在内部筹备与审校中，目前仅限管理层预览；正式开放后将面向全体读者免登开放阅览。
          </p>
        </div>
        <RouterLink to="/zine" class="btn">查看说明 →</RouterLink>
      </div>

      <div v-else-if="zines.length === 0" class="panel hud-frame zine-banner">
        <div class="zine-banner-info">
          <div class="badge badge-amber mono" style="margin-bottom: 10px">ZINE // VOL.01 PREPARING</div>
          <h3>湖工大科幻协会电子社刊正在筹备中</h3>
          <p>
            收录社员原创短篇小说、微科幻、书评影评与专题访谈，支持整期 PDF 阅读与在线分篇沉浸浏览。
          </p>
        </div>
        <RouterLink to="/zine" class="btn">查看社刊栏目 →</RouterLink>
      </div>

      <div v-else class="grid-3">
        <ZineCard v-for="issue in zines" :key="issue.id" :issue="issue" />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import {
  canAccessZine,
  currentUser,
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

const beijingClock = ref("");
let clockTimer = 0;

function updateClock() {
  beijingClock.value = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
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
      pb.collection("works").getList(1, 3, { sort: "-pinned,-sort,-created" }).catch(() => ({ items: [] })),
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
  updateClock();
  clockTimer = window.setInterval(updateClock, 1000);
  loadData();
});

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer);
});
</script>

<style scoped>
.hero {
  overflow: hidden;
  border-color: var(--border-accent-soft);
  background:
    radial-gradient(circle at 86% 24%, rgba(245, 165, 36, 0.11), transparent 44%),
    radial-gradient(circle at 12% 82%, rgba(77, 232, 255, 0.12), transparent 50%),
    rgba(9, 14, 28, 0.84);
}

:root[data-theme="light"] .hero {
  border-color: var(--border-subtle);
  background:
    radial-gradient(circle at 88% 18%, rgba(180, 93, 11, 0.065), transparent 46%),
    radial-gradient(circle at 10% 84%, rgba(15, 107, 120, 0.055), transparent 50%),
    var(--bg-panel-solid);
}

.hero-grid-bg {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(77, 232, 255, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(77, 232, 255, 0.035) 1px, transparent 1px);
  background-size: 36px 36px;
  pointer-events: none;
}

:root[data-theme="light"] .hero-grid-bg {
  opacity: 0.32;
  background-image:
    linear-gradient(rgba(74, 61, 45, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(74, 61, 45, 0.055) 1px, transparent 1px);
  background-size: 42px 42px;
}

.hero-main {
  position: relative;
  z-index: 1;
  padding: clamp(26px, 5vw, 48px);
  display: grid;
  grid-template-columns: 1.35fr 0.9fr;
  gap: 28px;
  align-items: center;
}

.hero-status {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 11.5px;
  letter-spacing: 0.14em;
  color: var(--accent-cyan);
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--accent-cyan-dim);
  border: 1px solid var(--border-accent-soft);
}

.status-online {
  color: var(--accent-green);
}

.hero-title {
  margin: 18px 0 16px;
  font-size: clamp(28px, 4.4vw, 46px);
  line-height: 1.2;
  letter-spacing: 0.01em;
}

.hero-gradient {
  background: linear-gradient(92deg, #4de8ff 0%, #c7e6ff 56%, #f5a524 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

:root[data-theme="light"] .hero-gradient {
  background: linear-gradient(92deg, #0d5e6a 0%, #24485c 54%, #a85408 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-desc {
  margin: 0 0 26px;
  color: var(--text-secondary);
  font-size: 15.5px;
  max-width: 560px;
}

.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.hero-astrolabe {
  display: flex;
  justify-content: center;
  align-items: center;
}

.astrolabe-svg {
  width: 100%;
  max-width: 310px;
  height: auto;
  filter: drop-shadow(0 0 24px rgba(77, 232, 255, 0.14));
}

:root[data-theme="light"] .astrolabe-svg {
  filter: none;
}

.astro-stop-core {
  stop-color: var(--accent-cyan);
}

:root[data-theme="light"] .astro-glow-circle {
  opacity: 0.25;
}

.astro-ring-cw {
  transform-origin: 180px 180px;
  animation: orbitRotate 44s linear infinite;
}

.astro-ring-ccw {
  transform-origin: 180px 180px;
  animation: orbitRotateRev 34s linear infinite;
}

@keyframes orbitRotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes orbitRotateRev {
  from { transform: rotate(360deg); }
  to { transform: rotate(0deg); }
}

/* Telemetry Ribbon */
.telemetry-ribbon {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-surface-inset);
}

.tele-item {
  padding: 16px 22px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-right: 1px solid var(--border-subtle);
}

.tele-item:last-child {
  border-right: none;
}

.tele-link {
  color: inherit;
  transition: background-color var(--transition);
}

.tele-link:hover {
  background: var(--bg-ghost-hover);
  color: inherit;
}

.tele-label {
  font-size: 10.5px;
  letter-spacing: 0.12em;
  color: var(--text-muted);
}

.tele-val {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-primary);
}

.text-cyan {
  color: var(--accent-cyan);
  text-shadow: 0 0 16px rgba(77, 232, 255, 0.32);
}

:root[data-theme="light"] .text-cyan {
  text-shadow: none;
}

.text-amber {
  color: var(--accent-amber);
}

.tele-sub {
  font-size: 12px;
  color: var(--text-secondary);
}

.home-section {
  margin-top: 48px;
}

.zine-banner {
  padding: 24px 26px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.zine-banner-info {
  max-width: 640px;
}

.zine-banner-info h3 {
  margin: 0 0 6px;
  font-size: 18px;
}

.zine-banner-info p {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
}

@media (max-width: 860px) {
  .hero-main {
    grid-template-columns: 1fr;
  }
  .hero-astrolabe {
    display: none;
  }
  .telemetry-ribbon {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tele-item:nth-child(2n) {
    border-right: none;
  }
  .tele-item:nth-child(-n+2) {
    border-bottom: 1px solid var(--border-subtle);
  }
}

@media (max-width: 480px) {
  .tele-item {
    padding: 14px 16px;
  }
  .tele-val {
    font-size: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .astro-ring-cw,
  .astro-ring-ccw {
    animation: none;
  }
}
</style>
