<template>
  <div class="container">
    <PageBackBar fallback="/" />

    <div class="section-head">
      <div>
        <div class="eyebrow">ZINE ARCHIVE</div>
        <h1 class="section-title">协会社刊</h1>
      </div>

      <span v-if="canAccess" class="badge badge-cyan mono">共 {{ issues.length }} 期</span>
      <span v-else class="badge badge-amber">暂未对外开放</span>
    </div>

    <!-- Staff preview notice when locked -->
    <div v-if="isLockedAdminPreview" class="alert alert-warn preview-banner">
      <span>当前社刊栏目处于「锁定」状态，仅管理层可预览阅览。</span>
      <RouterLink to="/admin" class="btn btn-primary btn-xs">去后台开放社刊 →</RouterLink>
    </div>

    <div v-if="error" class="alert alert-error">
      {{ error }}
      <button class="btn" style="margin-left: 10px; padding: 4px 10px" @click="loadIssues">重试</button>
    </div>

    <div v-if="loading" class="grid-3">
      <div class="skeleton-card" style="height: 360px"></div>
      <div class="skeleton-card" style="height: 360px"></div>
      <div class="skeleton-card" style="height: 360px"></div>
    </div>

    <EmptyState
      v-else-if="!canAccess"
      variant="lock"
      code="ZINE ARCHIVE // LOCKED"
      title="社刊栏目暂未开放"
      description="协会社刊正在内部筹备与审校中，正式开放后将面向全体读者免登开放阅览。"
    >
      <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
      <RouterLink to="/events" class="btn">浏览社团活动</RouterLink>
    </EmptyState>

    <EmptyState
      v-else-if="issues.length === 0"
      variant="zine"
      code="ZINE ARCHIVE // VOL.01 PREPARING"
      title="协会社刊筹备中"
      description="收录社员原创短篇、微科幻、书评影评与专题对谈。首期电子社刊正在编辑排版中，管理员可在后台随时发布新刊期与篇目。"
    >
      <RouterLink to="/polls" class="btn btn-primary">参与作品投票 →</RouterLink>
      <RouterLink to="/about" class="btn">了解科幻协会</RouterLink>
    </EmptyState>

    <div v-else class="zine-content">
      <!-- Featured Latest Issue -->
      <section class="panel hud-frame featured-issue">
        <div class="featured-cover" :class="{ 'cover-empty': !latestCover }">
          <img v-if="latestCover" :src="latestCover" :alt="latestIssue.title" />
          <div v-else class="featured-fallback" aria-hidden="true">
            <span class="mono ff-top">HBUT SCI-FI ZINE</span>
            <div class="ff-center">
              <div class="mono ff-no">{{ latestIssue.issue_no }}</div>
              <div class="ff-title">{{ latestIssue.title }}</div>
            </div>
          </div>
          <span class="badge badge-amber mono issue-pill">{{ latestIssue.issue_no }}</span>
        </div>

        <div class="featured-body">
          <div class="featured-tags">
            <span class="badge badge-cyan">最新一期</span>
            <span v-if="latestIssue.published_at" class="mono pub-date">
              刊出：{{ formatDate(latestIssue.published_at) }}
            </span>
          </div>

          <h2 class="featured-title">{{ latestIssue.title }}</h2>
          <p v-if="latestIssue.subtitle" class="featured-subtitle">{{ latestIssue.subtitle }}</p>
          <p class="featured-summary">
            {{ latestIssue.summary || "本期收录湖工大科幻协会成员的原创思考、小说与影评佳作。" }}
          </p>

          <div v-if="latestIssue.editors" class="featured-editors mono">
            编辑部：{{ latestIssue.editors }}
          </div>

          <div class="featured-actions">
            <RouterLink :to="`/zine/${latestIssue.id}`" class="btn btn-primary">
              进入本期目录 →
            </RouterLink>
            <a
              v-if="latestPdf"
              :href="latestPdf"
              target="_blank"
              rel="noopener noreferrer"
              class="btn"
            >
              下载 / 预览 PDF
            </a>
            <a
              v-if="latestIssue.external_url"
              :href="latestIssue.external_url"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-ghost"
            >
              外链阅读 ↗
            </a>
          </div>
        </div>
      </section>

      <!-- Back Issues Shelf -->
      <section v-if="backIssues.length > 0" class="back-shelf">
        <div class="section-head">
          <div>
            <div class="eyebrow">BACK ISSUES</div>
            <h2 class="section-title">往期书架</h2>
          </div>
        </div>

        <div class="grid-3">
          <ZineCard v-for="item in backIssues" :key="item.id" :issue="item" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import {
  canAccessZine,
  currentUser,
  fileUrl,
  isStaffUser,
  loadSiteSettings,
  parsePbDate,
  pb,
  refreshAuth,
  siteSettings,
} from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import PageBackBar from "../components/PageBackBar.vue";
import ZineCard from "../components/ZineCard.vue";

