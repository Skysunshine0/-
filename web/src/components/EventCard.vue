<template>
  <RouterLink :to="targetRoute" class="panel panel-hover hud-frame scan-card event-card">
    <div class="event-cover" :class="{ 'event-cover-fallback': !coverSrc }">
      <img v-if="coverSrc" :src="coverSrc" :alt="event.title" loading="lazy" />
      <div v-else class="fallback-art" aria-hidden="true">
        <span class="mono fallback-code">
          {{ isVoting ? "VOTING" : "MISSION" }} // {{ event.id.slice(0, 6).toUpperCase() }}
        </span>
        <svg class="fallback-rings" viewBox="0 0 120 120" fill="none">
          <circle cx="90" cy="30" r="46" stroke="var(--accent-cyan)" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="3 4" />
          <circle cx="90" cy="30" r="24" stroke="var(--accent-amber)" stroke-opacity="0.34" stroke-width="1" />
          <circle cx="90" cy="30" r="4" fill="var(--accent-cyan)" fill-opacity="0.7" />
        </svg>
      </div>

      <div class="status-pills">
        <span class="badge" :class="phaseMeta.badge">
          <span v-if="phase === 'ongoing'" class="pulse-dot"></span>
          {{ phaseMeta.label }}
        </span>
        <span v-if="isVoting" class="badge badge-amber">投票活动</span>
      </div>
    </div>

    <div class="event-body">
      <div v-if="event.tags?.length || pollInfo" class="tag-row">
        <span v-if="pollInfo" class="mini-tag mini-tag-amber">
          {{ pollInfo.mode === "single" ? "单选" : `多选 · 最多 ${pollInfo.max_choices || 1} 项` }}
        </span>
        <span v-for="t in event.tags" :key="t" class="mini-tag">{{ t }}</span>
      </div>

      <h3 class="event-title">{{ event.title }}</h3>
      <p class="event-summary">
        {{
          event.summary ||
          event.description ||
          (isVoting ? "点击进入查看多个候选作品并参与投票比票数。" : "点击查看活动详情与时间安排。")
        }}
      </p>

      <div class="event-meta">
        <div class="meta-row">
          <svg class="meta-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4" />
            <path d="M8 4.8v3.4l2.3 1.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <span class="mono">
            {{ isVoting ? `截止 ${formatShortDate(event.end_at)}` : formatShortDate(event.start_at) }}
          </span>
        </div>

        <div class="meta-foot-row">
          <div class="meta-row">
            <svg class="meta-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 14s4.5-4.1 4.5-7.6a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z" stroke="currentColor" stroke-width="1.4" />
              <circle cx="8" cy="6.4" r="1.5" fill="currentColor" />
            </svg>
            <span>{{ event.location || (isVoting ? "线上多作品比票" : "待公布") }}</span>
          </div>
          <span class="card-cta">
            {{ isVoting ? (phase === "ended" ? "看比票结果 →" : "进入投票 →") : "详情 →" }}
          </span>
        </div>
      </div>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { fileUrl, formatShortDate, getTimePhase } from "../api/pb";

const props = defineProps({
  event: { type: Object, required: true },
});

const isVoting = computed(
  () => props.event.event_type === "voting" || Boolean(props.event.isStandalonePoll)
);

const pollInfo = computed(() => {
  if (props.event.isStandalonePoll) return props.event;
  return props.event.expand?.linked_poll || null;
});

const targetRoute = computed(() =>
  props.event.isStandalonePoll ? `/polls/${props.event.id}` : `/events/${props.event.id}`
);

const coverSrc = computed(() => fileUrl(props.event, props.event.cover, "640x360"));
const phase = computed(() => getTimePhase(props.event.start_at, props.event.end_at));

const phaseMeta = computed(() => {
  if (phase.value === "ongoing") return { label: "进行中", badge: "badge-green" };
  if (phase.value === "upcoming") return { label: "即将开始", badge: "badge-cyan" };
  return { label: "往期回顾", badge: "badge-muted" };
});
</script>

<style scoped>
.event-card {
  display: flex;
  flex-direction: column;
  color: inherit;
  height: 100%;
}

.event-cover {
  position: relative;
  aspect-ratio: 16 / 9;
  background: linear-gradient(135deg, #0b162d 0%, #151432 100%);
  overflow: hidden;
  border-bottom: 1px solid var(--border-subtle);
}

:root[data-theme="light"] .event-cover {
  background: linear-gradient(135deg, #ede7da 0%, #e5dfd1 100%);
}

.event-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fallback-art {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 14px 16px;
  position: relative;
  background:
    radial-gradient(circle at 80% 24%, rgba(77, 232, 255, 0.2), transparent 45%),
    radial-gradient(circle at 18% 84%, rgba(245, 165, 36, 0.14), transparent 48%),
    linear-gradient(135deg, #091327, #121530);
}

:root[data-theme="light"] .fallback-art {
  background:
    radial-gradient(circle at 80% 24%, rgba(15, 107, 120, 0.12), transparent 48%),
    radial-gradient(circle at 18% 84%, rgba(180, 93, 11, 0.12), transparent 50%),
    linear-gradient(135deg, #f0eadc 0%, #e6dfd0 100%);
}

.fallback-code {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: rgba(241, 245, 251, 0.65);
}

:root[data-theme="light"] .fallback-code {
  color: var(--text-secondary);
}

.fallback-rings {
  position: absolute;
  right: 0;
  top: 0;
  width: 120px;
  height: 120px;
  pointer-events: none;
}

:root[data-theme="light"] .fallback-rings {
  opacity: 0.6;
}

.status-pills {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.status-pills .badge {
  backdrop-filter: blur(8px);
}

:root[data-theme="light"] .status-pills .badge {
  background: rgba(255, 253, 249, 0.92);
}

.event-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.tag-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.mini-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--accent-cyan-dim);
  color: var(--accent-cyan);
  border: 1px solid var(--border-accent-soft);
}

.mini-tag-amber,
.mini-tag-lock {
  background: var(--accent-amber-dim);
  color: var(--accent-amber);
  border-color: var(--border-amber-soft);
}

.event-title {
  margin: 0 0 8px;
  font-size: 17px;
  line-height: 1.42;
  color: var(--text-primary);
}

.event-summary {
  margin: 0 0 16px;
  font-size: 13.5px;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.event-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
  font-size: 12.5px;
  color: var(--text-secondary);
}

.meta-foot-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.meta-icon {
  width: 14px;
  height: 14px;
  color: var(--accent-cyan);
  flex-shrink: 0;
}

.card-cta {
  color: var(--accent-cyan);
  font-weight: 600;
  flex-shrink: 0;
}
</style>
