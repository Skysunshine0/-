<template>
  <div class="container reader-wrap">
    <PageBackBar
      :fallback="`/zine/${route.params.id}`"
      label="返回上一页"
      :parent-to="`/zine/${route.params.id}`"
      parent-label="本期目录"
    >
      <div class="tabs" role="group" aria-label="阅读字号调节">
        <button
          v-for="sz in fontSizes"
          :key="sz.key"
          type="button"
          class="tab-btn"
          :class="{ active: fontSize === sz.px }"
          @click="fontSize = sz.px"
        >
          {{ sz.label }}
        </button>
      </div>
    </PageBackBar>

    <div v-if="isLockedAdminPreview" class="alert alert-warn preview-banner">
      <span>当前社刊栏目处于「锁定」状态，仅管理层可预览阅览。</span>
      <RouterLink to="/admin" class="btn btn-primary btn-xs">去后台开放社刊 →</RouterLink>
    </div>

    <div v-if="loading" class="skeleton-card" style="height: 440px"></div>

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
      code="ARTICLE // UNAVAILABLE"
      title="无法加载此篇目"
      :description="error"
    >
      <RouterLink :to="`/zine/${route.params.id}`" class="btn btn-primary">返回本期目录</RouterLink>
    </EmptyState>

    <div v-else-if="article">
      <article class="panel hud-frame reader-card">
        <header class="article-head">
          <div class="head-badges">
            <span v-if="issue" class="badge badge-amber mono">
              {{ issue.issue_no }} · {{ issue.title }}
            </span>
            <span v-if="article.category" class="badge badge-cyan">{{ article.category }}</span>
          </div>

          <h1 class="article-title">{{ article.title }}</h1>

          <div class="article-meta mono">
            <span v-if="article.author">作者：{{ article.author }}</span>
            <span>约 {{ readMinutes }} 分钟读完</span>
          </div>
        </header>

        <div class="reader-divider"></div>

        <div
          class="prose reader-prose"
          :style="{ fontSize: `${fontSize}px` }"
          v-html="safeContent"
        ></div>
      </article>

      <!-- Prev / Next Article Navigation -->
      <nav v-if="prevArticle || nextArticle" class="article-nav" aria-label="篇目切换">
        <RouterLink
          v-if="prevArticle"
          :to="`/zine/${route.params.id}/read/${prevArticle.id}`"
          class="panel panel-hover nav-card"
        >
          <span class="mono nav-dir">← 上一篇</span>
          <strong>{{ prevArticle.title }}</strong>
        </RouterLink>
        <div v-else></div>

        <RouterLink
          v-if="nextArticle"
          :to="`/zine/${route.params.id}/read/${nextArticle.id}`"
          class="panel panel-hover nav-card nav-right"
        >
          <span class="mono nav-dir">下一篇 →</span>
          <strong>{{ nextArticle.title }}</strong>
        </RouterLink>
      </nav>
    </div>
  </div>
</template>

<script setup>
import DOMPurify from "dompurify";
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  canAccessZine,
  currentUser,
  isStaffUser,
  loadSiteSettings,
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
const article = ref(null);

const canAccess = computed(() => canAccessZine(currentUser.value));
const isLockedAdminPreview = computed(
  () => !siteSettings.value.zine_public && isStaffUser(currentUser.value)
);

const fontSize = ref(17);
const fontSizes = [
  { key: "sm", label: "小", px: 15 },
  { key: "md", label: "中", px: 17 },
  { key: "lg", label: "大", px: 19 },
];

const safeContent = computed(() =>
  DOMPurify.sanitize(article.value?.content || "<p>本篇目暂无正文内容。</p>")
);

const readMinutes = computed(() => {
  const plain = (article.value?.content || "").replace(/<[^>]+>/g, "").trim();
  if (!plain) return 1;
  return Math.max(1, Math.ceil(plain.length / 400));
});

const currentIndex = computed(() =>
  articles.value.findIndex((a) => a.id === article.value?.id)
);
const prevArticle = computed(() =>
  currentIndex.value > 0 ? articles.value[currentIndex.value - 1] : null
);
const nextArticle = computed(() =>
  currentIndex.value >= 0 && currentIndex.value < articles.value.length - 1
    ? articles.value[currentIndex.value + 1]
    : null
);

async function loadArticle() {
  loading.value = true;
  error.value = "";
  try {
    await Promise.all([refreshAuth(), loadSiteSettings(true)]);
    if (!canAccess.value) {
      article.value = null;
      return;
    }
    const issueId = route.params.id;
    const artId = route.params.articleId;
    const [iss, arts, art] = await Promise.all([
      issue.value?.id === issueId ? Promise.resolve(issue.value) : pb.collection("zine_issues").getOne(issueId),
      articles.value.length > 0 && issue.value?.id === issueId
        ? Promise.resolve(articles.value)
        : pb.collection("zine_articles").getFullList({
            filter: `issue = "${issueId}"`,
            sort: "sort,created",
          }),
      pb.collection("zine_articles").getOne(artId),
    ]);
    issue.value = iss;
    articles.value = arts;
    article.value = art;
  } catch (err) {
    if (err?.status === 404 || err?.status === 403) {
      error.value = "该篇目不存在或尚未公开发布。";
    } else {
      error.value = "加载文章失败，请稍后重试。";
    }
  } finally {
    loading.value = false;
  }
}

watch(
  () => [route.params.id, route.params.articleId],
  () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    loadArticle();
  }
);

onMounted(loadArticle);
</script>

<style scoped>
.reader-wrap {
  max-width: 780px;
}

.preview-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.btn-xs {
  padding: 5px 11px;
  font-size: 12.5px;
}

.reader-card {
  padding: clamp(24px, 5vw, 48px);
}

.head-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.article-title {
  margin: 0 0 14px;
  font-size: clamp(24px, 3.8vw, 34px);
  line-height: 1.3;
}

.article-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--text-muted);
}

.reader-divider {
  height: 1px;
  background: var(--border-subtle);
  margin: 26px 0 30px;
}

.reader-prose {
  line-height: 1.95;
  color: var(--text-prose);
}

.reader-prose :deep(p) {
  margin-bottom: 1.25em;
}

.reader-prose :deep(h2),
.reader-prose :deep(h3) {
  margin: 1.8em 0 0.7em;
  color: var(--accent-cyan);
  line-height: 1.35;
}

.reader-prose :deep(blockquote) {
  margin: 1.4em 0;
  padding: 12px 18px;
  border-left: 3px solid var(--accent-cyan);
  background: var(--bg-callout);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--text-secondary);
}

.article-nav {
  margin-top: 22px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.nav-card {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: inherit;
}

.nav-right {
  text-align: right;
  align-items: flex-end;
}

.nav-dir {
  font-size: 12px;
  color: var(--accent-cyan);
}

@media (max-width: 600px) {
  .article-nav {
    grid-template-columns: 1fr;
  }
  .nav-right {
    text-align: left;
    align-items: flex-start;
  }
}
</style>
