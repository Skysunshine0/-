<template>
  <div class="container profile-wrap">
    <PageBackBar fallback="/admin" parent-to="/admin" parent-label="管理后台" />

    <!-- Staff Pass Header -->
    <section v-if="currentUser" class="panel hud-frame pass-header">
      <div class="pass-identity">
        <div class="pass-avatar" aria-hidden="true">
          <span>{{ avatarChar }}</span>
        </div>
        <div>
          <div class="eyebrow">STAFF ACCOUNT // 管理层账号</div>
          <h1 class="pass-name">{{ currentUser.name || "协会管理层" }}</h1>
          <div class="pass-sub mono">
            <span v-if="currentUser.email">{{ currentUser.email }}</span>
            <span v-if="currentUser.email && currentUser.student_id">·</span>
            <span v-if="currentUser.student_id">学号 {{ currentUser.student_id }}</span>
          </div>
        </div>
      </div>

      <div class="pass-actions">
        <span class="badge" :class="currentUser.role === 'admin' ? 'badge-amber' : 'badge-cyan'">
          {{ currentUser.role === "admin" ? "超级管理员" : "协会干事" }}
        </span>
        <RouterLink to="/admin" class="btn btn-primary btn-xs">进入管理后台</RouterLink>
        <button type="button" class="btn btn-danger btn-xs" @click="handleLogout">退出登录</button>
      </div>
    </section>

    <div v-if="currentUser" class="profile-grid">
      <!-- Left: Account Profile -->
      <section class="panel hud-frame profile-card">
        <div class="eyebrow">PROFILE DATA</div>
        <h2 class="sub-title">基本资料</h2>

        <div v-if="saveError" class="alert alert-error">{{ saveError }}</div>
        <div v-if="saveSuccess" class="alert alert-success">{{ saveSuccess }}</div>

        <form @submit.prevent="saveProfile">
          <div class="form-group">
            <label class="form-label" for="p-name">管理层昵称 / 称呼</label>
            <input id="p-name" v-model.trim="form.name" type="text" maxlength="40" class="form-input" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="p-email">登录邮箱</label>
            <input
              id="p-email"
              :value="currentUser.email || '未绑定'"
              type="text"
              class="form-input mono"
              disabled
            />
          </div>

          <div v-if="currentUser.student_id" class="form-group">
            <label class="form-label" for="p-sid">绑定学号</label>
            <input
              id="p-sid"
              :value="currentUser.student_id"
              type="text"
              class="form-input mono"
              disabled
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="p-college">所属学院（选填）</label>
            <select id="p-college" v-model="form.college" class="form-select">
              <option value="">暂不指定</option>
              <option v-for="col in colleges" :key="col.id" :value="col.id">
                {{ col.name }}
              </option>
            </select>
          </div>

          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{ saving ? "保存中..." : "保存资料" }}
          </button>
        </form>
      </section>

      <!-- Right: Change Password & Handover Security -->
      <section class="panel hud-frame profile-card security-card">
        <div class="eyebrow">ACCOUNT SECURITY</div>
        <h2 class="sub-title">修改登录密码</h2>

        <div v-if="pwdError" class="alert alert-error">{{ pwdError }}</div>
        <div v-if="pwdSuccess" class="alert alert-success">{{ pwdSuccess }}</div>

        <form @submit.prevent="submitChangePassword">
          <div class="form-group">
            <label class="form-label" for="p-old-pass">当前密码</label>
            <div class="pass-field">
              <input
                id="p-old-pass"
                v-model="pwdForm.oldPassword"
                :type="showOldPwd ? 'text' : 'password'"
                class="form-input pass-input"
                placeholder="输入正在使用的登录密码"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                class="pass-toggle"
                :aria-label="showOldPwd ? '隐藏当前密码' : '显示当前密码'"
                @click="showOldPwd = !showOldPwd"
              >
                {{ showOldPwd ? "隐藏" : "显示" }}
              </button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="p-new-pass">
              <span>新密码（至少 8 位）</span>
              <span v-if="newPwdFeedback.text" class="mono sec-feedback" :class="newPwdFeedback.cls">
                {{ newPwdFeedback.text }}
              </span>
            </label>
            <div class="pass-field">
              <input
                id="p-new-pass"
                v-model="pwdForm.newPassword"
                :type="showNewPwd ? 'text' : 'password'"
                minlength="8"
                maxlength="72"
                class="form-input pass-input"
                placeholder="设置 8–72 位新密码"
                autocomplete="new-password"
                required
              />
              <button
                type="button"
                class="pass-toggle"
                :aria-label="showNewPwd ? '隐藏新密码' : '显示新密码'"
                @click="showNewPwd = !showNewPwd"
              >
                {{ showNewPwd ? "隐藏" : "显示" }}
              </button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="p-confirm-pass">
              <span>确认新密码</span>
              <span v-if="newPwdMismatch" class="mono sec-feedback fb-warn">两次密码不一致</span>
              <span v-else-if="newPwdMatched" class="mono sec-feedback fb-ok">✓ 密码一致</span>
            </label>
            <input
              id="p-confirm-pass"
              v-model="pwdForm.confirmPassword"
              :type="showNewPwd ? 'text' : 'password'"
              minlength="8"
              maxlength="72"
              class="form-input"
              placeholder="再次输入新密码"
              autocomplete="new-password"
              required
            />
            <span class="form-hint">修改后当前设备保持登录，其他设备上的旧登录凭证会立即失效。</span>
          </div>

          <button type="submit" class="btn btn-primary" :disabled="pwdSaving">
            {{ pwdSaving ? "更新中..." : "更新登录密码" }}
          </button>
        </form>

        <div class="security-note">
          <strong>忘密 / 换届重置说明：</strong>
          干事账号遗忘密码可联系超级管理员在「管理后台 → 管理层与换届」一键重置；若所有超管账号均遗忘密码，请通过服务器 SSH 端口转发（<code class="mono">ssh -L 8090:127.0.0.1:8090</code>）进入底层控制台恢复。
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  currentUser,
  extractErrorMessage,
  logout,
  pb,
  refreshAuth,
} from "../api/pb";
import PageBackBar from "../components/PageBackBar.vue";

