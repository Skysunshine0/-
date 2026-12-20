<template>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink to="/" class="brand" @click="menuOpen = false">
        <span class="brand-mark">
          <img src="/favicon.svg" alt="高校科幻协会徽标" class="brand-badge-img" />
        </span>
        <span class="brand-text">
          <span class="brand-name">高校科幻协会</span>
        </span>
      </RouterLink>

      <nav class="nav-desktop" aria-label="主导航">
        <RouterLink to="/" class="nav-link" exact-active-class="active">首页</RouterLink>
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

      <div class="header-actions" :class="{ 'has-staff': isStaff }">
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

    <div class="header-rule" aria-hidden="true"></div>

    <Teleport to="body">
      <div v-if="menuOpen" class="mobile-backdrop" @click="menuOpen = false"></div>
      <Transition name="drawer-slide">
        <div v-if="menuOpen" class="nav-mobile">
          <div class="container nav-mobile-inner">
            <RouterLink to="/" class="mobile-link" @click="menuOpen = false">首页</RouterLink>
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
          </div>
        </div>
      </Transition>
    </Teleport>
  </header>
</template>

<script setup>
import { computed, ref } from "vue";
import { currentUser, isStaffUser, siteSettings } from "../api/pb";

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
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: background-color 0.2s ease;
}

.header-rule {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--border-subtle);
  pointer-events: none;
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
  gap: 10px;
  color: var(--text-strong);
  min-width: 0;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--border-mid);
  flex-shrink: 0;
  transition: border-color var(--transition);
}

.brand:hover .brand-mark {
  border-color: var(--border-glow);
}

.brand-badge-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  min-width: 0;
}

.brand-name {
  font-family: var(--font-display);
  font-size: 15.5px;
  font-weight: 800;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.nav-desktop {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 13px;
  border-radius: 1px;
  color: var(--text-secondary);
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  transition: color var(--transition);
}

.nav-lock-ico {
  color: var(--accent-amber);
  opacity: 0.9;
}

.nav-link:hover {
  color: var(--text-strong);
  background: transparent;
}

.nav-link.active {
  color: var(--text-strong);
  background: transparent;
}

.nav-link.active::after {
  content: "";
  position: absolute;
  left: 13px;
  right: 13px;
  bottom: 0;
  height: 2px;
  background: var(--accent-amber);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-sm {
  padding: 7px 14px;
  font-size: 13px;
}

.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-mid);
  background: var(--bg-chip);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  max-width: 175px;
  transition: border-color var(--transition), background-color var(--transition);
}

.user-chip:hover {
  border-color: var(--border-glow);
  background: var(--bg-btn-hover);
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
  .mobile-backdrop,
  .header-actions:not(.has-staff) {
    display: none;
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
  .header-actions {
    gap: 6px;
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
