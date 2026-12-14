<template>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink to="/" class="brand" @click="menuOpen = false">
        <span class="brand-mark">
          <img src="/club-badge.png" alt="湖北工业大学科幻协会团徽" class="brand-badge-img" />
        </span>
        <span class="brand-text">
          <span class="brand-name">湖工大科幻协会</span>
          <span class="brand-sub mono">HBUT · SCI-FI LAB</span>
        </span>
      </RouterLink>

      <nav class="nav-desktop" aria-label="主导航">
        <RouterLink to="/" class="nav-link" exact-active-class="active">观测站首页</RouterLink>
        <RouterLink to="/events" class="nav-link" active-class="active">社团活动</RouterLink>
        <RouterLink to="/reviews" class="nav-link" active-class="active">作品评鉴</RouterLink>
        <RouterLink to="/zine" class="nav-link" active-class="active">
          <span>社刊</span>
          <svg
            v-if="!siteSettings.zine_public"
            class="nav-lock-ico"
            viewBox="0 0 16 16"
            width="12"
            height="12"
            fill="none"
            aria-label="暂未对外开放"
          >
            <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.4" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" stroke-width="1.4" />
          </svg>
        </RouterLink>
        <RouterLink to="/about" class="nav-link" active-class="active">关于协会</RouterLink>
        <RouterLink v-if="isStaff" to="/admin" class="nav-link nav-admin" active-class="active">
          管理后台
        </RouterLink>
      </nav>

      <div class="header-actions">
        <button
          type="button"
          class="theme-toggle"
          :aria-pressed="isLight"
          :aria-label="isLight ? '切换为深空黑夜模式' : '切换为暖白书刊白天模式'"
          :title="isLight ? '当前：白昼书刊 · 点击切换黑夜' : '当前：深空黑夜 · 点击切换白昼'"
          @click="toggleTheme"
        >
          <!-- Sun icon shown in dark mode (click to enter daytime) -->
          <svg
            v-if="!isLight"
            class="theme-icon"
            viewBox="0 0 20 20"
            width="16"
            height="16"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="3.6" stroke="currentColor" stroke-width="1.6" />
            <path
              d="M10 2.2v1.8M10 16v1.8M2.2 10H4M16 10h1.8M4.5 4.5l1.3 1.3M14.2 14.2l1.3 1.3M15.5 4.5l-1.3 1.3M5.8 14.2l-1.3 1.3"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
          <!-- Moon icon shown in light mode (click to return to dark night) -->
          <svg
            v-else
            class="theme-icon"
            viewBox="0 0 20 20"
            width="16"
            height="16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M15.8 12.6A6.5 6.5 0 0 1 7.4 4.2a6.6 6.6 0 1 0 8.4 8.4Z"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
          </svg>
          <span class="theme-label">{{ isLight ? "黑夜" : "白昼" }}</span>
        </button>

        <RouterLink v-if="isStaff" to="/me" class="user-chip" @click="menuOpen = false">
          <span class="user-dot pulse-dot dot-green"></span>
          <span class="user-name">{{ currentUser?.name || currentUser?.email || "管理层" }}</span>
        </RouterLink>

        <button
          class="menu-toggle"
          type="button"
          :aria-expanded="menuOpen"
          aria-label="切换导航菜单"
          @click="menuOpen = !menuOpen"
        >
          <span :class="{ 'line-open-1': menuOpen }"></span>
          <span :class="{ 'line-open-2': menuOpen }"></span>
          <span :class="{ 'line-open-3': menuOpen }"></span>
        </button>
      </div>
    </div>

    <div class="header-glow-line" aria-hidden="true"></div>

    <Teleport to="body">
      <div v-if="menuOpen" class="mobile-backdrop" @click="menuOpen = false"></div>
      <Transition name="drawer-slide">
        <div v-if="menuOpen" class="nav-mobile">
          <div class="container nav-mobile-inner">
            <RouterLink to="/" class="mobile-link" @click="menuOpen = false">观测站首页</RouterLink>
            <RouterLink to="/events" class="mobile-link" @click="menuOpen = false">社团活动</RouterLink>
            <RouterLink to="/reviews" class="mobile-link" @click="menuOpen = false">作品评鉴</RouterLink>
            <RouterLink to="/zine" class="mobile-link" @click="menuOpen = false">
              <span>社刊</span>
              <span v-if="!siteSettings.zine_public" class="badge badge-amber" style="margin-left: 8px; font-size: 11px">
                未开放
              </span>
            </RouterLink>
            <RouterLink to="/about" class="mobile-link" @click="menuOpen = false">关于协会</RouterLink>
            <RouterLink to="/privacy" class="mobile-link" @click="menuOpen = false">隐私说明</RouterLink>
            <RouterLink v-if="isStaff" to="/me" class="mobile-link mobile-user" @click="menuOpen = false">
              账号与改密（{{ currentUser?.name || "管理层" }}）
            </RouterLink>
            <RouterLink v-if="isStaff" to="/admin" class="mobile-link mobile-admin" @click="menuOpen = false">
              社团管理后台
            </RouterLink>

            <button type="button" class="mobile-theme-row" @click="toggleTheme">
              <span>界面主题</span>
              <span class="badge badge-cyan">{{ isLight ? "白昼书刊 → 切换黑夜" : "深空黑夜 → 切换白昼" }}</span>
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </header>
</template>

