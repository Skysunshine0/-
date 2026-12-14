<template>
  <div class="container auth-wrap">
    <PageBackBar fallback="/" label="返回首页" :show-home="false" />

    <div class="panel hud-frame auth-card">
      <div class="auth-header">
        <div class="auth-logo">
          <img src="/club-badge.png" alt="湖北工业大学科幻协会团徽" class="auth-badge-img" />
        </div>
        <div class="eyebrow">STAFF CONSOLE ACCESS</div>
        <h1 class="auth-title">管理层登录</h1>
        <p class="auth-sub">
          本站前台全员免登公开访问；此入口仅限湖北工业大学科幻协会管理员与干事登录维护内容。
        </p>
      </div>

      <div v-if="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label class="form-label" for="login-id">管理账号（邮箱 / 学号 / QQ 号）</label>
          <input
            id="login-id"
            v-model.trim="loginForm.identity"
            type="text"
            class="form-input"
            placeholder="输入管理员邮箱或绑定学号"
            required
            autocomplete="username"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="login-pass">密码</label>
          <div class="pass-field">
            <input
              id="login-pass"
              v-model="loginForm.password"
              :type="showPwd ? 'text' : 'password'"
              class="form-input pass-input"
              placeholder="输入登录密码"
              required
              autocomplete="current-password"
            />
            <button
              type="button"
              class="pass-toggle"
              :aria-label="showPwd ? '隐藏密码' : '显示密码'"
              @click="showPwd = !showPwd"
            >
              {{ showPwd ? "隐藏" : "显示" }}
            </button>
          </div>
        </div>

        <button type="submit" class="btn btn-primary auth-submit" :disabled="submitting">
          {{ submitting ? "正在验证身份..." : "进入管理后台" }}
        </button>

        <div class="staff-note">
          本站已关闭公开注册。如干事遗忘密码，请联系超级管理员在后台一键重置；如遇社团换届或超管遗忘密码，请按运维交接手册通过服务器 SSH 通道恢复。
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { currentUser, extractErrorMessage, isStaffUser, logout, pb, refreshAuth } from "../api/pb";
import PageBackBar from "../components/PageBackBar.vue";

const route = useRoute();
const router = useRouter();

const submitting = ref(false);
const showPwd = ref(false);
const errorMsg = ref("");

const loginForm = ref({
  identity: "",
  password: "",
});

async function handleLogin() {
  submitting.value = true;
  errorMsg.value = "";
  try {
    await pb.collection("users").authWithPassword(loginForm.value.identity, loginForm.value.password);
    const rec = await refreshAuth();
    if (!rec || !isStaffUser(rec)) {
      logout();
      errorMsg.value = "该账号无管理层后台权限，本站前台已全员免登开放。";
      return;
    }
    const target = typeof route.query.redirect === "string" && route.query.redirect.startsWith("/")
      ? route.query.redirect
      : "/admin";
    router.replace(target);
  } catch (err) {
    if (err?.status === 429) {
      errorMsg.value = "登录尝试过于频繁，请 1 分钟后再试。";
    } else if (err?.status === 403) {
      errorMsg.value = extractErrorMessage(err, "仅开放管理层登录。");
    } else {
      errorMsg.value = "账号或密码错误，请检查后重试。";
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  await refreshAuth();
  if (isStaffUser(currentUser.value)) {
    const target = typeof route.query.redirect === "string" && route.query.redirect.startsWith("/")
      ? route.query.redirect
      : "/admin";
    router.replace(target);
  }
});
</script>

<style scoped>
.auth-wrap {
  max-width: 480px;
}

.auth-card {
  padding: clamp(24px, 4vw, 36px);
}

.auth-header {
  margin-bottom: 22px;
}

.auth-logo {
  margin-bottom: 10px;
}

.auth-badge-img {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--border-glow);
  box-shadow: 0 0 16px rgba(77, 232, 255, 0.28);
}

:root[data-theme="light"] .auth-badge-img {
  border-color: var(--border-mid);
  box-shadow: 0 2px 8px rgba(48, 38, 24, 0.1);
}

.auth-title {
  margin: 8px 0 8px;
  font-size: 25px;
}

.auth-sub {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.65;
}

.pass-field {
  position: relative;
  display: flex;
  align-items: center;
}

.pass-input {
  padding-right: 58px;
}

.pass-toggle {
  position: absolute;
  right: 8px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.pass-toggle:hover {
  color: var(--accent-cyan);
  background: var(--bg-ghost-hover);
}

.auth-submit {
  width: 100%;
  padding: 12px;
  margin-top: 6px;
}

.staff-note {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px dashed var(--border-mid);
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.65;
}
</style>
