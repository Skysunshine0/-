<template>
  <div class="container doc-wrap">
    <PageBackBar fallback="/" />
    <article class="panel hud-frame doc-card">
      <div class="eyebrow">ABOUT US // HBUT SCI-FI</div>
      <h1 class="doc-title">关于湖北工业大学科幻协会</h1>

      <p class="lead-text">
        湖北工业大学科幻协会是由校内科幻爱好者共同组建的学生兴趣社团。我们聚集热爱硬科幻、软科幻、赛博朋克、太空歌剧、科幻影视与原创写作的同学，一起探索想象力与科学精神的边界。
      </p>

      <div class="pillar-head">
        <div class="eyebrow">CORE ACTIVITIES</div>
        <h2>我们平时做什么</h2>
      </div>

      <div class="pillar-grid">
        <div class="panel pillar-card">
          <div class="pillar-top">
            <span class="pillar-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" stroke="currentColor" stroke-width="1.6" />
                <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" stroke="var(--accent-amber)" stroke-width="1.6" />
              </svg>
            </span>
            <span class="mono pillar-num">01</span>
          </div>
          <h3>星海共读</h3>
          <p>每月票选并精读经典或新锐科幻小说，开展线下读书沙龙与世界观拆解对谈。</p>
        </div>

        <div class="panel pillar-card">
          <div class="pillar-top">
            <span class="pillar-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.6" />
                <path d="M10 9.5l5 2.5-5 2.5v-5Z" fill="var(--accent-amber)" />
              </svg>
            </span>
            <span class="mono pillar-num">02</span>
          </div>
          <h3>经典观影夜</h3>
          <p>大银幕放映科幻影史佳作，映后围绕科学设定、技术伦理与人文议题自由漫谈。</p>
        </div>

        <div class="panel pillar-card">
          <div class="pillar-top">
            <span class="pillar-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3l7 7-7 11-7-11 7-7Z" stroke="currentColor" stroke-width="1.6" />
                <circle cx="12" cy="10" r="2" fill="var(--accent-amber)" />
              </svg>
            </span>
            <span class="mono pillar-num">03</span>
          </div>
          <h3>原创微科幻征文</h3>
          <p>鼓励社员动笔创作短篇与微科幻故事，举办现场朗读、点子接龙与互评分享会。</p>
        </div>

        <div class="panel pillar-card">
          <div class="pillar-top">
            <span class="pillar-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" stroke="currentColor" stroke-width="1.6" />
                <circle cx="12" cy="12" r="3" stroke="var(--accent-amber)" stroke-width="1.6" />
              </svg>
            </span>
            <span class="mono pillar-num">04</span>
          </div>
          <h3>科幻桌游与讲座</h3>
          <p>定期组织《重塑火星》等科幻主题桌游局，以及面向全校的跨学科科普沙龙。</p>
        </div>
      </div>

      <div class="station-note">
        <div class="eyebrow">OBSERVATORY NOTE</div>
        <h3>关于本观测站 & 加入交流群</h3>
        <p>
          本站是协会自建的轻量级公开展示与投票平台，前台免登即可浏览全部社团活动、作品评鉴档案与电子社刊。欢迎加入湖北工业大学科幻协会官方 QQ 群 <strong>「湖工科幻协会pro 2026」（群号：656646189）</strong> 参与日常交流，并获取社团投票活动的预设邀请码。
        </p>
      </div>

      <div class="doc-actions">
        <RouterLink to="/polls" class="btn btn-primary">查看作品投票 →</RouterLink>
        <RouterLink to="/events" class="btn">浏览社团活动</RouterLink>
        <RouterLink to="/reviews" class="btn btn-ghost">作品评鉴广场</RouterLink>
      </div>
    </article>
  </div>
</template>

<script setup>
import PageBackBar from "../components/PageBackBar.vue";
</script>

<style scoped>
.doc-wrap {
  max-width: 900px;
}

.doc-card {
  padding: clamp(24px, 4vw, 42px);
}

.doc-title {
  margin: 10px 0 16px;
  font-size: clamp(24px, 3.6vw, 34px);
}

.lead-text {
  margin: 0 0 32px;
  font-size: 16px;
  line-height: 1.85;
  color: var(--text-secondary);
}

.pillar-head {
  margin-bottom: 16px;
}

.pillar-head h2 {
  margin: 6px 0 0;
  font-size: 21px;
}

.pillar-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 28px;
}

.pillar-card {
  padding: 20px;
  background: var(--bg-surface-sub);
}

.pillar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.pillar-icon {
  width: 34px;
  height: 34px;
  padding: 6px;
  border-radius: 8px;
  background: var(--accent-cyan-dim);
  border: 1px solid var(--border-accent-soft);
  color: var(--accent-cyan);
  display: grid;
  place-items: center;
}

.pillar-num {
  font-size: 12px;
  color: var(--text-muted);
}

.pillar-card h3 {
  margin: 0 0 6px;
  font-size: 17px;
}

.pillar-card p {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.65;
}

.station-note {
  padding: 20px 22px;
  border-radius: var(--radius-sm);
  background: var(--bg-callout);
  border: 1px solid var(--border-accent-soft);
}

.station-note h3 {
  margin: 6px 0 8px;
  font-size: 17px;
}

.station-note p {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.75;
}

.doc-actions {
  margin-top: 28px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 640px) {
  .pillar-grid {
    grid-template-columns: 1fr;
  }
}
</style>
