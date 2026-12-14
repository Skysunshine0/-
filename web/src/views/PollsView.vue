<template>
  <div class="container">
    <PageBackBar fallback="/events" parent-to="/events" parent-label="社团活动" />

    <div class="section-head">
      <div>
        <div class="eyebrow">VOTING ACTIVITIES</div>
        <h1 class="section-title">投票类活动</h1>
      </div>

      <div class="tabs" role="tablist" aria-label="投票状态筛选">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }} ({{ counts[tab.key] }})
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-error">
      {{ error }}
      <button class="btn" style="margin-left: 10px; padding: 4px 10px" @click="loadPolls">重试</button>
    </div>

    <div v-if="loading" class="grid-3">
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
    </div>

    <EmptyState
      v-else-if="filteredItems.length === 0"
      variant="orbit"
      code="VOTING DECK // EMPTY"
      title="当前暂无投票活动"
      description="作品投票已并入社团活动栏目，新一期多作品比票活动正在筹备中。"
    >
      <RouterLink to="/events" class="btn btn-primary">浏览全部社团活动 →</RouterLink>
    </EmptyState>

    <div v-else class="grid-3">
      <EventCard v-for="item in filteredItems" :key="item.id" :event="item" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { getTimePhase, pb } from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import EventCard from "../components/EventCard.vue";
import PageBackBar from "../components/PageBackBar.vue";

const loading = ref(true);
const error = ref("");
const items = ref([]);
const activeTab = ref("all");

const tabs = [
  { key: "all", label: "全部" },
  { key: "ongoing", label: "进行中" },
  { key: "upcoming", label: "未开始" },
  { key: "ended", label: "已截止" },
];

const counts = computed(() => {
  const c = { all: items.value.length, ongoing: 0, upcoming: 0, ended: 0 };
  for (const p of items.value) {
    c[getTimePhase(p.start_at, p.end_at)]++;
  }
  return c;
});

const filteredItems = computed(() => {
  if (activeTab.value === "all") return items.value;
  return items.value.filter((p) => getTimePhase(p.start_at, p.end_at) === activeTab.value);
});

async function loadPolls() {
  loading.value = true;
  error.value = "";
  try {
    const [votingEvents, pollList] = await Promise.all([
      pb.collection("events").getFullList({
        filter: 'event_type = "voting"',
        expand: "linked_poll",
        sort: "-start_at",
      }),
      pb.collection("polls").getFullList({ sort: "-start_at" }).catch(() => []),
    ]);

    const linkedIds = new Set(votingEvents.map((e) => e.linked_poll).filter(Boolean));
    const standalonePolls = pollList
      .filter((p) => !linkedIds.has(p.id))
      .map((p) => ({
        ...p,
        event_type: "voting",
        isStandalonePoll: true,
        summary: p.description,
      }));

    items.value = [...votingEvents, ...standalonePolls].sort((a, b) =>
      String(b.start_at || "").localeCompare(String(a.start_at || ""))
    );
  } catch (_) {
    error.value = "加载投票活动失败，请稍后重试。";
  } finally {
    loading.value = false;
  }
}

onMounted(loadPolls);
</script>
