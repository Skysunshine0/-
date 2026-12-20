<template>
  <RouterLink :to="`/reviews/${work.id}`" class="work-card">
    <div class="work-cover" :class="{ 'work-cover-fallback': !coverSrc }">
      <template v-if="coverSrc">
        <img :src="coverSrc" :alt="work.title" class="cover-poster" loading="lazy" />
        <div class="cover-scrim" aria-hidden="true"></div>
      </template>
      <div v-else class="fallback-art" :class="themeClass" aria-hidden="true">
        <div class="fallback-frame">
          <svg v-if="themeClass === 'theme-novel'" class="fallback-geom" viewBox="0 0 240 360" fill="none">
            <circle cx="120" cy="128" r="56" stroke="var(--accent-amber)" stroke-opacity="0.55" stroke-width="1.2" />
            <circle cx="120" cy="128" r="8" fill="var(--accent-amber)" fill-opacity="0.78" />
            <path d="M16 292 Q120 236 224 292" stroke="var(--border-mid)" stroke-width="1" />
          </svg>
          <svg v-else-if="themeClass === 'theme-film'" class="fallback-geom" viewBox="0 0 240 360" fill="none">
            <rect x="34" y="72" width="172" height="114" stroke="var(--border-mid)" stroke-width="1.1" />
            <circle cx="120" cy="129" r="34" stroke="var(--accent-amber)" stroke-opacity="0.6" stroke-width="1.2" />
          </svg>
          <svg v-else class="fallback-geom" viewBox="0 0 240 360" fill="none">
            <path d="M24 148 H76 L88 112 L100 162 L114 96 L128 156 L140 128 L152 148 H216" stroke="var(--accent-amber)" stroke-opacity="0.65" stroke-width="1.3" />
          </svg>

          <div class="fallback-inner">
            <span class="emblem-title">{{ work.title }}</span>
          </div>
          <span class="fallback-meta mono">
            {{ work.category || "作品" }}{{ work.year ? ` · ${work.year}` : "" }}
          </span>
        </div>
      </div>

      <div class="status-pills">
        <span class="poster-tag">{{ work.category || "作品" }}</span>
        <span v-if="work.pinned" class="poster-tag is-amber">精选</span>
        <span v-if="work.allow_comments === false" class="poster-tag">已锁评</span>
      </div>
    </div>

    <div class="work-body">
      <div class="work-head-row">
        <h3 class="work-title">{{ work.title }}</h3>
        <span v-if="ratingCount > 0" class="score-badge mono">★ {{ avgRating.toFixed(1) }}</span>
      </div>

      <div class="work-meta-line">
        <span class="creator-text">{{ work.creator || "未知作者 / 导演" }}</span>
        <span v-if="work.year" class="year-text mono">{{ work.year }}</span>
      </div>

      <p class="work-summary">
        {{ work.summary || "点击查看作品简介、评分分布与讨论楼层。" }}
      </p>

      <div class="rating-strip">
        <StarRating :model-value="avgRating" readonly size="sm" />
        <span class="rating-counts mono">
          <template v-if="ratingCount > 0">{{ ratingCount }} 评 · </template>{{ commentCount }} 讨论
        </span>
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

const coverSrc = computed(() => fileUrl(props.work, props.work.cover, "480x720"));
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
</script>

<style scoped>
/* Frameless MUBI / Criterion Poster Card */
.work-card {
  display: flex;
  flex-direction: column;
  color: inherit;
  height: 100%;
  background: transparent;
}

.work-cover {
  position: relative;
  aspect-ratio: 2 / 3;
  background: var(--bg-surface-inset);
  border: 1px solid var(--border-subtle);
  border-radius: 1px;
  overflow: hidden;
  box-shadow: var(--cover-shadow);
  transition: border-color var(--transition), transform var(--transition);
}

.work-card:hover .work-cover {
  border-color: var(--accent-amber);
  transform: translateY(-3px);
}

.cover-poster {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
}

.work-card:hover .cover-poster {
  transform: scale(1.045);
}

.cover-scrim {
  position: absolute;
  inset: 0 0 auto 0;
  height: 52px;
  background: linear-gradient(180deg, rgba(5, 5, 7, 0.65) 0%, transparent 100%);
  pointer-events: none;
}

.fallback-art {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 12px;
  background: var(--bg-panel);
}

.fallback-frame {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 14px;
  border: 1px solid var(--border-mid);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.fallback-geom {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.fallback-inner {
  position: relative;
  z-index: 1;
  margin-bottom: 14px;
}

.emblem-title {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--text-strong);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.fallback-meta {
  position: relative;
  z-index: 1;
  font-size: 11px;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
}

.status-pills {
  position: absolute;
  z-index: 2;
  top: 10px;
  left: 10px;
  right: 10px;
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.poster-tag {
  padding: 2px 7px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: #f4f2ec;
  background: rgba(5, 5, 7, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.poster-tag.is-amber {
  color: #050507;
  background: #eba834;
  border-color: #eba834;
}

.work-body {
  padding: 13px 2px 4px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.work-head-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.work-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--text-strong);
  transition: color var(--transition);
  min-width: 0;
}

.work-card:hover .work-title {
  color: var(--accent-amber);
}

.score-badge {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent-amber);
  flex-shrink: 0;
}

.work-meta-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.creator-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.year-text {
  flex-shrink: 0;
}

.work-summary {
  margin: 0 0 10px;
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.55;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.rating-strip {
  padding-top: 8px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}

.rating-counts {
  font-size: 11px;
  color: var(--text-muted);
}
</style>
