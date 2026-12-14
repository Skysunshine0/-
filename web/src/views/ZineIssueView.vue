<template>
  <div class="container issue-wrap">
    <PageBackBar fallback="/zine" parent-to="/zine" parent-label="社刊书架" />

    <div v-if="isLockedAdminPreview" class="alert alert-warn preview-banner">
      <span>当前社刊栏目处于「锁定」状态，仅管理层可预览阅览。</span>
      <RouterLink to="/admin" class="btn btn-primary btn-xs">去后台开放社刊 →</RouterLink>
    </div>

    <div v-if="loading" class="skeleton-card" style="height: 360px"></div>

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
      v-else-if="error"
      variant="orbit"
      code="ZINE ACCESS // 404"
      title="无法查看该期社刊"
      :description="error"
    >
      <RouterLink to="/zine" class="btn btn-primary">返回社刊书架</RouterLink>
    </EmptyState>

    <div v-else-if="issue">
      <!-- Issue Header -->
      <section class="panel hud-frame issue-header">
        <div class="issue-cover">
          <img v-if="coverSrc" :src="coverSrc" :alt="issue.title" />
          <div v-else class="cover-fallback" aria-hidden="true">
            <span class="mono fb-top">HBUT SCI-FI ZINE</span>
            <div>
              <div class="mono fb-no">{{ issue.issue_no }}</div>
              <div class="fb-title">{{ issue.title }}</div>
            </div>
          </div>
        </div>

        <div class="issue-info">
          <div class="issue-badges">
            <span class="badge badge-amber mono">{{ issue.issue_no }}</span>
            <span v-if="issue.published_at" class="mono pub-date">
              刊出日期：{{ formatDate(issue.published_at) }}
            </span>
          </div>

          <h1 class="issue-title">{{ issue.title }}</h1>
          <p v-if="issue.subtitle" class="issue-subtitle">{{ issue.subtitle }}</p>
          <p class="issue-summary">{{ issue.summary || "本期电子社刊正文与目录如下。" }}</p>

          <div v-if="issue.editors" class="issue-editors mono">
            编辑团队：{{ issue.editors }}
          </div>

          <div class="issue-actions">
            <button
              v-if="pdfUrl"
              type="button"
              class="btn btn-primary"
              @click="showPdf = !showPdf"
            >
              {{ showPdf ? "收起 PDF 预览" : "在线展开 PDF 预览" }}
            </button>
            <a
              v-if="pdfUrl"
              :href="pdfUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn"
            >
              下载电子刊 PDF
            </a>
            <a
              v-if="issue.external_url"
              :href="issue.external_url"
              target="_blank"
              rel="noopener noreferrer"
              class="btn"
            >
              外链阅读 ↗
            </a>
          </div>
        </div>
      </section>

      <!-- Inline PDF Preview -->
      <section v-if="showPdf && pdfUrl" class="panel hud-frame pdf-box">
        <div class="pdf-bar">
          <span class="mono" style="font-size: 12.5px; color: var(--accent-cyan)">
            PDF VIEWER // {{ issue.issue_no }}
          </span>
          <a :href="pdfUrl" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-xs">
            新窗口打开 ↗
          </a>
        </div>
        <iframe :src="pdfUrl" class="pdf-frame" title="社刊 PDF 预览"></iframe>
      </section>

      <!-- Table of Contents -->
      <section class="toc-section">
        <div class="section-head">
          <div>
            <div class="eyebrow">TABLE OF CONTENTS</div>
            <h2 class="section-title">本期目录（{{ articles.length }} 篇）</h2>
          </div>
        </div>

        <EmptyState
          v-if="articles.length === 0"
          variant="zine"
          code="TOC // PDF EDITION"
          title="本期暂无分篇网页正文"
          :description="
            pdfUrl || issue.external_url
              ? '本期为整本电子刊，可点击上方按钮在线预览或下载 PDF 阅读。'
              : '编辑部正在整理本期分篇内容，请稍后再来查看。'
          "
        />

        <div v-else class="toc-list">
          <RouterLink
            v-for="(art, idx) in articles"
            :key="art.id"
            :to="`/zine/${issue.id}/read/${art.id}`"
            class="panel panel-hover hud-frame scan-card toc-item"
          >
            <div class="toc-index mono">{{ String(idx + 1).padStart(2, "0") }}</div>
            <div class="toc-main">
              <div class="toc-meta">
                <span v-if="art.category" class="badge badge-cyan">{{ art.category }}</span>
                <span v-if="art.author" class="toc-author">作者：{{ art.author }}</span>
              </div>
              <h3 class="toc-title">{{ art.title }}</h3>
              <p v-if="art.excerpt" class="toc-excerpt">{{ art.excerpt }}</p>
            </div>
            <span class="toc-cta">开始阅读 →</span>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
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

