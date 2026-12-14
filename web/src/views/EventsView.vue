<template>
  <div class="container">
    <PageBackBar fallback="/" />

    <div class="section-head">
      <div>
        <div class="eyebrow">EVENTS & VOTING</div>
        <h1 class="section-title">社团活动</h1>
      </div>

      <div class="filters-wrap">
        <div class="tabs" role="tablist" aria-label="活动类型筛选">
          <button
            v-for="t in typeTabs"
            :key="t.key"
            type="button"
            class="tab-btn"
            :class="{ active: typeFilter === t.key }"
            @click="setTypeFilter(t.key)"
          >
            {{ t.label }} ({{ typeCounts[t.key] }})
          </button>
        </div>

        <div class="tabs" role="tablist" aria-label="活动状态筛选">
          <button
            v-for="tab in phaseTabs"
            :key="tab.key"
            type="button"
            class="tab-btn"
            :class="{ active: phaseFilter === tab.key }"
            @click="phaseFilter = tab.key"
          >
            {{ tab.label }} ({{ phaseCounts[tab.key] }})
          </button>
        </div>
      </div>
    </div>

    <div v-if="error" class="alert alert-error">
      {{ error }}
      <button class="btn" style="margin-left: 10px; padding: 4px 10px" @click="loadEvents">重试</button>
    </div>

    <div v-if="loading" class="grid-3">
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
    </div>

    <EmptyState
      v-else-if="filteredEvents.length === 0"
      variant="radar"
      code="RADAR SCAN // 0 TARGETS"
      title="该分类下暂无活动"
      description="新一期社团活动与多作品投票比拼正在筹备中，敬请期待。"
    >
      <button
        v-if="typeFilter !== 'all' || phaseFilter !== 'all'"
        type="button"
        class="btn btn-primary"
        @click="resetFilters"
      >
        查看全部活动
      </button>
      <RouterLink to="/about" class="btn">了解科幻协会</RouterLink>
    </EmptyState>

    <div v-else class="grid-3">
      <EventCard v-for="ev in filteredEvents" :key="ev.id" :event="ev" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getTimePhase, pb } from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import EventCard from "../components/EventCard.vue";
import PageBackBar from "../components/PageBackBar.vue";

const route = useRoute();
const router = useRouter();
const loading = ref(true);
const error = ref("");
const items = ref([]);

const typeFilter = ref(
  ["voting", "regular"].includes(String(route.query.type)) ? String(route.query.type) : "all"
);
const phaseFilter = ref("all");

const typeTabs = [
  { key: "all", label: "全部活动" },
  { key: "voting", label: "投票活动" },
  { key: "regular", label: "常规活动" },
];

const phaseTabs = [
  { key: "all", label: "全部状态" },
  { key: "upcoming", label: "即将开始" },
  { key: "ongoing", label: "进行中" },
  { key: "ended", label: "往期回顾" },
];

function isVotingItem(item) {
  return item.event_type === "voting" || Boolean(item.isStandalonePoll);
}

const typeCounts = computed(() => {
  let voting = 0;
  let regular = 0;
  for (const item of items.value) {
    if (isVotingItem(item)) voting++;
    else regular++;
  }
  return { all: items.value.length, voting, regular };
});

const typeMatched = computed(() => {
  if (typeFilter.value === "all") return items.value;
  return items.value.filter((item) =>
    typeFilter.value === "voting" ? isVotingItem(item) : !isVotingItem(item)
  );
});

const phaseCounts = computed(() => {
  const c = { all: typeMatched.value.length, upcoming: 0, ongoing: 0, ended: 0 };
  for (const ev of typeMatched.value) {
    c[getTimePhase(ev.start_at, ev.end_at)]++;
  }
  return c;
});

const filteredEvents = computed(() => {
  if (phaseFilter.value === "all") return typeMatched.value;
  return typeMatched.value.filter(
    (ev) => getTimePhase(ev.start_at, ev.end_at) === phaseFilter.value
  );
});

function setTypeFilter(next) {
  typeFilter.value = next;
  router.replace({ query: next === "all" ? {} : { type: next } });
}

function resetFilters() {
  setTypeFilter("all");
  phaseFilter.value = "all";
}

async function loadEvents() {
  loading.value = true;
  error.value = "";
  try {
    const [evList, pollList] = await Promise.all([
      pb.collection("events").getFullList({ expand: "linked_poll", sort: "-start_at" }),
      pb.collection("polls").getFullList({ sort: "-start_at" }).catch(() => []),
    ]);

    const linkedIds = new Set(evList.map((e) => e.linked_poll).filter(Boolean));
    const standalonePolls = pollList
      .filter((p) => !linkedIds.has(p.id))
      .map((p) => ({
        ...p,
        event_type: "voting",
        isStandalonePoll: true,
        summary: p.description,
      }));

    items.value = [...evList, ...standalonePolls].sort((a, b) =>
      String(b.start_at || "").localeCompare(String(a.start_at || ""))
    );
  } catch (_) {
    error.value = "加载活动列表失败，请稍后重试。";
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.query.type,
  (val) => {
    typeFilter.value = ["voting", "regular"].includes(String(val)) ? String(val) : "all";
  }
);

onMounted(loadEvents);
</script>

<style scoped>
.filters-wrap {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