<script setup>
import { computed, ref } from "vue";
import { currentUser, isStaffUser, siteSettings } from "../api/pb";
import { useTheme } from "../composables/useTheme";

const { isLight, toggleTheme } = useTheme();
const menuOpen = ref(false);
const isStaff = computed(() => isStaffUser(currentUser.value));

const statusDotClass = computed(() => {
  const s = currentUser.value?.status;
  if (s === "approved") return "dot-green";
  if (s === "rejected" || s === "banned") return "dot-red";
  return "dot-amber";
});
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--header-h);
  background: var(--bg-header);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  transition: background-color 0.24s ease;
}

.header-glow-line {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(77, 232, 255, 0.28) 28%,
    rgba(245, 165, 36, 0.2) 72%,
    transparent 100%
  );
  pointer-events: none;
}

:root[data-theme="light"] .header-glow-line {
  background: var(--border-subtle);
}

.header-inner {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: var(--text-primary);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid rgba(77, 232, 255, 0.45);
  box-shadow: 0 0 14px rgba(77, 232, 255, 0.28);
  flex-shrink: 0;
  transition: border-color var(--transition), box-shadow var(--transition);
}

:root[data-theme="light"] .brand-mark {
  border-color: var(--border-mid);
  box-shadow: 0 2px 6px rgba(48, 38, 24, 0.08);
}

.brand-badge-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  min-width: 0;
}

.brand-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.brand-sub {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--accent-cyan);
  margin-top: 2px;
  white-space: nowrap;
}

.nav-desktop {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 600;
  transition: all var(--transition);
}

.nav-lock-ico {
  color: var(--accent-amber);
  opacity: 0.85;
}

.nav-link:hover {
  color: var(--text-primary);
  background: var(--bg-ghost-hover);
}

.nav-link.active {
  color: var(--accent-cyan);
  background: var(--accent-cyan-dim);
}

.nav-link.active::after {
  content: "";
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 2px;
  height: 2px;
  border-radius: 2px;
  background: var(--accent-cyan);
  box-shadow: 0 0 8px var(--accent-cyan);
}

:root[data-theme="light"] .nav-link.active::after {
  box-shadow: none;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--border-mid);
  background: var(--bg-chip);
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition);
  white-space: nowrap;
}

.theme-toggle:hover {
  border-color: var(--border-glow);
  color: var(--accent-cyan);
  background: var(--bg-btn-hover);
}

