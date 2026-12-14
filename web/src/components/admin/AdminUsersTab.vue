<template>
  <div class="admin-tab-body">
    <div class="tab-toolbar">
      <div class="tabs" role="tablist" aria-label="账号分组筛选">
        <button
          v-for="tab in groupTabs"
          :key="tab.key"
          type="button"
          class="tab-btn"
          :class="{ active: groupFilter === tab.key }"
          @click="groupFilter = tab.key"
        >
          {{ tab.label }} ({{ counts[tab.key] || 0 }})
        </button>
      </div>

      <div class="search-box">
        <input
          v-model.trim="keyword"
          type="search"
          class="form-input search-input"
          placeholder="搜索昵称 / 邮箱 / 学号 / QQ..."
        />
        <button type="button" class="btn btn-sm" :disabled="loading" @click="loadUsers">
          刷新
        </button>
        <button
          v-if="isAdmin"
          type="button"
          class="btn btn-primary btn-sm"
          @click="openCreateStaffModal"
        >
          + 新增管理员 / 干事
        </button>
      </div>
    </div>

    <div v-if="!isAdmin" class="alert">
      当前账号为协会干事，可查阅管理层名单；新增账号、角色交接、停用与重置密码需超级管理员操作。
    </div>

    <div v-if="feedback" class="alert" :class="feedbackType === 'error' ? 'alert-error' : 'alert-success'">
      {{ feedback }}
    </div>

    <div v-if="loading" class="skeleton-card" style="height: 240px"></div>

    <div v-else-if="filteredUsers.length === 0" class="panel empty-state">
      <h3>当前分组下暂无账号记录</h3>
      <p>可切换上方分组标签，或点击「+ 新增管理员 / 干事」为换届成员创建管理账号。</p>
    </div>

    <div v-else class="user-list">
      <div v-for="u in filteredUsers" :key="u.id" class="panel user-row">
        <div class="user-main">
          <div class="user-top">
            <strong class="user-title">{{ u.name || "未命名账号" }}</strong>
            <span class="badge" :class="roleBadge(u.role)">{{ roleLabel(u.role) }}</span>
            <span class="badge" :class="accountStateMeta(u).badge">{{ accountStateMeta(u).label }}</span>
            <span v-if="u.id === currentUser?.id" class="badge badge-muted">当前登录</span>
          </div>

          <div class="user-meta mono">
            <span v-if="u.email">邮箱：{{ u.email }}</span>
            <span v-if="u.student_id">学号：{{ u.student_id }}</span>
            <span v-if="u.qq">QQ：{{ u.qq }}</span>
            <span v-if="u.expand?.college?.name">学院：{{ u.expand.college.name }}</span>
            <span>创建：{{ formatShortDate(u.created) }}</span>
          </div>
        </div>

        <div v-if="isAdmin" class="user-actions">
          <template v-if="u.id !== currentUser?.id">
            <button
              type="button"
              class="btn btn-xs"
              :disabled="busyId === u.id"
              @click="openResetModal(u)"
            >
              重置密码
            </button>

            <button
              v-if="u.role === 'member'"
              type="button"
              class="btn btn-primary btn-xs"
              :disabled="busyId === u.id"
              @click="promoteToStaff(u, 'officer')"
            >
              设为干事
            </button>

            <button
              v-if="u.role === 'officer'"
              type="button"
              class="btn btn-xs"
              :disabled="busyId === u.id"
              @click="promoteToStaff(u, 'admin')"
            >
              升为超管
            </button>

            <button
              v-if="u.role === 'admin'"
              type="button"
              class="btn btn-ghost btn-xs"
              :disabled="busyId === u.id"
              @click="demoteAdmin(u)"
            >
              降为干事
            </button>

            <button
              v-if="u.role === 'officer'"
              type="button"
              class="btn btn-ghost btn-xs"
              :disabled="busyId === u.id"
              @click="revokeStaff(u)"
            >
              移出管理层
            </button>

            <button
              v-if="u.status !== 'banned'"
              type="button"
              class="btn btn-danger btn-xs"
              :disabled="busyId === u.id"
              @click="disableAccount(u)"
            >
              停用账号
            </button>

            <button
              v-else
              type="button"
              class="btn btn-primary btn-xs"
              :disabled="busyId === u.id"
              @click="enableAccount(u)"
            >
              重新启用
            </button>
          </template>

          <RouterLink v-else to="/me" class="btn btn-ghost btn-xs">
            修改我的密码
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- Handover Guide Card -->
    <section class="panel handover-guide">
      <div class="eyebrow">CLUB HANDOVER // 社团换届交接说明</div>
      <h4>如何安全完成社团换届与应急密码恢复</h4>
      <ol class="guide-steps">
        <li>
          <strong>交接新增管理员：</strong>超级管理员点击右上角「+ 新增管理员 / 干事」，为新任会长/管理员创建账号，将登录入口
          <code class="mono">/admin/login</code> 与生成的初始密码私发交接人。
        </li>
        <li>
          <strong>确认接管后停用旧号：</strong>新任管理员登录并在右上角「账号与改密」中修改密码后，再对离任账号执行「停用账号」或「降为干事」（系统强制至少保留 1 名启用中的超级管理员，防止后台锁死）。历史成员数据均完整存档，不会删除。
        </li>
        <li>
          <strong>全部忘密应急恢复：</strong>若所有管理层账号均遗忘密码，可通过服务器 SSH 执行
          <code class="mono">ssh -L 8090:127.0.0.1:8090 root@服务器IP</code> 打开底层控制台重置密码。
        </li>
      </ol>
    </section>

    <!-- Create Staff Modal -->
    <Teleport to="body">
      <div
        v-if="showCreateModal"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="新增管理员或干事"
        @click.self="closeCreateStaffModal"
      >
        <div class="panel hud-frame modal-box">
          <div class="modal-head">
            <div>
              <div class="eyebrow">STAFF PROVISIONING // 换届新增</div>
              <h3>新增管理员 / 协会干事</h3>
            </div>
            <button type="button" class="modal-close" aria-label="关闭弹窗" @click="closeCreateStaffModal">
              ×
            </button>
          </div>

          <div v-if="createError" class="alert alert-error">{{ createError }}</div>

          <div v-if="createResult" class="result-box">
            <div class="alert alert-success" style="margin-bottom: 12px">
              {{ createResult.message }}
            </div>

            <div class="handover-info mono">
              <div>登录入口：{{ loginEntryUrl }}</div>
              <div>登录邮箱：{{ createResult.record?.email }}</div>
              <div>账号角色：{{ roleLabel(createResult.record?.role) }}</div>
            </div>

            <div class="temp-pwd-label">初始登录密码（请私发给交接人并提醒登录后立即改密）：</div>
            <div class="temp-pwd-row">
              <code class="temp-pwd-code mono">{{ createResult.initial_password }}</code>
              <button type="button" class="btn btn-primary btn-xs" @click="copyCreatedHandover">
                {{ copiedCreated ? "✓ 已复制交接信息" : "复制交接信息" }}
              </button>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn" @click="closeCreateStaffModal">完成并关闭</button>
            </div>
          </div>

          <form v-else @submit.prevent="submitCreateStaff">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="st-name">昵称 / 职位称呼 *</label>
                <input
                  id="st-name"
                  v-model.trim="createForm.name"
                  type="text"
                  maxlength="40"
                  class="form-input"
                  placeholder="例如：2027 届会长 / 宣传干事"
                  required
                />
              </div>

              <div class="form-group">
                <label class="form-label" for="st-role">管理权限角色 *</label>
                <select id="st-role" v-model="createForm.role" class="form-select">
                  <option value="officer">协会干事（管理活动、投票、作品、社刊）</option>
                  <option value="admin">超级管理员（含换届账号与学院管理）</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="st-email">登录邮箱 *</label>
              <input
                id="st-email"
                v-model.trim="createForm.email"
                type="email"
                class="form-input mono"
                placeholder="例如：officer2027@qq.com"
                required
              />
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="st-sid">学号（选填，10–12 位数字）</label>
                <input
                  id="st-sid"
                  v-model.trim="createForm.student_id"
                  type="text"
                  inputmode="numeric"
                  class="form-input mono"
                  placeholder="选填，填后也可用学号登录"
                />
              </div>

              <div class="form-group">
                <label class="form-label" for="st-qq">QQ 号（选填）</label>
                <input
                  id="st-qq"
                  v-model.trim="createForm.qq"
                  type="text"
                  inputmode="numeric"
                  class="form-input mono"
                  placeholder="选填"
                />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="st-college">学院（选填）</label>
                <select id="st-college" v-model="createForm.college" class="form-select">
                  <option value="">不指定学院</option>
                  <option v-for="col in colleges" :key="col.id" :value="col.id">
                    {{ col.name }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="st-pwd">初始密码（留空自动生成）</label>
                <input
                  id="st-pwd"
                  v-model.trim="createForm.password"
                  type="text"
                  maxlength="72"
                  class="form-input mono"
                  placeholder="留空自动生成 SF-XXXXXXXX"
                  autocomplete="off"
                />
              </div>
            </div>

            <div class="modal-actions">
              <button type="submit" class="btn btn-primary" :disabled="createBusy">
                {{ createBusy ? "创建中..." : "创建管理层账号" }}
              </button>
              <button type="button" class="btn" :disabled="createBusy" @click="closeCreateStaffModal">
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Reset Password Modal -->
    <Teleport to="body">
      <div
        v-if="resetTarget"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="重置账号密码"
        @click.self="closeResetModal"
      >
        <div class="panel hud-frame modal-box modal-sm">
          <div class="modal-head">
            <div>
              <div class="eyebrow">ADMIN RESET // 密码重置</div>
              <h3>为「{{ resetTarget.name || resetTarget.email }}」重置密码</h3>
            </div>
            <button type="button" class="modal-close" aria-label="关闭弹窗" @click="closeResetModal">
              ×
            </button>
          </div>

          <div class="modal-user-meta mono">
            <span v-if="resetTarget.email">邮箱：{{ resetTarget.email }}</span>
            <span v-if="resetTarget.student_id">学号：{{ resetTarget.student_id }}</span>
          </div>

          <div v-if="resetError" class="alert alert-error">{{ resetError }}</div>

          <div v-if="resetResult" class="result-box">
            <div class="alert alert-success" style="margin-bottom: 12px">
              {{ resetResult.message }}
            </div>
            <div class="temp-pwd-label">新的临时登录密码（请私信发给对方）：</div>
            <div class="temp-pwd-row">
              <code class="temp-pwd-code mono">{{ resetResult.temporary_password }}</code>
              <button type="button" class="btn btn-primary btn-xs" @click="copyTempPassword">
                {{ copiedTempPwd ? "✓ 已复制" : "一键复制" }}
              </button>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn" @click="closeResetModal">完成并关闭</button>
            </div>
          </div>

          <form v-else @submit.prevent="confirmResetPassword">
            <div class="form-group">
              <label class="form-label" for="admin-reset-pwd">指定新密码（留空则自动生成强临时密码）</label>
              <input
                id="admin-reset-pwd"
                v-model.trim="customNewPassword"
                type="text"
                minlength="8"
                maxlength="72"
                class="form-input mono"
                placeholder="留空自动生成，如 SF-K7M4P9X2"
                autocomplete="off"
              />
              <span class="form-hint">
                重置后该账号在所有设备上的旧登录态会立即失效。
              </span>
            </div>

            <div class="modal-actions">
              <button type="submit" class="btn btn-primary" :disabled="resetBusy">
                {{ resetBusy ? "重置中..." : "确认重置密码" }}
              </button>
              <button type="button" class="btn" :disabled="resetBusy" @click="closeResetModal">
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import {
  currentUser,
  extractErrorMessage,
  formatShortDate,
  isAdminUser,
  pb,
} from "../../api/pb";

const emit = defineEmits(["changed"]);

const loading = ref(true);
const busyId = ref("");
const users = ref([]);
const colleges = ref([]);
const groupFilter = ref("staff");
const keyword = ref("");
const feedback = ref("");
const feedbackType = ref("success");

// Create staff modal
const showCreateModal = ref(false);
const createBusy = ref(false);
const createError = ref("");
const createResult = ref(null);
const copiedCreated = ref(false);
const emptyCreateForm = () => ({
  name: "",
  email: "",
  role: "officer",
  student_id: "",
  qq: "",
  college: "",
  password: "",
});
const createForm = ref(emptyCreateForm());

// Password reset modal
const resetTarget = ref(null);
const customNewPassword = ref("");
const resetBusy = ref(false);
const resetError = ref("");
const resetResult = ref(null);
const copiedTempPwd = ref(false);

const isAdmin = computed(() => isAdminUser(currentUser.value));
const loginEntryUrl = computed(() => `${window.location.origin}/admin/login`);

const groupTabs = [
  { key: "staff", label: "在任管理层" },
  { key: "disabled", label: "已停用" },
  { key: "legacy", label: "历史存档社员" },
  { key: "all", label: "全部账号" },
];

function isActiveStaff(u) {
  return u.status === "approved" && (u.role === "admin" || u.role === "officer");
}

const counts = computed(() => {
  const c = { staff: 0, disabled: 0, legacy: 0, all: users.value.length };
  for (const u of users.value) {
    if (isActiveStaff(u)) c.staff++;
    else if (u.status === "banned") c.disabled++;
    else c.legacy++;
  }
  return c;
});

const filteredUsers = computed(() => {
  const kw = keyword.value.toLowerCase();
  return users.value.filter((u) => {
    if (groupFilter.value === "staff" && !isActiveStaff(u)) return false;
    if (groupFilter.value === "disabled" && u.status !== "banned") return false;
    if (groupFilter.value === "legacy" && (isActiveStaff(u) || u.status === "banned")) return false;

    if (!kw) return true;
    const hay = [u.name, u.email, u.student_id, u.qq, u.expand?.college?.name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(kw);
  });
});

function roleLabel(role) {
  if (role === "admin") return "超级管理员";
  if (role === "officer") return "协会干事";
  return "历史社员";
}

function roleBadge(role) {
  if (role === "admin") return "badge-amber";
  if (role === "officer") return "badge-cyan";
  return "badge-muted";
}

function accountStateMeta(u) {
  if (u.status === "banned") return { label: "已停用", badge: "badge-red" };
  if (isActiveStaff(u)) return { label: "已启用", badge: "badge-green" };
  return { label: "仅归档（不可登录）", badge: "badge-muted" };
}

async function loadUsers() {
  loading.value = true;
  try {
    const [userList, colList] = await Promise.all([
      pb.collection("users").getFullList({
        expand: "college",
        sort: "-created",
      }),
      pb.collection("colleges").getFullList({ filter: "active = true", sort: "sort,name" }).catch(() => []),
    ]);
    users.value = userList;
    colleges.value = colList;
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载账号列表失败");
  } finally {
    loading.value = false;
  }
}

async function updateUser(user, patch, okMsg) {
  busyId.value = user.id;
  feedback.value = "";
  try {
    await pb.collection("users").update(user.id, patch);
    feedbackType.value = "success";
    feedback.value = okMsg;
    await loadUsers();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "更新账号失败");
  } finally {
    busyId.value = "";
  }
}

async function promoteToStaff(user, role) {
  const label = role === "admin" ? "超级管理员" : "协会干事";
  if (role === "admin" && !window.confirm(`确定将「${user.name || user.email}」设为超级管理员吗？`)) {
    return;
  }
  await updateUser(
    user,
    { role, status: "approved" },
    `已将「${user.name || user.email}」设为${label}并启用登录权限`
  );
}

async function demoteAdmin(user) {
  if (!window.confirm(`确定将「${user.name || user.email}」从超级管理员降为协会干事吗？`)) return;
  await updateUser(
    user,
    { role: "officer" },
    `已将「${user.name || user.email}」调整为协会干事`
  );
}

async function revokeStaff(user) {
  if (!window.confirm(`确定将「${user.name || user.email}」移出管理层吗？移出后该账号将无法登录后台，历史数据保留。`)) {
    return;
  }
  await updateUser(
    user,
    { role: "member" },
    `已将「${user.name || user.email}」移出管理层`
  );
}

async function disableAccount(user) {
  if (!window.confirm(`确定停用账号「${user.name || user.email}」吗？停用后该账号将无法登录，历史数据保留。`)) {
    return;
  }
  await updateUser(user, { status: "banned" }, `已停用账号「${user.name || user.email}」`);
}

async function enableAccount(user) {
  await updateUser(user, { status: "approved" }, `已重新启用账号「${user.name || user.email}」`);
}

function openCreateStaffModal() {
  createForm.value = emptyCreateForm();
  createError.value = "";
  createResult.value = null;
  copiedCreated.value = false;
  showCreateModal.value = true;
}

function closeCreateStaffModal() {
  showCreateModal.value = false;
  createError.value = "";
  createResult.value = null;
}

async function submitCreateStaff() {
  createError.value = "";
  if (createForm.value.password && createForm.value.password.length < 8) {
    createError.value = "自定义初始密码至少需要 8 位字符（或留空自动生成）。";
    return;
  }
  createBusy.value = true;
  try {
    const res = await pb.send("/api/admin/staff", {
      method: "POST",
      body: { ...createForm.value },
    });
    createResult.value = res;
    feedbackType.value = "success";
    feedback.value = `已创建管理层账号「${res.record?.name || createForm.value.name}」`;
    await loadUsers();
    emit("changed");
  } catch (err) {
    createError.value = extractErrorMessage(err, "创建管理层账号失败");
  } finally {
    createBusy.value = false;
  }
}

async function copyCreatedHandover() {
  const rec = createResult.value?.record;
  const pwd = createResult.value?.initial_password;
  if (!rec || !pwd) return;
  const text = [
    `湖北工业大学科幻协会 · 管理后台交接信息`,
    `登录地址：${loginEntryUrl.value}`,
    `账号邮箱：${rec.email}`,
    `角色权限：${roleLabel(rec.role)}`,
    `初始密码：${pwd}`,
    `（请登录后前往右上角「账号与改密」尽快修改个人密码）`,
  ].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    copiedCreated.value = true;
    setTimeout(() => {
      copiedCreated.value = false;
    }, 2200);
  } catch (_) {}
}

