<template>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand-block">
        <div class="footer-brand">高校科幻协会</div>
        <div class="footer-note">
          学生科幻社团公开站点 · 活动预告、作品评鉴与电子社刊
        </div>
      </div>

      <nav class="footer-links" aria-label="页脚导航">
        <RouterLink to="/events">社团活动</RouterLink>
        <RouterLink to="/events?type=voting">投票活动</RouterLink>
        <RouterLink to="/reviews">作品评鉴</RouterLink>
        <RouterLink to="/zine">社刊</RouterLink>
        <RouterLink to="/about">关于协会</RouterLink>
        <RouterLink to="/privacy">隐私说明</RouterLink>
        <RouterLink v-if="isStaff" to="/admin">管理后台</RouterLink>
      </nav>
    </div>

    <div class="container footer-bottom mono">
      <div class="footer-copy">© {{ year }} SCI-FI CLUB · 高校科幻协会</div>
    </div>
  </footer>
</template>

<script setup>
import { computed } from "vue";
import { currentUser, isStaffUser } from "../api/pb";

const year = new Date().getFullYear();
const isStaff = computed(() => isStaffUser(currentUser.value));
</script>

<style scoped>
.site-footer {
  position: relative;
  border-top: 1px solid var(--border-mid);
  background: var(--bg-footer);
  padding: 36px 0 28px;
  font-size: 13px;
  color: var(--text-muted);
  transition: background-color 0.2s ease;
}

.footer-inner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.footer-brand {
  font-family: var(--font-display);
  color: var(--text-strong);
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.01em;
  margin-bottom: 5px;
}

.footer-coord {
  margin-top: 8px;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.footer-links {
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
  padding-top: 2px;
}

.footer-links a {
  color: var(--text-secondary);
  font-weight: 500;
}

.footer-links a:hover {
  color: var(--accent-cyan);
}

.footer-bottom {
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  font-size: 12px;
}

.footer-copy {
  color: var(--text-muted);
}
</style>