.theme-icon {
  flex-shrink: 0;
  color: var(--accent-amber);
  transition: transform 0.25s ease;
}

:root[data-theme="light"] .theme-icon {
  color: var(--accent-cyan);
}

.theme-toggle:hover .theme-icon {
  transform: rotate(16deg);
}

.btn-sm {
  padding: 7px 14px;
  font-size: 13px;
}

.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid var(--border-mid);
  background: var(--bg-chip);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  max-width: 175px;
  transition: border-color var(--transition), box-shadow var(--transition), background-color var(--transition);
}

.user-chip:hover {
  border-color: var(--border-glow);
  box-shadow: 0 0 16px rgba(77, 232, 255, 0.15);
}

:root[data-theme="light"] .user-chip:hover {
  box-shadow: 0 2px 8px rgba(48, 38, 24, 0.08);
}

.user-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-dot {
  flex-shrink: 0;
}

.dot-green {
  color: var(--accent-green);
}

.dot-amber {
  color: var(--accent-amber);
}

.dot-red {
  color: var(--accent-red);
}

.menu-toggle {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 4.5px;
  width: 38px;
  height: 38px;
  padding: 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-btn);
  cursor: pointer;
}

.menu-toggle span {
  display: block;
  height: 2px;
  background: var(--text-primary);
  border-radius: 2px;
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.line-open-1 {
  transform: translateY(6.5px) rotate(45deg);
}
.line-open-2 {
  opacity: 0;
}
.line-open-3 {
  transform: translateY(-6.5px) rotate(-45deg);
}

.mobile-backdrop {
  position: fixed;
  inset: var(--header-h) 0 0 0;
  background: var(--bg-backdrop);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  z-index: 44;
}

.nav-mobile {
  position: fixed;
  top: var(--header-h);
  left: 0;
  right: 0;
  z-index: 45;
  background: var(--bg-mobile-drawer);
  border-bottom: 1px solid var(--border-mid);
  box-shadow: var(--modal-shadow);
  padding: 12px 0 18px;
  max-height: calc(100vh - var(--header-h));
  overflow-y: auto;
}

.nav-mobile-inner {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mobile-link {
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 15px;
  font-weight: 600;
}

.mobile-link.router-link-exact-active {
  background: var(--accent-cyan-dim);
  color: var(--accent-cyan);
}

.mobile-user {
  margin-top: 6px;
  border-top: 1px solid var(--border-subtle);
  padding-top: 14px;
  color: var(--accent-cyan);
}

.nav-admin {
  color: var(--accent-amber);
}

.mobile-admin {
  color: var(--accent-amber);
}

.mobile-theme-row {
  margin-top: 8px;
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface-sub);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
}

.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.drawer-slide-enter-from,
.drawer-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (min-width: 781px) {
  .nav-mobile,
  .mobile-backdrop {
    display: none;
  }
}

@media (max-width: 960px) {
  .theme-label {
    display: none;
  }
  .theme-toggle {
    width: 36px;
    padding: 0;
  }
}

@media (max-width: 780px) {
  .nav-desktop {
    display: none;
  }
  .menu-toggle {
    display: flex;
  }
}

@media (max-width: 480px) {
  .header-inner {
    gap: 8px;
  }
  .brand {
    gap: 8px;
  }
  .brand-mark {
    width: 32px;
    height: 32px;
  }
  .brand-name {
    font-size: 14px;
    letter-spacing: 0.01em;
  }
  .brand-sub {
    font-size: 9px;
    letter-spacing: 0.08em;
  }
  .header-actions {
    gap: 6px;
  }
  .theme-toggle {
    width: 34px;
    height: 34px;
  }
  .btn-sm {
    padding: 6px 10px;
    font-size: 12px;
  }
  .menu-toggle {
    width: 34px;
    height: 34px;
    padding: 7px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .brand-orbit {
    animation: none;
  }
}
</style>
