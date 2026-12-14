<template>
  <div class="container doc-wrap">
    <PageBackBar fallback="/" />
    <article class="panel hud-frame doc-card">
      <div class="eyebrow">PRIVACY PROTOCOL</div>
      <h1 class="doc-title">隐私说明</h1>
      <p class="lead-text">
        湖北工业大学科幻协会观测站坚持“最小必要”原则，目前采用「前台全公开免登 + 邀请码投票 + 管理层维护」模式运行：
      </p>

      <div class="clause-list">
        <section class="clause-card">
          <div class="clause-head">
            <span class="mono clause-num">01</span>
            <h2>访客浏览与投票不收集个人敏感信息</h2>
          </div>
          <ul>
            <li><strong>前台全公开免登</strong>：浏览社团活动、作品评鉴档案、电子社刊及关于页面均无需注册账号，本站不向普通访客收集姓名、学号、QQ 号或手机号。</li>
            <li><strong>邀请码投票与免登评鉴匿名防重</strong>：参与邀请码投票或作品评鉴（打星、评议、点赞）均无需登录账号；浏览器会在本地生成随机匿名凭证并进行单向哈希（SHA-256），仅用于防止重复投票/重复评分与评论防刷，不包含任何个人身份信息。</li>
            <li><strong>不收集真实姓名</strong>：本站不要求、也不存储访客的真实姓名。</li>
          </ul>
        </section>

        <section class="clause-card">
          <div class="clause-head">
            <span class="mono clause-num">02</span>
            <h2>管理层账号与历史数据保护</h2>
          </div>
          <ul>
            <li>本站仅保留协会管理员与干事的后台维护账号，密码均经高强度哈希加密（bcrypt）存储，不对任何访客公开。</li>
            <li>投票统计页面仅展示汇总票数与百分比；历史归档的评鉴与活动数据仅用于协会文化展示。</li>
          </ul>
        </section>

        <section class="clause-card">
          <div class="clause-head">
            <span class="mono clause-num">03</span>
            <h2>数据存储与清理联系</h2>
          </div>
          <p>
            站点数据保存在协会自管服务器并每日自动备份。如有历史记录更正、资料清理或隐私相关咨询，请随时在官方 QQ 群（656646189）联系站点维护管理员处理。
          </p>
        </section>
      </div>
    </article>
  </div>
</template>

<script setup>
import PageBackBar from "../components/PageBackBar.vue";
</script>

<style scoped>
.doc-wrap {
  max-width: 840px;
}

.doc-card {
  padding: clamp(24px, 4vw, 40px);
}

.doc-title {
  margin: 10px 0 14px;
  font-size: clamp(24px, 3.5vw, 32px);
}

.lead-text {
  margin: 0 0 26px;
  color: var(--text-secondary);
  font-size: 15px;
}

.clause-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.clause-card {
  padding: 20px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
}

.clause-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.clause-num {
  padding: 2px 8px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 700;
  color: var(--accent-cyan);
  background: var(--accent-cyan-dim);
  border: 1px solid var(--border-accent-soft);
}

.clause-head h2 {
  margin: 0;
  font-size: 17.5px;
}

.clause-card ul {
  margin: 0;
  padding-left: 20px;
  color: var(--text-secondary);
  font-size: 14.5px;
  line-height: 1.8;
}

.clause-card li {
  margin-bottom: 6px;
}

.clause-card strong {
  color: var(--text-primary);
}

.clause-card p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 14.5px;
  line-height: 1.8;
}
</style>