const router = useRouter();
const colleges = ref([]);

const form = ref({
  name: "",
  college: "",
});

const saving = ref(false);
const saveError = ref("");
const saveSuccess = ref("");

const pwdForm = ref({
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
});
const showOldPwd = ref(false);
const showNewPwd = ref(false);
const pwdSaving = ref(false);
const pwdError = ref("");
const pwdSuccess = ref("");

const avatarChar = computed(() => {
  const n = currentUser.value?.name || currentUser.value?.email || "SF";
  return n.slice(0, 1).toUpperCase();
});

const newPwdFeedback = computed(() => {
  const val = pwdForm.value.newPassword;
  if (!val) return { text: "", cls: "" };
  if (val.length < 8) return { text: `还差 ${8 - val.length} 位`, cls: "fb-warn" };
  if (pwdForm.value.oldPassword && val === pwdForm.value.oldPassword) {
    return { text: "不能与当前密码相同", cls: "fb-warn" };
  }
  return { text: "✓ 符合长度要求", cls: "fb-ok" };
});

const newPwdMismatch = computed(
  () => Boolean(pwdForm.value.confirmPassword) && pwdForm.value.newPassword !== pwdForm.value.confirmPassword
);

const newPwdMatched = computed(
  () =>
    pwdForm.value.newPassword.length >= 8 &&
    pwdForm.value.newPassword === pwdForm.value.confirmPassword
);

function syncForm() {
  if (!currentUser.value) return;
  form.value = {
    name: currentUser.value.name || "",
    college: currentUser.value.college || "",
  };
}

