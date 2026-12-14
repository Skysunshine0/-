<template>
  <RouterLink :to="`/reviews/${work.id}`" class="panel panel-hover hud-frame scan-card work-card">
    <div class="work-cover" :class="[!coverSrc ? ['work-cover-fallback', themeClass] : '']">
      <template v-if="coverSrc">
        <img :src="coverSrc" alt="" class="cover-backdrop" aria-hidden="true" loading="lazy" />
        <img :src="coverSrc" :alt="work.title" class="cover-poster" loading="lazy" />
      </template>
      <div v-else class="fallback-art" aria-hidden="true">
        <div class="fallback-grid"></div>
        <div class="fallback-emblem">
          <span class="emblem-title">{{ work.title }}</span>
        </div>
        <span class="mono fallback-code">
          {{ categoryTag }} // {{ work.year || "ARCHIVE" }}
        </span>
        <svg class="fallback-rings" viewBox="0 0 120 120" fill="none">
          <circle cx="90" cy="30" r="46" stroke="currentColor" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="3 4" />
          <circle cx="90" cy="30" r="24" stroke="var(--accent-amber)" stroke-opacity="0.34" stroke-width="1" />
        </svg>
      </div>

      <div class="status-pills">
        <span class="badge badge-cyan">{{ work.category || "作品" }}</span>
        <span v-if="work.pinned" class="badge badge-amber">置顶推荐</span>
        <span v-if="work.allow_comments === false" class="badge badge-muted">已锁评</span>
      </div>
    </div>

    <div class="work-body">
      <div class="work-meta-top">
        <span class="creator-text">{{ work.creator || "未知作者 / 导演" }}</span>
        <span v-if="work.year" class="year-text mono">{{ work.year }}</span>
      </div>

      <h3 class="work-title">{{ work.title }}</h3>
      <p class="work-summary">
        {{ work.summary || "点击进入查看作品简介、社员星级评分分布与论坛式讨论楼层。" }}
      </p>

      <div class="rating-strip">
        <div class="rating-left">
          <StarRating :model-value="avgRating" readonly size="sm" />
          <span v-if="ratingCount > 0" class="score-num mono">{{ avgRating.toFixed(1) }}</span>
          <span v-else class="score-empty">暂无评分</span>
        </div>

        <div class="rating-counts mono">
          <span>{{ ratingCount }} 人评</span>
          <span class="sep">·</span>
          <span>{{ commentCount }} 讨论</span>
        </div>
      </div>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { fileUrl } from "../api/pb";
import StarRating from "./StarRating.vue";

const props = defineProps({
  work: { type: Object, required: true },
  summary: {
    type: Object,
    default: () => ({ avg_rating: 0, rating_count: 0, comment_count: 0, my_rating: 0 }),
  },
});

const coverSrc = computed(() => fileUrl(props.work, props.work.cover));
const avgRating = computed(() => Number(props.summary?.avg_rating || 0));
const ratingCount = computed(() => Number(props.summary?.rating_count || 0));
const commentCount = computed(() => Number(props.summary?.comment_count || 0));

const themeClass = computed(() => {
  const cat = props.work.category;
  if (cat === "电影" || cat === "剧集") return "theme-film";
  if (cat === "小说" || cat === "社员原创") return "theme-novel";
  if (cat === "动画" || cat === "漫画" || cat === "游戏") return "theme-anime";
  return "theme-default";
});

const categoryTag = computed(() => {
  const map = {
    电影: "CINEMA",
    剧集: "SERIES",
    小说: "NOVEL",
    社员原创: "ORIGINAL",
    动画: "ANIME",
    漫画: "COMIC",
    游戏: "GAME",
  };
  return map[props.work.category] || "ARCHIVE";
});
</script>

<style scoped>
.work-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: inherit;
}