function openResetModal(user) {
  resetTarget.value = user;
  customNewPassword.value = "";
  resetError.value = "";
  resetResult.value = null;
  copiedTempPwd.value = false;
}

function closeResetModal() {
  resetTarget.value = null;
  customNewPassword.value = "";
  resetError.value = "";
  resetResult.value = null;
}

async function confirmResetPassword() {
  if (!resetTarget.value) return;
  resetError.value = "";

  if (customNewPassword.value && customNewPassword.value.length < 8) {
    resetError.value = "自定义新密码至少需要 8 位字符（或留空自动生成）。";
    return;
  }

  resetBusy.value = true;
  try {
    const res = await pb.send(`/api/admin/users/${resetTarget.value.id}/reset-password`, {
      method: "POST",
      body: {
        newPassword: customNewPassword.value,
      },
    });
    resetResult.value = res;
    feedbackType.value = "success";
    feedback.value = `已重置「${resetTarget.value.name || resetTarget.value.email}」的登录密码。`;
    await loadUsers();
    emit("changed");
  } catch (err) {
    resetError.value = extractErrorMessage(err, "重置密码失败，请稍后重试。");
  } finally {
    resetBusy.value = false;
  }
}

async function copyTempPassword() {
  const pwd = resetResult.value?.temporary_password;
  if (!pwd) return;
  try {
    await navigator.clipboard.writeText(pwd);
    copiedTempPwd.value = true;
    setTimeout(() => {
      copiedTempPwd.value = false;
    }, 2200);
  } catch (_) {}
}

