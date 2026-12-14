<template>
  <div class="back-bar">
    <div class="back-left">
      <button type="button" class="back-pill" @click="goBack">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
          <path
            d="M10.5 3.5 6 8l4.5 4.5"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ label }}</span>
      </button>

      <nav v-if="parentTo || (showHome && fallback !== '/')" class="back-crumbs mono" aria-label="快捷路径">
        <RouterLink v-if="showHome && fallback !== '/'" to="/" class="crumb-link">首页</RouterLink>
        <template v-if="parentTo">
          <span v-if="showHome && fallback !== '/'" class="crumb-sep">/</span>
          <RouterLink :to="parentTo" class="crumb-link">{{ parentLabel || "上级栏目" }}</RouterLink>
        </template>
      </nav>
    </div>

    <div v-if="$slots.default" class="back-right">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { useRouter } from "vue-router";

const props = defineProps({
  fallback: { type: String, default: "/" },
  label: { type: String, default: "返回上一页" },
  parentTo: { type: String, default: "" },
  parentLabel: { type: String, default: "" },
  showHome: { type: Boolean, default: true },
});

const router = useRouter();

function goBack() {
  if (window.history.state?.back) {
    router.back();
  } else {
    router.push(props.fallback);
  }
}
</script>

<style scoped>
.back-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.back-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.back-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px 6px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-panel);
  backdrop-filter: blur(10px);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition);
}

.back-pill:hover {
  border-color: var(--border-glow);
  color: var(--accent-cyan);
  background: var(--accent-cyan-dim);
  transform: translateX(-2px);
}

.back-crumbs {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--text-muted);
}

.crumb-link {
  color: var(--text-muted);
}

.crumb-link:hover {
  color: var(--accent-cyan);
}

.crumb-sep {
  opacity: 0.45;
}

.back-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