const loading = ref(true);
const error = ref("");
const issues = ref([]);

const canAccess = computed(() => canAccessZine(currentUser.value));
const isLockedAdminPreview = computed(
  () => !siteSettings.value.zine_public && isStaffUser(currentUser.value)
);

const latestIssue = computed(() => issues.value[0] || null);
const backIssues = computed(() => issues.value.slice(1));

const latestCover = computed(() =>
  latestIssue.value ? fileUrl(latestIssue.value, latestIssue.value.cover, "600x800") : ""
);
const latestPdf = computed(() =>
  latestIssue.value ? fileUrl(latestIssue.value, latestIssue.value.pdf_file) : ""
);

function formatDate(str) {
  const d = parsePbDate(str);
  if (!d) return "即将刊出";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

async function loadIssues() {
  loading.value = true;
  error.value = "";
  try {
    await Promise.all([refreshAuth(), loadSiteSettings(true)]);
    if (!canAccess.value) {
      issues.value = [];
      return;
    }
    issues.value = await pb.collection("zine_issues").getFullList({
      sort: "-sort,-published_at,-created",
    });
  } catch (_) {
    error.value = "加载社刊列表失败，请稍后重试。";
  } finally {
    loading.value = false;
  }
}

onMounted(loadIssues);
</script>

<style scoped>
.preview-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.btn-xs {
  padding: 5px 12px;
  font-size: 13px;
}

.featured-issue {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 28px;
  padding: 24px;
  border-color: var(--border-accent-soft);
  align-items: center;
}

.featured-cover {
  position: relative;
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: linear-gradient(155deg, #091225 0%, #121633 100%);
}

:root[data-theme="light"] .featured-cover {
  background: linear-gradient(155deg, #efe8da 0%, #e4dbca 100%);
}

.featured-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.featured-fallback {
  width: 100%;
  height: 100%;
  padding: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background:
    radial-gradient(circle at 82% 20%, rgba(77, 232, 255, 0.22), transparent 46%),
    radial-gradient(circle at 18% 84%, rgba(245, 165, 36, 0.16), transparent 48%),
    linear-gradient(155deg, #091225 0%, #121633 100%);
}

:root[data-theme="light"] .featured-fallback {
  background:
    radial-gradient(circle at 82% 20%, rgba(15, 107, 120, 0.12), transparent 48%),
    radial-gradient(circle at 18% 84%, rgba(180, 93, 11, 0.12), transparent 50%),
    linear-gradient(155deg, #f3ede0 0%, #e6decd 100%);
}

.ff-top {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: rgba(241, 245, 251, 0.58);
  text-align: right;
}

:root[data-theme="light"] .ff-top {
  color: var(--text-muted);
}

.ff-no {
  font-size: 14px;
  font-weight: 700;
  color: var(--accent-amber);
  margin-bottom: 6px;
}

.ff-title {
  font-size: 22px;
  font-weight: 800;
  line-height: 1.3;
}

.issue-pill {
  position: absolute;
  top: 12px;
  left: 12px;
}

.featured-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.featured-tags {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.pub-date {
  font-size: 12px;
  color: var(--text-muted);
}

.featured-title {
  margin: 0;
  font-size: clamp(24px, 3.2vw, 32px);
  line-height: 1.25;
}

.featured-subtitle {
  margin: 0;
  font-size: 15px;
  color: var(--accent-cyan);
  font-weight: 600;
}

.featured-summary {
  margin: 0;
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.75;
}

.featured-editors {
  font-size: 12.5px;
  color: var(--text-muted);
}

.featured-actions {
  margin-top: 8px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.back-shelf {
  margin-top: 44px;
}

@media (max-width: 780px) {
  .featured-issue {
    grid-template-columns: 1fr;
    padding: 18px;
  }
  .featured-cover {
    max-width: 260px;
    width: 100%;
    margin: 0 auto;
  }
}
</style>
