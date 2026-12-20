<template>
  <div class="container">
    <PageBackBar fallback="/">
      <RouterLink v-if="isStaff" to="/admin" class="btn btn-primary btn-sm">
        + 后台发布作品
      </RouterLink>
    </PageBackBar>

    <div class="section-head">
      <div>
        <h1 class="section-title">作品评鉴</h1>
        <p class="reviews-sub">
          免登即可为经典科幻与原创作品打星（满星 5 颗星），并在楼层讨论区自由留评、回复与点赞。
        </p>
      </div>

      <div class="controls-bar">
        <input
          v-model.trim="searchQuery"
          type="search"
          class="form-input search-input"
          placeholder="搜索作品名 / 作者 / 关键词"
          aria-label="搜索作品"
        />
        <select v-model="sortBy" class="form-select sort-select" aria-label="排序方式">
          <option value="featured">综合推荐</option>
          <option value="rating">评分最高</option>
          <option value="comments">讨论最热</option>
          <option value="newest">最新发布</option>
        </select>
      </div>
    </div>

    <div class="tabs-bar">
      <div class="tabs" role="tablist" aria-label="作品分类筛选">
        <button
          v-for="cat in categoryTabs"
          :key="cat"
          type="button"
          class="tab-btn"
          :class="{ active: categoryFilter === cat }"
          @click="setCategory(cat)"
        >
          {{ cat }} ({{ categoryCounts[cat] || 0 }})
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-error">
      {{ error }}
      <button class="btn" style="margin-left: 10px; padding: 4px 10px" @click="loadWorks">重试</button>
    </div>

    <div v-if="loading" class="grid-4">
      <div class="skeleton-card" style="height: 360px"></div>
      <div class="skeleton-card" style="height: 360px"></div>
      <div class="skeleton-card" style="height: 360px"></div>
      <div class="skeleton-card" style="height: 360px"></div>
    </div>

    <EmptyState
      v-else-if="filteredWorks.length === 0"
      variant="radar"
      :title="works.length === 0 ? '评鉴区作品筹备中' : '未找到匹配的作品'"
      :description="
        works.length === 0
          ? '协会管理员或干事可在管理后台录入首部科幻作品与评鉴档案。'
          : '换个分类标签或清空搜索关键词试试。'
      "
    >
      <button
        v-if="categoryFilter !== '全部' || searchQuery"
        type="button"
        class="btn btn-primary"
        @click="resetFilters"
      >
        查看全部作品
      </button>
      <RouterLink v-if="isStaff" to="/admin" class="btn">前往后台发布作品 →</RouterLink>
      <RouterLink v-else to="/events" class="btn">逛逛社团活动 →</RouterLink>
    </EmptyState>

    <template v-else>
      <div class="grid-4">
        <WorkReviewCard
          v-for="w in pagedWorks"
          :key="w.id"
          :work="w"
          :summary="summaryMap[w.id]"
        />
      </div>

      <div v-if="totalPages > 1" class="pager">
        <button type="button" class="btn btn-sm" :disabled="page <= 1" @click="page--">
          上一页
        </button>
        <span class="pager-info mono">第 {{ page }} / {{ totalPages }} 页（共 {{ filteredWorks.length }} 部）</span>
        <button type="button" class="btn btn-sm" :disabled="page >= totalPages" @click="page++">
          下一页
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { currentUser, getOrCreateVoterToken, isStaffUser, pb } from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import PageBackBar from "../components/PageBackBar.vue";
import WorkReviewCard from "../components/WorkReviewCard.vue";

const CATEGORIES = ["全部", "小说", "电影", "剧集", "动画", "漫画", "游戏", "社员原创", "其他"];
const PAGE_SIZE = 20;

const route = useRoute();
const router = useRouter();
const isStaff = computed(() => isStaffUser(currentUser.value));

const loading = ref(true);
const error = ref("");
const works = ref([]);
const summaryMap = ref({});