onMounted(loadUsers);
</script>

<style scoped>
.tab-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.search-box {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  width: 220px;
  padding: 8px 12px;
  font-size: 13.5px;
}

.btn-sm {
  padding: 8px 14px;
  font-size: 13px;
}

.btn-xs {
  padding: 5px 11px;
  font-size: 12.5px;
}

.user-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.user-row {
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.user-top {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.user-title {
  font-size: 16px;
}

.user-meta {
  display: flex;
  gap: 8px 18px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.user-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.handover-guide {
  margin-top: 22px;
  padding: 18px 22px;
  background: var(--bg-callout);
  border-color: var(--border-accent-soft);
}

.handover-guide h4 {
  margin: 6px 0 10px;
  font-size: 15.5px;
}

.guide-steps {
  margin: 0;
  padding-left: 18px;
  color: var(--text-secondary);
  font-size: 13.5px;
  line-height: 1.75;
}

.guide-steps li {
  margin-bottom: 6px;
}

.guide-steps strong {
  color: var(--text-primary);
}

/* Modals */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: var(--bg-backdrop);
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  padding: 20px;
  overflow-y: auto;
}

.modal-box {
  width: 100%;
  max-width: 560px;
  padding: 22px 24px;
  background: var(--bg-modal);
  border-color: var(--border-glow);
  box-shadow: var(--modal-shadow);
}

.modal-sm {
  max-width: 440px;
}

.modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.modal-head h3 {
  margin: 4px 0 0;
  font-size: 18px;
}

.modal-close {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--border-subtle);
  background: var(--bg-btn);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.modal-close:hover {
  border-color: var(--accent-cyan);
  color: var(--accent-cyan);
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 14px;
}

.modal-user-meta,
.handover-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
  font-size: 12.5px;
  color: var(--text-secondary);
  margin-bottom: 14px;
}

.result-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.temp-pwd-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.temp-pwd-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-accent-soft);
  flex-wrap: wrap;
}

.temp-pwd-code {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--accent-cyan);
  user-select: all;
}

.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 14px;
  flex-wrap: wrap;
}

@media (max-width: 620px) {
  .form-grid-2 {
    grid-template-columns: 1fr;
  }
  .search-input {
    width: 100%;
  }
}
</style>