.work-cover {
  position: relative;
  aspect-ratio: 16 / 10;
  background: var(--bg-deep);
  overflow: hidden;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-backdrop {
  position: absolute;
  inset: -14px;
  width: calc(100% + 28px);
  height: calc(100% + 28px);
  object-fit: cover;
  filter: blur(18px) saturate(1.25) brightness(0.42);
  transform: scale(1.08);
  pointer-events: none;
}

:root[data-theme="light"] .cover-backdrop {
  filter: blur(22px) saturate(0.85) brightness(1.08);
  opacity: 0.28;
}

.cover-poster {
  position: relative;
  z-index: 1;
  height: calc(100% - 18px);
  width: auto;
  max-width: calc(100% - 28px);
  object-fit: contain;
  border-radius: 6px;
  box-shadow: var(--cover-shadow);
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.work-card:hover .cover-poster {
  transform: scale(1.045);
}

.work-cover-fallback {
  color: var(--accent-cyan);
  background:
    radial-gradient(circle at 75% 22%, rgba(245, 165, 36, 0.16), transparent 52%),
    radial-gradient(circle at 20% 80%, rgba(77, 232, 255, 0.14), transparent 55%),
    linear-gradient(135deg, #0b1428 0%, #141d3a 100%);
}

.work-cover-fallback.theme-film {
  color: #4de8ff;
  background:
    radial-gradient(circle at 80% 20%, rgba(77, 232, 255, 0.22), transparent 50%),
    radial-gradient(circle at 18% 85%, rgba(56, 189, 248, 0.14), transparent 55%),
    linear-gradient(135deg, #071124 0%, #0e203d 100%);
}

.work-cover-fallback.theme-novel {
  color: #f5a524;
  background:
    radial-gradient(circle at 82% 24%, rgba(245, 165, 36, 0.22), transparent 52%),
    radial-gradient(circle at 16% 82%, rgba(77, 232, 255, 0.12), transparent 55%),
    linear-gradient(135deg, #131124 0%, #241b35 100%);
}

.work-cover-fallback.theme-anime {
  color: #a78bfa;
  background:
    radial-gradient(circle at 80% 22%, rgba(167, 139, 250, 0.24), transparent 52%),
    radial-gradient(circle at 20% 84%, rgba(244, 114, 182, 0.14), transparent 55%),
    linear-gradient(135deg, #0f1029 0%, #1e1842 100%);
}

:root[data-theme="light"] .work-cover-fallback {
  color: var(--accent-cyan);
  background:
    radial-gradient(circle at 75% 22%, rgba(180, 93, 11, 0.1), transparent 52%),
    radial-gradient(circle at 20% 80%, rgba(15, 107, 120, 0.1), transparent 55%),
    linear-gradient(135deg, #f2ece0 0%, #e7dfd0 100%);
}

:root[data-theme="light"] .work-cover-fallback.theme-film {
  color: var(--accent-cyan);
  background:
    radial-gradient(circle at 80% 20%, rgba(15, 107, 120, 0.14), transparent 52%),
    linear-gradient(135deg, #edf1ee 0%, #e1e8e6 100%);
}

:root[data-theme="light"] .work-cover-fallback.theme-novel {
  color: var(--accent-amber);
  background:
    radial-gradient(circle at 82% 24%, rgba(180, 93, 11, 0.14), transparent 52%),
    linear-gradient(135deg, #f4ede0 0%, #ebe0cd 100%);
}

:root[data-theme="light"] .work-cover-fallback.theme-anime {
  color: var(--accent-violet);
  background:
    radial-gradient(circle at 80% 22%, rgba(104, 76, 163, 0.14), transparent 52%),
    linear-gradient(135deg, #f1edf4 0%, #e6e0ec 100%);
}

.fallback-art {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 16px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.fallback-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(148, 175, 214, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 175, 214, 0.06) 1px, transparent 1px);
  background-size: 24px 24px;
  pointer-events: none;
}

:root[data-theme="light"] .fallback-grid {
  opacity: 0.35;
  background-image:
    linear-gradient(rgba(74, 61, 45, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(74, 61, 45, 0.06) 1px, transparent 1px);
}

.fallback-emblem {
  position: absolute;
  inset: 40px 20px 30px;
  display: grid;
  place-items: center;
  text-align: center;
  pointer-events: none;
}

.emblem-title {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1.3;
  color: rgba(241, 245, 251, 0.88);
  text-shadow: 0 2px 18px rgba(5, 7, 14, 0.72);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

:root[data-theme="light"] .emblem-title {
  color: var(--text-primary);
  text-shadow: none;
}

.fallback-code {
  position: relative;
  z-index: 1;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: currentColor;
  opacity: 0.85;
}

.fallback-rings {
  position: absolute;
  right: 0;
  top: 0;
  width: 140px;
  height: 140px;
  pointer-events: none;
}

:root[data-theme="light"] .fallback-rings {
  opacity: 0.55;
}

.status-pills {
  position: absolute;
  z-index: 2;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

:root[data-theme="light"] .status-pills .badge {
  background: rgba(255, 253, 249, 0.92);
}

.work-body {
  padding: 16px 18px 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.work-meta-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.creator-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.year-text {
  flex-shrink: 0;
  color: var(--accent-cyan);
}

.work-title {
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.38;
  color: var(--text-primary);
  transition: color var(--transition);
}

.work-card:hover .work-title {
  color: var(--accent-cyan);
}

.work-summary {
  margin: 0 0 14px;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.58;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.rating-strip {
  padding-top: 12px;
  border-top: 1px dashed var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.rating-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.score-num {
  font-size: 15px;
  font-weight: 700;
  color: var(--accent-amber);
}

.score-empty {
  font-size: 12px;
  color: var(--text-muted);
}

.rating-counts {
  font-size: 11.5px;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.sep {
  opacity: 0.45;
}
</style>
