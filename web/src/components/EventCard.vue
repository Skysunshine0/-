<template>
  <RouterLink :to="targetRoute" class="panel panel-hover event-card" :class="{ 'is-featured': featured }">
    <div class="event-cover" :class="{ 'event-cover-fallback': !coverSrc }">
      <img v-if="coverSrc" :src="coverSrc" :alt="event.title" loading="lazy" />
      <div v-else class="fallback-art" aria-hidden="true">
        <div class="fallback-stripes"></div>

        <!-- Bold typographic date stamp -->
        <div v-if="dateStamp" class="poster-date-stamp mono">
          <span class="stamp-tag">{{ isVoting ? "截止日" : "活动日" }}</span>
          <strong class="stamp-md">{{ dateStamp }}</strong>
        </div>

        <!-- High-contrast astronomical ticket graphic -->
        <svg v-if="isVoting" class="fallback-diagram" viewBox="0 0 280 160" fill="none">
          <circle cx="132" cy="82" r="56" stroke="var(--border-mid)" stroke-width="1" />
          <ellipse cx="132" cy="82" rx="92" ry="34" transform="rotate(-18 132 82)" stroke="var(--text-primary)" stroke-opacity="0.35" stroke-width="1.2" />
          <ellipse cx="132" cy="82" rx="92" ry="34" transform="rotate(18 132 82)" stroke="var(--accent-amber)" stroke-opacity="0.82" stroke-width="1.25" stroke-dasharray="5 4" />
          <line x1="18" y1="82" x2="246" y2="82" stroke="var(--border-subtle)" stroke-width="0.85" />
          <line x1="132" y1="14" x2="132" y2="150" stroke="var(--border-subtle)" stroke-width="0.85" />
          <circle cx="132" cy="82" r="7" fill="var(--accent-amber)" />
          <circle cx="132" cy="82" r="12" stroke="var(--accent-amber)" stroke-opacity="0.5" stroke-width="1" />
          <circle cx="48" cy="105" r="3.5" fill="var(--text-primary)" fill-opacity="0.7" />
          <circle cx="216" cy="59" r="3.5" fill="var(--text-primary)" fill-opacity="0.7" />
        </svg>
        <svg v-else class="fallback-diagram" viewBox="0 0 280 160" fill="none">
          <circle cx="164" cy="76" r="58" stroke="var(--border-mid)" stroke-width="1.1" />
          <circle cx="164" cy="76" r="38" stroke="var(--text-primary)" stroke-opacity="0.4" stroke-width="1.2" stroke-dasharray="4 4" />
          <circle cx="164" cy="76" r="16" stroke="var(--accent-amber)" stroke-opacity="0.8" stroke-width="1.3" />
          <line x1="24" y1="126" x2="164" y2="76" stroke="var(--border-mid)" stroke-width="1" />
          <line x1="24" y1="36" x2="164" y2="76" stroke="var(--border-mid)" stroke-width="1" />
          <circle cx="164" cy="76" r="5.5" fill="var(--accent-amber)" />
        </svg>

        <div class="fallback-caption">
          <span class="fallback-rule"></span>
          <span class="fallback-label">{{ isVoting ? "社团作品比票" : "线下社团活动" }}</span>
        </div>
      </div>

      <div class="status-pills">
        <span class="badge" :class="phaseMeta.badge">
          <span v-if="phase === 'ongoing'" class="pulse-dot"></span>
          {{ phaseMeta.label }}
        </span>
        <span v-if="isVoting" class="badge badge-amber">投票入场券</span>
      </div>
    </div>

    <div class="event-body">
      <!-- Vertical seam ticket punch-out notches (desktop featured ticket) -->
      <span class="seam-notch seam-notch-t" aria-hidden="true"></span>
      <span class="seam-notch seam-notch-b" aria-hidden="true"></span>

      <div v-if="event.tags?.length || pollInfo" class="tag-row">
        <span v-if="pollInfo" class="mini-tag mini-tag-amber">
          {{ pollInfo.mode === "single" ? "单选投票" : `多选 · 最多 ${pollInfo.max_choices || 1} 项` }}
        </span>
        <span v-for="t in event.tags" :key="t" class="mini-tag">{{ t }}</span>
      </div>

      <h3 class="event-title serif">{{ event.title }}</h3>
      <p class="event-summary">
        {{
          event.summary ||
          event.description ||
          (isVoting ? "点击进入查看候选作品并参与比票。" : "点击查看活动详情与时间地点安排。")
        }}
      </p>

      <div class="event-meta">
        <!-- Horizontal stub ticket punch-out notches (vertical card) -->
        <span class="ticket-notch notch-l" aria-hidden="true"></span>
        <span class="ticket-notch notch-r" aria-hidden="true"></span>

        <div class="meta-row">
          <svg class="meta-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.3" />
            <path d="M8 4.8v3.4l2.3 1.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
          </svg>
          <span class="mono">
            {{ isVoting ? `截止 ${formatShortDate(event.end_at)}` : formatShortDate(event.start_at) }}
          </span>
        </div>

        <div class="meta-foot-row">
          <div class="meta-row">
            <svg class="meta-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 14s4.5-4.1 4.5-7.6a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z" stroke="currentColor" stroke-width="1.3" />
              <circle cx="8" cy="6.4" r="1.4" fill="currentColor" />
            </svg>
            <span>{{ event.location || (isVoting ? "线上邀请码比票" : "待公布") }}</span>
          </div>
          <span class="card-cta">
            {{ isVoting ? (phase === "ended" ? "看比票结果 →" : "进入投票 →") : "查看详情 →" }}
          </span>
        </div>
      </div>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { fileUrl, formatShortDate, getTimePhase, parsePbDate } from "../api/pb";

