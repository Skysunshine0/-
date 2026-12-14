<template>
  <div class="container admin-wrap">
    <PageBackBar fallback="/" />
    <div v-if="checking" class="skeleton-card" style="height: 260px"></div>

    <EmptyState
      v-else-if="!isStaff"
      variant="lock"
      code="ADMIN CONSOLE // 403"
      title="需要管理层权限"
      description="社团管理后台仅限协会管理员与干事登录访问。"
    >
      <RouterLink to="/admin/login" class="btn btn-primary">前往管理层登录</RouterLink>
      <RouterLink to="/" class="btn">返回观测站首页</RouterLink>
    </EmptyState>

    <div v-else class="admin-shell">
      <!-- Header -->
      <section class="panel hud-frame admin-head">
        <div>
          <div class="eyebrow">COMMAND CENTER // 中文管理台</div>
          <div class="head-title-row">
            <h1 class="section-title" style="margin-top: 4px">社团管理后台</h1>
            <span class="badge" :class="isAdmin ? 'badge-amber' : 'badge-cyan'">
              {{ isAdmin ? "超级管理员" : "协会干事" }}
            </span>
          </div>
          <p class="head-sub">
            一站式发布常规活动与邀请码投票活动、维护作品评鉴档案、编排协会社刊以及完成社团换届账号交接。
          </p>
        </div>

        <RouterLink to="/me" class="btn btn-sm">账号与改密</RouterLink>
      </section>

      <!-- Overview Cards -->
      <section class="stats-grid">
        <div class="panel stat-card">
          <span class="stat-k">已发布活动</span>
          <strong class="stat-v mono">{{ overview.events }}</strong>
        </div>
        <div class="panel stat-card">
          <span class="stat-k">作品投票</span>
          <strong class="stat-v mono">{{ overview.polls }}</strong>
        </div>
        <div class="panel stat-card">
          <span class="stat-k">作品评鉴</span>
          <strong class="stat-v mono">{{ overview.works }}</strong>
        </div>
        <div class="panel stat-card">
          <span class="stat-k">协会社刊</span>
          <strong class="stat-v mono">{{ overview.zines }}</strong>
        </div>
        <div class="panel stat-card stat-highlight">
          <span class="stat-k">在任管理层</span>
          <strong class="stat-v mono">{{ overview.staffCount }}</strong>
        </div>
      </section>

      <!-- Navigation Tabs -->
      <div class="admin-tabs-wrap">
        <div class="tabs" role="tablist" aria-label="后台功能模块">
          <button
            v-for="tab in visibleTabs"
            :key="tab.key"
            type="button"
            class="tab-btn"
            :class="{ active: activeTab === tab.key }"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Active Tab Panel -->
      <AdminEventsTab v-if="activeTab === 'events'" @changed="loadOverview" />
      <AdminWorksTab v-else-if="activeTab === 'works'" @changed="loadOverview" />
      <AdminZineTab v-else-if="activeTab === 'zine'" @changed="loadOverview" />
      <AdminUsersTab v-else-if="activeTab === 'users'" @changed="loadOverview" />
      <AdminCollegesTab v-else-if="activeTab === 'colleges' && isAdmin" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { currentUser, isAdminUser, isStaffUser, pb, refreshAuth } from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import PageBackBar from "../components/PageBackBar.vue";
import AdminCollegesTab from "../components/admin/AdminCollegesTab.vue";
import AdminEventsTab from "../components/admin/AdminEventsTab.vue";
import AdminUsersTab from "../components/admin/AdminUsersTab.vue";
import AdminWorksTab from "../components/admin/AdminWorksTab.vue";
import AdminZineTab from "../components/admin/AdminZineTab.vue";

const checking = ref(true);
const activeTab = ref("events");
const overview = ref({
  staffCount: 0,
  events: 0,
  polls: 0,
  works: 0,
  zines: 0,
});

const isStaff = computed(() => isStaffUser(currentUser.value));
const isAdmin = computed(() => isAdminUser(currentUser.value));

const visibleTabs = computed(() => {
  const base = [
    { key: "events", label: "活动与邀请码投票" },
    { key: "works", label: "作品评鉴" },
    { key: "zine", label: "社刊管理" },
    { key: "users", label: "管理层与换届" },
  ];
  if (isAdmin.value) {
    base.push({ key: "colleges", label: "学院管理" });
  }
  return base;
});

async function loadOverview() {
  if (!isStaff.value) return;
  try {
    const [staffRes, statRes] = await Promise.all([
      pb.collection("users").getList(1, 1, {
        filter: 'status = "approved" && (role = "admin" || role = "officer")',
      }),
      pb.send("/api/sf/stats", { method: "GET" }),
    ]);
    overview.value = {
      staffCount: staffRes.totalItems || 0,
      events: statRes.events || 0,
      polls: statRes.polls || 0,
      works: statRes.works || 0,
      zines: statRes.zines || 0,
    };
  } catch (_) {}
}

onMounted(async () => {
  await refreshAuth();
  checking.value = false;
  await loadOverview();
});
</script>

<style scoped>
.admin-wrap {
  max-width: 1080px;
}

.admin-head {
  padding: 22px 26px;
  margin-bottom: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  border-color: var(--border-accent-soft);
}

.head-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.head-sub {
  margin: 6px 0 0;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
}

.stat-card {
  padding: 16px 18px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.stat-highlight {
  border-color: var(--border-accent-soft);
  background: var(--accent-cyan-dim);
}

.stat-k {
  font-size: 13px;
  color: var(--text-secondary);
}

.stat-v {
  font-size: 26px;
  color: var(--text-primary);
}

.stat-highlight .stat-v {
  color: var(--accent-cyan);
}

.admin-tabs-wrap {
  margin-bottom: 20px;
}

.btn-sm {
  padding: 7px 14px;
  font-size: 13px;
}

@media (max-width: 780px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
