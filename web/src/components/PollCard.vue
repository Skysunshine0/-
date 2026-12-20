<template>
  <RouterLink :to="`/polls/${poll.id}`" class="panel panel-hover poll-card">
    <div class="poll-top">
      <span class="badge" :class="phaseMeta.badge">
        <span v-if="phase === 'ongoing'" class="pulse-dot"></span>
        {{ phaseMeta.label }}
      </span>
      <span class="badge badge-amber">
        {{ poll.mode === "single" ? "单选" : `多选 · 最多 ${poll.max_choices || 1} 项` }}
      </span>
    </div>

    <h3 class="poll-title">{{ poll.title }}</h3>
    <p class="poll-desc">{{ poll.description || "点击进入查看候选科幻作品并参与投票。" }}</p>

    <!-- Time window progress -->
    <div class="time-progress-wrap">
      <div class="time-progress-head mono">
        <span>{{ countdownLabel }}</span>
        <span>{{ progress }}%</span>
      </div>
      <div class="time-track" aria-hidden="true">
        <div
          class="time-fill"
          :class="{ 'time-ended': phase === 'ended' }"
          :style="{ width: `${progress}%` }"
        ></div>
      </div>
    </div>

    <div class="poll-foot">
      <span class="ticket-notch notch-l" aria-hidden="true"></span>
      <span class="ticket-notch notch-r" aria-hidden="true"></span>
      <span class="foot-vis">{{ visibilityLabel }}</span>
      <span class="foot-cta">
        {{ phase === "ended" ? "查看结果 →" : "进入投票 →" }}
      </span>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { formatCountdown, formatShortDate, getTimePhase, getTimeProgress } from "../api/pb";

const props = defineProps({
  poll: { type: Object, required: true },
});

const phase = computed(() => getTimePhase(props.poll.start_at, props.poll.end_at));
const progress = computed(() => getTimeProgress(props.poll.start_at, props.poll.end_at));

const phaseMeta = computed(() => {
  if (phase.value === "ongoing") return { label: "投票进行中", badge: "badge-green" };
  if (phase.value === "upcoming") return { label: "尚未开始", badge: "badge-cyan" };
  return { label: "已截止", badge: "badge-muted" };
});

const countdownLabel = computed(() => {
  if (phase.value === "upcoming") return `开始：${formatShortDate(props.poll.start_at)}`;
  if (phase.value === "ended") return `已于 ${formatShortDate(props.poll.end_at)} 截止`;
  return formatCountdown(props.poll.end_at);
});

const visibilityLabel = computed(() => {
  const v = props.poll.result_visibility;
  if (v === "always") return "结果实时公开";
  if (v === "after_vote") return "投票后可见结果";
  return "截止后公开结果";
});
</script>

<style scoped>
.poll-card {
  display: flex;
  flex-direction: column;
  padding: 22px;
  color: inherit;
  height: 100%;
}

.poll-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.poll-title {
  margin: 0 0 10px;
  font-family: var(--font-serif);
  font-size: 18px;
  line-height: 1.4;
  color: var(--text-strong);
}

.poll-desc {
  margin: 0 0 18px;
  font-size: 13.5px;
  color: var(--text-secondary);
  flex: 1;
}

.time-progress-wrap {
  margin-bottom: 14px;
}

.time-progress-head {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.time-track {
  height: 4px;
  border-radius: 999px;
  background: var(--bg-track);
  overflow: hidden;
}

.time-fill {
  height: 100%;
  border-radius: 2px;
  background: var(--accent-cyan);
}

.time-fill.time-ended {
  background: var(--border-mid);
}

.poll-foot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px dashed var(--border-mid);
  font-size: 12.5px;
}

.ticket-notch {
  position: absolute;
  top: -8px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--bg-void);
  border: 1px solid var(--border-subtle);
  pointer-events: none;
  transition: border-color var(--transition), background-color 0.2s ease;
}

.notch-l {
  left: -30px;
  clip-path: inset(-2px -2px -2px 7px);
}

.notch-r {
  right: -30px;
  clip-path: inset(-2px 7px -2px -2px);
}

.poll-card:hover .ticket-notch {
  border-color: var(--border-glow);
}

.foot-vis {
  color: var(--text-muted);
}

.foot-cta {
  color: var(--accent-cyan);
  font-weight: 600;
}
</style>
