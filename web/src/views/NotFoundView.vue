<template>
  <div class="container lost-wrap">
    <div class="panel lost-card">
      <div class="lost-art" aria-hidden="true">
        <svg viewBox="0 0 140 72" width="140" height="72" fill="none">
          <circle cx="70" cy="36" r="26" stroke="var(--border-mid)" stroke-width="1" />
          <ellipse cx="70" cy="36" rx="54" ry="16" transform="rotate(-14 70 36)" stroke="var(--accent-cyan)" stroke-opacity="0.6" stroke-width="1" stroke-dasharray="4 4" />
          <line x1="10" y1="36" x2="130" y2="36" stroke="var(--border-subtle)" stroke-width="0.75" />
          <circle cx="116" cy="24" r="3" fill="var(--accent-amber)" />
          <circle cx="70" cy="36" r="2.5" fill="var(--text-muted)" />
        </svg>
      </div>
      <div class="lost-code mono">404</div>
      <h1 class="serif">页面不存在</h1>
      <p>你访问的链接可能已失效或输入有误。</p>
      <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.lost-wrap {
  max-width: 540px;
  padding-top: 28px;
}

.lost-card {
  text-align: center;
  padding: 46px 28px;
}

.lost-art {
  display: flex;
  justify-content: center;
  margin-bottom: 12px;
}

.lost-code {
  font-size: 62px;
  font-weight: 700;
  line-height: 1;
  margin-bottom: 12px;
  color: var(--accent-cyan);
  letter-spacing: 0.04em;
}

.lost-card h1 {
  margin: 0 0 10px;
  font-size: 24px;
  color: var(--text-strong);
}

.lost-card p {
  margin: 0 0 24px;
  color: var(--text-secondary);
}
</style>