async function saveProfile() {
  saving.value = true;
  saveError.value = "";
  saveSuccess.value = "";
  try {
    await pb.collection("users").update(currentUser.value.id, {
      name: form.value.name,
      college: form.value.college || "",
    });
    await refreshAuth();
    syncForm();
    saveSuccess.value = "资料已更新。";
  } catch (err) {
    saveError.value = extractErrorMessage(err, "保存失败，请稍后重试。");
  } finally {
    saving.value = false;
  }
}

async function submitChangePassword() {
  pwdError.value = "";
  pwdSuccess.value = "";

  if (pwdForm.value.newPassword.length < 8) {
    pwdError.value = "新密码至少需要 8 位字符。";
    return;
  }
  if (pwdForm.value.newPassword !== pwdForm.value.confirmPassword) {
    pwdError.value = "两次输入的新密码不一致。";
    return;
  }
  if (pwdForm.value.newPassword === pwdForm.value.oldPassword) {
    pwdError.value = "新密码不能与当前密码相同。";
    return;
  }

  pwdSaving.value = true;
  try {
    const res = await pb.send("/api/auth/change-password", {
      method: "POST",
      body: {
        oldPassword: pwdForm.value.oldPassword,
        newPassword: pwdForm.value.newPassword,
        confirmPassword: pwdForm.value.confirmPassword,
      },
    });
    if (res?.token && res?.record) {
      pb.authStore.save(res.token, res.record);
      await refreshAuth();
    }
    pwdForm.value = { oldPassword: "", newPassword: "", confirmPassword: "" };
    showOldPwd.value = false;
    showNewPwd.value = false;
    pwdSuccess.value = res?.message || "密码已修改成功，其他设备的旧登录态已自动失效。";
  } catch (err) {
    pwdError.value = extractErrorMessage(err, "修改密码失败，请检查当前密码是否正确。");
  } finally {
    pwdSaving.value = false;
  }
}

function handleLogout() {
  logout();
  router.push("/");
}

onMounted(async () => {
  await refreshAuth();
  syncForm();
  try {
    colleges.value = await pb.collection("colleges").getFullList({
      filter: "active = true",
      sort: "sort,name",
    });
  } catch (_) {}
});
</script>

<style scoped>
.profile-wrap {
  max-width: 980px;
}

.pass-header {
  padding: 22px 26px;
  margin-bottom: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  border-color: var(--border-accent-soft);
}

.pass-identity {
  display: flex;
  align-items: center;
  gap: 16px;
}

.pass-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 22px;
  font-weight: 800;
  color: var(--accent-cyan);
  background: radial-gradient(circle at 30% 30%, rgba(77, 232, 255, 0.25), rgba(11, 17, 32, 0.9));
  border: 1.5px solid var(--border-glow);
  box-shadow: 0 0 20px rgba(77, 232, 255, 0.18);
  flex-shrink: 0;
}

:root[data-theme="light"] .pass-avatar {
  background: var(--accent-cyan-dim);
  box-shadow: none;
}

.pass-name {
  margin: 4px 0 4px;
  font-size: 22px;
  line-height: 1.25;
}

.pass-sub {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.pass-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-xs {
  padding: 6px 12px;
  font-size: 13px;
}

.profile-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: start;
}

.profile-card {
  padding: 24px;
}

.sub-title {
  margin: 8px 0 18px;
  font-size: 20px;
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
  transition: color var(--transition), background-color var(--transition);
}

.pass-toggle:hover {
  color: var(--accent-cyan);
  background: var(--bg-ghost-hover);
}

.sec-feedback {
  font-size: 11.5px;
  font-weight: 600;
}

.fb-ok {
  color: var(--accent-green);
}

.fb-warn {
  color: var(--accent-amber);
}

.security-note {
  margin-top: 20px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.7;
}

.security-note strong {
  color: var(--text-primary);
}

@media (max-width: 780px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
