<template>
  <footer class="site-footer">
    <div class="footer-glow" aria-hidden="true"></div>
    <div class="container footer-inner">
      <div class="footer-brand-block">
        <div class="footer-brand">湖北工业大学科幻协会 · 星海观测站</div>
        <div class="footer-note">
          非营利学生兴趣社团站点 · 科幻作品票选与社团活动预览
        </div>
        <div class="footer-coord mono">
          STATION COORD // 30.48°N 114.31°E · WUHAN NANHU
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
      <div class="footer-copy">© {{ year }} HBUT SCI-FI ASSOCIATION · 湖北工业大学科幻协会</div>
      <div class="footer-beian">
        <a
          href="https://beian.miit.gov.cn/"
          target="_blank"
          rel="noopener noreferrer"
          class="beian-link"
        >
          鄂ICP备2026072725号
        </a>
      </div>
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
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-footer);
  backdrop-filter: blur(12px);
  padding: 32px 0 24px;
  font-size: 13px;
  color: var(--text-muted);
  transition: background-color 0.24s ease;
}

.footer-glow {
  position: absolute;
  top: -1px;
  left: 15%;
  right: 15%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(77, 232, 255, 0.35), transparent);
}

:root[data-theme="light"] .footer-glow {
  background: linear-gradient(90deg, transparent, rgba(15, 107, 120, 0.22), transparent);
}

.footer-inner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.footer-brand {
  color: var(--text-primary);
  font-size: 14.5px;
  font-weight: 700;
  margin-bottom: 4px;
}

.footer-coord {
  margin-top: 8px;
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--accent-cyan);
  opacity: 0.78;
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

.footer-beian {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}

.beian-link {
  color: var(--text-secondary);
  font-weight: 500;
  letter-spacing: 0.04em;
}

.beian-link:hover {
  color: var(--accent-cyan);
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
