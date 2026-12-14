<template>
  <RouterLink :to="`/zine/${issue.id}`" class="panel panel-hover hud-frame scan-card zine-card">
    <div class="zine-cover" :class="{ 'zine-cover-fallback': !coverSrc }">
      <img v-if="coverSrc" :src="coverSrc" :alt="issue.title" loading="lazy" />
      <div v-else class="cover-art" aria-hidden="true">
        <div class="cover-top mono">HBUT SCI-FI ZINE</div>
        <div class="cover-center">
          <div class="cover-no mono">{{ issue.issue_no }}</div>
          <div class="cover-name">{{ issue.title }}</div>
        </div>
        <svg class="cover-orbit" viewBox="0 0 180 180" fill="none">
          <circle cx="90" cy="90" r="68" stroke="var(--accent-cyan)" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="3 5" />
          <ellipse cx="90" cy="90" rx="82" ry="28" transform="rotate(-22 90 90)" stroke="var(--accent-amber)" stroke-opacity="0.34" stroke-width="1.2" />
          <circle cx="155" cy="64" r="3" fill="var(--accent-amber)" />
        </svg>
      </div>

      <div class="cover-badges">
        <span class="badge badge-amber mono">{{ issue.issue_no }}</span>
      </div>
    </div>

    <div class="zine-body">
      <h3 class="zine-title">{{ issue.title }}</h3>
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
  color: inherit;
  height: 100%;
}

.zine-cover {
  position: relative;
  aspect-ratio: 3 / 4;
  background: linear-gradient(155deg, #0b142b 0%, #161433 100%);
  border-bottom: 1px solid var(--border-subtle);
  overflow: hidden;
}

:root[data-theme="light"] .zine-cover {
  background: linear-gradient(155deg, #efe8da 0%, #e4dbca 100%);
}

.zine-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-art {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background:
    radial-gradient(circle at 82% 20%, rgba(77, 232, 255, 0.2), transparent 46%),
    radial-gradient(circle at 20% 85%, rgba(245, 165, 36, 0.16), transparent 48%),
    linear-gradient(155deg, #091225 0%, #121633 100%);
}

:root[data-theme="light"] .cover-art {
  background:
    radial-gradient(circle at 82% 20%, rgba(15, 107, 120, 0.11), transparent 48%),
    radial-gradient(circle at 20% 85%, rgba(180, 93, 11, 0.11), transparent 50%),
    linear-gradient(155deg, #f3ede0 0%, #e6decd 100%);
}

.cover-top {
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: rgba(241, 245, 251, 0.55);
  text-align: right;
}

:root[data-theme="light"] .cover-top {
  color: var(--text-muted);
}

.cover-center {
  position: relative;
  z-index: 1;
  margin-bottom: 14px;
}

.cover-no {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent-amber);
  letter-spacing: 0.12em;
  margin-bottom: 6px;
}

.cover-name {
  font-size: 20px;
  font-weight: 800;
  line-height: 1.3;
  color: var(--text-primary);
}

.cover-orbit {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.85;
  pointer-events: none;
}

:root[data-theme="light"] .cover-orbit {
  opacity: 0.5;
}

.cover-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

:root[data-theme="light"] .cover-badges .badge {
  background: rgba(255, 253, 249, 0.92);
}

.zine-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.zine-title {
  margin: 0 0 4px;
  font-size: 17.5px;
  line-height: 1.38;
  color: var(--text-primary);
}

.zine-subtitle {
  margin: 0 0 10px;
  font-size: 12.5px;
  color: var(--accent-cyan);
  font-weight: 600;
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
  border-top: 1px solid var(--border-subtle);
  font-size: 12.5px;
}

.zine-meta {
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.foot-cta {
  color: var(--accent-cyan);
  font-weight: 600;
  flex-shrink: 0;
}
</style>
