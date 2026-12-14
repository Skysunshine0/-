<template>
  <div class="container lost-wrap">
    <div class="panel hud-frame lost-card">
      <div class="lost-art" aria-hidden="true">
        <svg viewBox="0 0 120 80" width="120" height="80" fill="none">
          <circle cx="60" cy="40" r="28" stroke="var(--accent-cyan)" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 4" />
          <path d="M22 54 Q60 12 98 30" stroke="var(--accent-amber)" stroke-width="1.6" stroke-dasharray="6 4" />
          <circle cx="60" cy="40" r="5" fill="var(--accent-cyan)" />
          <path d="M52 32l16 16M68 32L52 48" stroke="var(--accent-red)" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </div>
      <div class="lost-code mono">404</div>
      <div class="eyebrow" style="justify-content: center">SIGNAL LOST // SECTOR NOT FOUND</div>
      <h1>深空信号中断</h1>
      <p>你访问的坐标不在当前星图内，可能已被虫洞吞噬或链接输入有误。</p>
      <RouterLink to="/" class="btn btn-primary">返回星海观测站首页</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.lost-wrap {
  max-width: 560px;
  padding-top: 28px;
}

.lost-card {
  text-align: center;
  padding: 46px 28px;
}

.lost-art {
  display: flex;
  justify-content: center;
  margin-bottom: 10px;
}

.lost-code {
  font-size: 68px;
  font-weight: 800;
  line-height: 1;
  margin-bottom: 12px;
  background: linear-gradient(90deg, var(--accent-cyan), var(--accent-amber));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.lost-card h1 {
  margin: 12px 0 10px;
}

.lost-card p {
  margin: 0 0 24px;
  color: var(--text-secondary);
}
</style>