const categoryFilter = ref(
  CATEGORIES.includes(String(route.query.category || "")) ? String(route.query.category) : "全部"
);
const sortBy = ref("featured");
const searchQuery = ref("");
const page = ref(1);

const categoryTabs = CATEGORIES;

const categoryCounts = computed(() => {
  const counts = { 全部: works.value.length };
  for (const w of works.value) {
    const c = w.category || "其他";
    counts[c] = (counts[c] || 0) + 1;
  }
  return counts;
});

const filteredWorks = computed(() => {
  const q = searchQuery.value.toLowerCase();
  const list = works.value.filter((w) => {
    if (categoryFilter.value !== "全部" && w.category !== categoryFilter.value) {
      return false;
    }
    if (!q) return true;
    return [w.title, w.creator, w.summary, w.category]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  return [...list].sort((a, b) => {
    const sa = summaryMap.value[a.id] || {};
    const sb = summaryMap.value[b.id] || {};
    if (sortBy.value === "rating") {
      if ((sb.avg_rating || 0) !== (sa.avg_rating || 0)) {
        return (sb.avg_rating || 0) - (sa.avg_rating || 0);
      }
      return (sb.rating_count || 0) - (sa.rating_count || 0);
    }
    if (sortBy.value === "comments") {
      if ((sb.comment_count || 0) !== (sa.comment_count || 0)) {
        return (sb.comment_count || 0) - (sa.comment_count || 0);
      }
      return String(b.created || "").localeCompare(String(a.created || ""));
    }
    if (sortBy.value === "newest") {
      return String(b.created || "").localeCompare(String(a.created || ""));
    }
    // featured: pinned -> sort desc -> created desc
    if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
    if ((b.sort || 0) !== (a.sort || 0)) return (b.sort || 0) - (a.sort || 0);
    return String(b.created || "").localeCompare(String(a.created || ""));
  });
});

const totalPages = computed(() => Math.max(1, Math.ceil(filteredWorks.value.length / PAGE_SIZE)));

const pagedWorks = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE;
  return filteredWorks.value.slice(start, start + PAGE_SIZE);
});

watch([categoryFilter, sortBy, searchQuery], () => {
  page.value = 1;
});

watch(
  () => route.query.category,
  (val) => {
    categoryFilter.value = CATEGORIES.includes(String(val || "")) ? String(val) : "全部";
  }
);

function setCategory(cat) {
  categoryFilter.value = cat;
  router.replace({ query: cat === "全部" ? {} : { category: cat } });
}

function resetFilters() {
  searchQuery.value = "";
  sortBy.value = "featured";
  setCategory("全部");
}

async function loadWorks() {
  loading.value = true;
  error.value = "";
  try {
    const [workRes, sumRes] = await Promise.all([
      pb.collection("works").getList(1, 200, { sort: "-pinned,-sort,-created" }),
      pb.send("/api/works/summary", {
        method: "GET",
        headers: { "X-Voter-Token": getOrCreateVoterToken() },
      }).catch(() => ({ items: {} })),
    ]);
    works.value = workRes.items.filter((w) => w.published);
    summaryMap.value = sumRes?.items || {};
  } catch (_) {
    error.value = "暂时无法加载作品评鉴列表，请稍后重试。";
  } finally {
    loading.value = false;
  }
}

onMounted(loadWorks);
</script>

<style scoped>
.reviews-sub {
  margin: 6px 0 0;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.controls-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-input {
  width: 240px;
}

.sort-select {
  width: 148px;
}

.tabs-bar {
  margin-bottom: 22px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.btn-sm {
  padding: 7px 14px;
  font-size: 13px;
}

.pager {
  margin-top: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
}

.pager-info {
  font-size: 12.5px;
  color: var(--text-secondary);
}

@media (max-width: 720px) {
  .search-input {
    width: 100%;
  }
}
</style>