const route = useRoute();
const loading = ref(true);
const error = ref("");
const issue = ref(null);
const articles = ref([]);
const showPdf = ref(false);

const canAccess = computed(() => canAccessZine(currentUser.value));
const isLockedAdminPreview = computed(
  () => !siteSettings.value.zine_public && isStaffUser(currentUser.value)
);

const coverSrc = computed(() => (issue.value ? fileUrl(issue.value, issue.value.cover, "600x800") : ""));
const pdfUrl = computed(() => (issue.value ? fileUrl(issue.value, issue.value.pdf_file) : ""));

function formatDate(str) {
  const d = parsePbDate(str);
  if (!d) return "待定";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

onMounted(async () => {
  try {
    await Promise.all([refreshAuth(), loadSiteSettings(true)]);
    if (!canAccess.value) return;

    const [iss, arts] = await Promise.all([
      pb.collection("zine_issues").getOne(route.params.id),
      pb.collection("zine_articles").getFullList({
        filter: `issue = "${route.params.id}"`,
        sort: "sort,created",
      }),
    ]);
    issue.value = iss;
    articles.value = arts;
  } catch (err) {
    if (err?.status === 404 || err?.status === 403) {
      error.value = "该期社刊不存在或尚未公开发布。";
    } else {
      error.value = "加载社刊详情失败，请稍后重试。";
    }
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.issue-wrap {
  max-width: 960px;
}

.preview-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.issue-header {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 26px;
  padding: clamp(20px, 4vw, 30px);
  border-color: var(--border-accent-soft);
  align-items: start;
}

.issue-cover {
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: linear-gradient(155deg, #091225 0%, #121633 100%);
}

:root[data-theme="light"] .issue-cover {
  background: linear-gradient(155deg, #efe8da 0%, #e4dbca 100%);
}

.issue-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-fallback {
  width: 100%;
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.fb-top {
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: rgba(241, 245, 251, 0.56);
  text-align: right;
}

:root[data-theme="light"] .fb-top {
  color: var(--text-muted);
}

.fb-no {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent-amber);
  margin-bottom: 6px;
}

.fb-title {
  font-size: 19px;
  font-weight: 800;
  line-height: 1.3;
}

.issue-badges {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.pub-date {
  font-size: 12px;
  color: var(--text-muted);
}

.issue-title {
  margin: 0 0 8px;
  font-size: clamp(24px, 3.4vw, 32px);
  line-height: 1.26;
}

.issue-subtitle {
  margin: 0 0 12px;
  font-size: 15px;
  color: var(--accent-cyan);
  font-weight: 600;
}

.issue-summary {
  margin: 0 0 14px;
  font-size: 14.5px;
  color: var(--text-secondary);
  line-height: 1.75;
}

.issue-editors {
  font-size: 12.5px;
  color: var(--text-muted);
  margin-bottom: 18px;
}

.issue-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.pdf-box {
  margin-top: 22px;
  overflow: hidden;
}

.pdf-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface-sub);
}

.btn-xs {
  padding: 5px 10px;
  font-size: 12.5px;
}

.pdf-frame {
  width: 100%;
  height: 70vh;
  min-height: 480px;
  border: none;
  background: var(--bg-pdf-frame);
}

.toc-section {
  margin-top: 40px;
}

.toc-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.toc-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 18px;
  padding: 18px 22px;
  color: inherit;
}

.toc-index {
  font-size: 20px;
  font-weight: 800;
  color: var(--accent-cyan);
  opacity: 0.85;
  min-width: 34px;
}

.toc-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.toc-author {
  font-size: 12.5px;
  color: var(--accent-amber);
  font-weight: 600;
}

.toc-title {
  margin: 0 0 4px;
  font-size: 18px;
  color: var(--text-primary);
}

.toc-excerpt {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.toc-cta {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--accent-cyan);
  white-space: nowrap;
}

@media (max-width: 720px) {
  .issue-header {
    grid-template-columns: 1fr;
  }
  .issue-cover {
    max-width: 220px;
    width: 100%;
    margin: 0 auto;
  }
  .toc-item {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .toc-cta {
    justify-self: flex-end;
  }
}
</style>
