<template>
  <RouterLink :to="`/zine/${issue.id}`" class="panel panel-hover zine-card">
    <div class="zine-cover" :class="{ 'zine-cover-fallback': !coverSrc }">
      <img v-if="coverSrc" :src="coverSrc" :alt="issue.title" loading="lazy" />
      <div v-else class="cover-art" aria-hidden="true">
        <div class="cover-frame">
          <div class="cover-top">高校科幻协会 · 社刊</div>
          <div class="cover-center">
            <div class="cover-no mono">{{ issue.issue_no }}</div>
            <div class="cover-name serif">{{ issue.title }}</div>
          </div>
          <svg class="cover-wave" viewBox="0 0 200 44" fill="none">
            <path d="M0 30 H44 L52 14 L60 36 L68 20 L76 30 H116 L124 8 L132 38 L140 24 L148 30 H200" stroke="var(--accent-cyan)" stroke-opacity="0.55" stroke-width="1.1" />
            <line x1="0" y1="38" x2="200" y2="38" stroke="var(--border-subtle)" stroke-width="0.75" />
          </svg>
        </div>
      </div>

      <div class="cover-badges">
        <span class="badge badge-amber mono">{{ issue.issue_no }}</span>
      </div>
    </div>

    <div class="zine-body">
      <h3 class="zine-title serif">{{ issue.title }}</h3>
      <p v-if="issue.subtitle" class="zine-subtitle">{{ issue.subtitle }}</p>
      <p class="zine-summary">{{ issue.summary || "点击查看本期目录、卷首语与社员原创作品。" }}</p>

      <div class="zine-foot">
        <div class="zine-meta mono">
          <span v-if="issue.editors">编：{{ issue.editors }}</span>
          <span v-else>{{ formatDate(issue.published_at || issue.created) }}</span>
        </div>
        <span class="foot-cta">阅读本期 →</span>
      </div>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { fileUrl, parsePbDate } from "../api/pb";

const props = defineProps({
  issue: { type: Object, required: true },
});

const coverSrc = computed(() => fileUrl(props.issue, props.issue.cover, "480x640"));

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
</script>

<style scoped>
.zine-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: inherit;
  height: 100%;
}

.zine-cover {
  position: relative;
  aspect-ratio: 3 / 4;
  background: var(--bg-surface-inset);
  border-bottom: 1px solid var(--border-subtle);
  overflow: hidden;
}

.zine-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-art {
  width: 100%;
  height: 100%;
  padding: 16px;
  background: var(--bg-surface-inset);
}

.cover-frame {
  width: 100%;
  height: 100%;
  padding: 18px;
  border: 1px solid var(--border-mid);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.cover-top {
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  text-align: right;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.cover-center {
  margin: auto 0;
}

.cover-no {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent-amber);
  letter-spacing: 0.08em;
  margin-bottom: 8px;
}

.cover-name {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.32;
  color: var(--text-strong);
}

.cover-wave {
  width: 100%;
  height: auto;
}

.cover-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.cover-badges .badge {
  background: var(--bg-panel-strong);
  border-color: var(--border-amber-soft);
}

.zine-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.zine-title {
  margin: 0 0 4px;
  font-size: 18px;
  line-height: 1.38;
  color: var(--text-strong);
}

.zine-subtitle {
  margin: 0 0 10px;
  font-size: 13px;
  color: var(--accent-cyan);
  font-weight: 500;
}

.zine-summary {
  margin: 0 0 16px;
  font-size: 13.5px;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.zine-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px dashed var(--border-mid);
  font-size: 12.5px;
}

.zine-meta {
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.foot-cta {
  color: var(--text-strong);
  font-weight: 700;
  flex-shrink: 0;
  transition: color var(--transition);
}

.zine-card:hover .foot-cta {
  color: var(--accent-amber);
}
</style>
