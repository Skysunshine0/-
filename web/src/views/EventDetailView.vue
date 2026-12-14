<template>
  <div class="container detail-wrap">
    <PageBackBar fallback="/events" parent-to="/events" parent-label="社团活动" />

    <div v-if="loading" class="skeleton-card" style="height: 360px"></div>

    <EmptyState
      v-else-if="error"
      variant="orbit"
      code="EVENT // 404"
      title="无法查看此活动"
      :description="error"
    >
      <RouterLink to="/events" class="btn btn-primary">返回社团活动</RouterLink>
    </EmptyState>

    <article v-else-if="event" class="panel hud-frame detail-card">
      <div v-if="coverSrc" class="detail-cover">
        <img :src="coverSrc" :alt="event.title" />
      </div>

      <div class="detail-body">
        <div class="detail-badges">
          <span class="badge" :class="phaseMeta.badge">
            <span v-if="phase === 'ongoing'" class="pulse-dot"></span>
            {{ phaseMeta.label }}
          </span>
          <span v-if="isVotingEvent" class="badge badge-amber">投票活动</span>
          <span v-for="t in event.tags || []" :key="t" class="badge badge-cyan">{{ t }}</span>
        </div>

        <h1 class="detail-title">{{ event.title }}</h1>
        <p v-if="event.summary" class="detail-summary">{{ event.summary }}</p>

        <div class="info-grid">
          <div class="info-item">
            <span class="info-label mono">
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4" />
                <path d="M8 4.8v3.4l2.2 1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
              </svg>
              START // 开始时间
            </span>
            <span class="info-val mono">{{ formatDateTime(event.start_at) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label mono">
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4" />
                <path d="M8 4.8v3.4l2.2 1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
              </svg>
              END // 结束时间
            </span>
            <span class="info-val mono">{{ formatDateTime(event.end_at) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label mono">
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
                <path d="M8 14s4.5-4.1 4.5-7.6a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z" stroke="currentColor" stroke-width="1.4" />
                <circle cx="8" cy="6.4" r="1.5" fill="currentColor" />
              </svg>
              LOCATION // 活动形式与地点
            </span>
            <span class="info-val">{{ event.location || (isVotingEvent ? "线上多作品投票比票" : "待公布") }}</span>
          </div>
        </div>

        <template v-if="hasRichContent">
          <div class="detail-divider"></div>
          <div class="prose" v-html="safeContent"></div>
        </template>

        <!-- Embedded Multi-Work Voting & Leaderboard -->
        <div v-if="isVotingEvent && event.linked_poll" class="embedded-voting">
          <div class="detail-divider"></div>
          <EventVotingPanel :poll-id="event.linked_poll" :embedded="true" />
        </div>
      </div>
    </article>
  </div>
</template>

<script setup>
import DOMPurify from "dompurify";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { fileUrl, formatDateTime, getTimePhase, pb } from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import EventVotingPanel from "../components/EventVotingPanel.vue";
import PageBackBar from "../components/PageBackBar.vue";

const route = useRoute();
const loading = ref(true);
const error = ref("");
const event = ref(null);

const isVotingEvent = computed(() => event.value?.event_type === "voting");
const coverSrc = computed(() => (event.value ? fileUrl(event.value, event.value.cover) : ""));
const phase = computed(() =>
  event.value ? getTimePhase(event.value.start_at, event.value.end_at) : "ended"
);

const phaseMeta = computed(() => {
  if (phase.value === "ongoing") return { label: "进行中", badge: "badge-green" };
  if (phase.value === "upcoming") return { label: "即将开始", badge: "badge-cyan" };
  return { label: "往期回顾", badge: "badge-muted" };
});

const hasRichContent = computed(() => {
  const plain = String(event.value?.content || "").replace(/<[^>]+>/g, "").trim();
  return plain.length > 0;
});

const safeContent = computed(() =>
  DOMPurify.sanitize(event.value?.content || "<p>暂无详细介绍。</p>")
);

onMounted(async () => {
  try {
    event.value = await pb.collection("events").getOne(route.params.id, {
      expand: "linked_poll",
    });
  } catch (err) {
    if (err?.status === 404) {
      error.value = "该活动不存在或尚未公开发布。";
    } else {
      error.value = "加载活动详情失败，请稍后再试。";
    }
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.detail-wrap {
  max-width: 960px;
}

.detail-card {
  overflow: visible;
}

.detail-cover {
  max-height: 380px;
  overflow: hidden;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  border-bottom: 1px solid var(--border-subtle);
}

.detail-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-body {
  padding: clamp(22px, 4vw, 38px);
}

.detail-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.detail-title {
  margin: 0 0 12px;
  font-size: clamp(22px, 3.5vw, 32px);
  line-height: 1.3;
}

.detail-summary {
  margin: 0 0 22px;
  color: var(--text-secondary);
  font-size: 15.5px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.info-item {
  padding: 13px 15px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.info-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--accent-cyan);
  letter-spacing: 0.08em;
}

.info-val {
  font-size: 14px;
  font-weight: 600;
}

.detail-divider {
  height: 1px;
  background: var(--border-subtle);
  margin: 26px 0;
}

@media (max-width: 680px) {
  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>