const props = defineProps({
  event: { type: Object, required: true },
  featured: { type: Boolean, default: false },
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

const dateStamp = computed(() => {
  const raw = isVoting.value ? props.event.end_at : props.event.start_at;
  const d = parsePbDate(raw);
  if (!d) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
  })
    .format(d)
    .replace("/", ".");
});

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
  background: var(--bg-surface-inset);
  overflow: hidden;
  border-radius: calc(var(--radius-md) - 1px) calc(var(--radius-md) - 1px) 0 0;
  border-bottom: 1px solid var(--border-subtle);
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
  background: linear-gradient(145deg, var(--bg-surface-sub) 0%, var(--bg-surface-inset) 100%);
}

.fallback-stripes {
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 14px,
    var(--border-subtle) 14px,
    var(--border-subtle) 15px
  );
  opacity: 0.36;
  pointer-events: none;
}

.poster-date-stamp {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  padding: 5px 9px;
  border-radius: 3px;
  background: var(--bg-panel-strong);
  border: 1px solid var(--border-mid);
  border-top: 2px solid var(--accent-amber);
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.15;
}

.stamp-tag {
  font-size: 10px;
  color: var(--text-muted);
  letter-spacing: 0.04em;
}

.stamp-md {
  font-size: 15px;
  color: var(--text-strong);
  letter-spacing: 0.03em;
}

.fallback-diagram {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.fallback-caption {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.fallback-rule {
  width: 16px;
  height: 2px;
  background: var(--accent-amber);
}

.fallback-label {
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
}

.status-pills {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.status-pills .badge {
  background: var(--bg-panel-strong);
  border-color: var(--border-mid);
}

.event-body {
  position: relative;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.seam-notch {
  display: none;
}

.tag-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.mini-tag {
  font-size: 11.5px;
  padding: 2px 7px;
  border-radius: 3px;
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
  font-size: 18px;
  line-height: 1.4;
  color: var(--text-strong);
}

.event-summary {
  margin: 0 0 16px;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.event-meta {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 14px;
  border-top: 1px dashed var(--border-mid);
  font-size: 12.5px;
  color: var(--text-secondary);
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
  z-index: 3;
}

.notch-l {
  left: -28px;
  clip-path: inset(-2px -2px -2px 7px);
}

.notch-r {
  right: -28px;
  clip-path: inset(-2px 7px -2px -2px);
}

.event-card:hover .ticket-notch,
.event-card:hover .seam-notch {
  border-color: var(--border-glow);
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
  color: var(--accent-amber);
  flex-shrink: 0;
}

.card-cta {
  color: var(--text-strong);
  font-weight: 700;
  flex-shrink: 0;
  transition: color var(--transition);
}

.event-card:hover .card-cta {
  color: var(--accent-amber);
}

@media (min-width: 780px) {
  .event-card.is-featured {
    display: grid;
    grid-template-columns: 1.05fr 1.25fr;
  }
  .event-card.is-featured .event-cover {
    aspect-ratio: auto;
    min-height: 244px;
    border-radius: calc(var(--radius-md) - 1px) 0 0 calc(var(--radius-md) - 1px);
    border-bottom: none;
    border-right: 1px dashed var(--border-mid);
  }
  .event-card.is-featured .event-body {
    padding: 24px 28px;
  }
  .event-card.is-featured .event-title {
    font-size: 22px;
    margin-bottom: 10px;
  }
  .event-card.is-featured .event-summary {
    -webkit-line-clamp: 3;
    font-size: 14.5px;
  }
  .event-card.is-featured .ticket-notch {
    display: none;
  }
  .event-card.is-featured .seam-notch {
    display: block;
    position: absolute;
    left: -7.5px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--bg-void);
    border: 1px solid var(--border-subtle);
    pointer-events: none;
    transition: border-color var(--transition), background-color 0.2s ease;
    z-index: 3;
  }
  .event-card.is-featured .seam-notch-t {
    top: -8px;
    clip-path: inset(7px -2px -2px -2px);
  }
  .event-card.is-featured .seam-notch-b {
    bottom: -8px;
    clip-path: inset(-2px -2px 7px -2px);
  }
}
</style>
