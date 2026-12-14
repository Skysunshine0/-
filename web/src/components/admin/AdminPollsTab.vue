<template>
  <div class="admin-tab-body">
    <div class="section-bar">
      <div class="bar-left">
        <strong>共 {{ polls.length }} 个投票</strong>
        <span class="hint">点击「管理候选作品」可在同一页面直接增删候选书目/电影</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" @click="openCreatePoll">
        + 新建投票
      </button>
    </div>

    <div v-if="feedback" class="alert" :class="feedbackType === 'error' ? 'alert-error' : 'alert-success'">
      {{ feedback }}
    </div>

    <!-- Poll Create / Edit Form -->
    <form v-if="showPollForm" class="panel hud-frame edit-panel" @submit.prevent="savePoll">
      <div class="edit-head">
        <h3>{{ editingPollId ? "编辑投票" : "新建作品投票" }}</h3>
        <button type="button" class="btn btn-ghost btn-xs" @click="closePollForm">取消</button>
      </div>

      <div class="form-group">
        <label class="form-label" for="pl-title">投票标题 *</label>
        <input id="pl-title" v-model.trim="pollForm.title" type="text" class="form-input" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="pl-desc">投票说明</label>
        <textarea id="pl-desc" v-model.trim="pollForm.description" rows="2" class="form-input" maxlength="600"></textarea>
      </div>

      <div class="form-grid-3">
        <div class="form-group">
          <label class="form-label" for="pl-mode">投票模式 *</label>
          <select id="pl-mode" v-model="pollForm.mode" class="form-select">
            <option value="single">单选（每人 1 票）</option>
            <option value="multiple">多选（可设上限）</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="pl-max">最多可选几项</label>
          <input
            id="pl-max"
            v-model.number="pollForm.max_choices"
            type="number"
            min="1"
            max="20"
            class="form-input mono"
            :disabled="pollForm.mode === 'single'"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="pl-vis">结果可见时机 *</label>
          <select id="pl-vis" v-model="pollForm.result_visibility" class="form-select">
            <option value="after_close">截止后公开（推荐）</option>
            <option value="after_vote">投票后立即可见</option>
            <option value="always">实时公开给所有人</option>
          </select>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-group">
          <label class="form-label" for="pl-start">开始时间 *</label>
          <input id="pl-start" v-model="pollForm.start_at" type="datetime-local" class="form-input mono" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pl-end">截止时间 *</label>
          <input id="pl-end" v-model="pollForm.end_at" type="datetime-local" class="form-input mono" required />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="pl-invite">预设投票邀请码（留空则免码投票）</label>
        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <input
            id="pl-invite"
            v-model.trim="pollForm.invite_code"
            type="text"
            maxlength="64"
            class="form-input mono"
            style="flex: 1; min-width: 200px; text-transform: uppercase; letter-spacing: 0.08em"
            placeholder="例如：SF2026"
            autocomplete="off"
          />
          <button type="button" class="btn btn-xs" @click="generatePollInviteCode">随机生成</button>
        </div>
      </div>

      <label class="check-item" style="margin-bottom: 16px">
        <input v-model="pollForm.published" type="checkbox" />
        <span>公开发布（勾选后前台可见）</span>
      </label>

      <button type="submit" class="btn btn-primary" :disabled="savingPoll">
        {{ savingPoll ? "保存中..." : editingPollId ? "保存投票设置" : "创建投票" }}
      </button>
    </form>

    <!-- Polls List -->
    <div v-if="loading" class="skeleton-card" style="height: 220px"></div>

    <div v-else-if="polls.length === 0" class="panel empty-state">
      <h3>暂无投票项目</h3>
      <p>点击「+ 新建投票」开始一次作品票选。</p>
    </div>

    <div v-else class="item-list">
      <div
        v-for="p in polls"
        :key="p.id"
        class="panel item-row"
        :class="{ 'row-active': activePoll?.id === p.id }"
      >
        <div class="item-main">
          <div class="item-badges">
            <span class="badge" :class="p.published ? 'badge-green' : 'badge-muted'">
              {{ p.published ? "已发布" : "草稿" }}
            </span>
            <span class="badge badge-cyan">{{ phaseText(p) }}</span>
            <span class="badge badge-amber">
              {{ p.mode === "single" ? "单选" : `多选 · 最多 ${p.max_choices || 1} 项` }}
            </span>
            <span v-if="pollCodes[p.id]" class="badge badge-cyan mono">
              邀请码：{{ pollCodes[p.id] }}
            </span>
          </div>
          <h4 class="item-title">{{ p.title }}</h4>
          <div class="item-meta mono">
            <span>{{ formatShortDate(p.start_at) }} ~ {{ formatShortDate(p.end_at) }}</span>
            <span>可见规则：{{ visLabel(p.result_visibility) }}</span>
          </div>
        </div>

        <div class="item-actions">
          <button
            type="button"
            class="btn btn-primary btn-xs"
            @click="selectPollForOptions(p)"
          >
            管理候选作品
          </button>
          <button type="button" class="btn btn-xs" @click="openEditPoll(p)">编辑</button>
          <RouterLink :to="`/polls/${p.id}`" class="btn btn-ghost btn-xs">查看前台</RouterLink>
          <button type="button" class="btn btn-danger btn-xs" @click="removePoll(p)">删除</button>
        </div>
      </div>
    </div>

    <!-- Poll Options Manager -->
    <section v-if="activePoll" class="panel hud-frame options-manager">
      <div class="section-bar" style="margin-bottom: 14px">
        <div>
          <div class="eyebrow">CANDIDATE WORKS MANAGER</div>
          <h3 style="margin: 4px 0 0; font-size: 18px">
            「{{ activePoll.title }}」的候选作品（{{ options.length }}）
          </h3>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="btn btn-primary btn-xs" @click="openCreateOption">
            + 添加候选作品
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="activePoll = null">收起</button>
        </div>
      </div>

      <!-- Option Form -->
      <form v-if="showOptForm" class="sub-form" @submit.prevent="saveOption">
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label" for="opt-title">作品名称 *</label>
            <input id="opt-title" v-model.trim="optForm.title" type="text" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="opt-creator">作者 / 导演</label>
            <input id="opt-creator" v-model.trim="optForm.creator" type="text" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label" for="opt-cat">作品类型</label>
            <select id="opt-cat" v-model="optForm.category" class="form-select">
              <option v-for="c in CAT_OPTIONS" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label" for="opt-year">年份</label>
            <input id="opt-year" v-model.number="optForm.year" type="number" min="1800" max="2100" class="form-input mono" />
          </div>
          <div class="form-group">
            <label class="form-label" for="opt-sort">排序数字（越小越靠前）</label>
            <input id="opt-sort" v-model.number="optForm.sort" type="number" class="form-input mono" />
          </div>
          <div class="form-group">
            <label class="form-label" for="opt-cover">作品封面图（可选）</label>
            <input id="opt-cover" type="file" accept="image/jpeg,image/png,image/webp" class="form-input" @change="onOptFileChange" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="opt-link">豆瓣 / 百科外链（可选）</label>
          <input id="opt-link" v-model.trim="optForm.link" type="url" class="form-input" placeholder="https://..." />
        </div>

        <div class="form-group">
          <label class="form-label" for="opt-intro">作品简介（300 字以内）</label>
          <textarea id="opt-intro" v-model.trim="optForm.intro" rows="2" maxlength="300" class="form-input"></textarea>
        </div>

        <div style="display: flex; gap: 10px">
          <button type="submit" class="btn btn-primary btn-xs" :disabled="savingOpt">
            {{ savingOpt ? "保存中..." : editingOptId ? "保存作品" : "添加到候选" }}
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="showOptForm = false">取消</button>
        </div>
      </form>

      <div v-if="optsLoading" class="skeleton-card" style="height: 120px"></div>
      <div v-else-if="options.length === 0" class="empty-state" style="padding: 28px">
        <p>该投票还没有候选作品，点击上方「+ 添加候选作品」添加。</p>
      </div>
      <div v-else class="opt-list">
        <div v-for="(opt, idx) in options" :key="opt.id" class="opt-row">
          <div>
            <div class="opt-head">
              <span class="mono" style="color: var(--accent-cyan)">#{{ idx + 1 }}</span>
              <strong>{{ opt.title }}</strong>
              <span v-if="opt.creator" class="opt-creator">· {{ opt.creator }}</span>
              <span v-if="opt.category" class="badge badge-cyan">{{ opt.category }}</span>
              <span v-if="opt.year" class="mono opt-year">{{ opt.year }}</span>
            </div>
            <div v-if="opt.intro" class="opt-intro">{{ opt.intro }}</div>
          </div>
          <div class="item-actions">
            <button type="button" class="btn btn-xs" @click="openEditOption(opt)">编辑</button>
            <button type="button" class="btn btn-danger btn-xs" @click="removeOption(opt)">删除</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import {
  extractErrorMessage,
  formatShortDate,
  fromDatetimeLocal,
  getTimePhase,
  pb,
  toDatetimeLocal,
} from "../../api/pb";

const emit = defineEmits(["changed"]);
const CAT_OPTIONS = ["小说", "电影", "剧集", "动画", "漫画", "游戏", "其他"];

const loading = ref(true);
const savingPoll = ref(false);
const polls = ref([]);
const pollCodes = ref({});
const showPollForm = ref(false);
const editingPollId = ref("");
const feedback = ref("");
const feedbackType = ref("success");

const activePoll = ref(null);
const options = ref([]);
const optsLoading = ref(false);
const showOptForm = ref(false);
const editingOptId = ref("");
const savingOpt = ref(false);
const optCoverFile = ref(null);

const emptyPollForm = () => ({
  title: "",
  description: "",
  mode: "single",
  max_choices: 1,
  result_visibility: "after_close",
  start_at: "",
  end_at: "",
  published: true,
  invite_code: "",
});

const emptyOptForm = () => ({
  title: "",
  creator: "",
  category: "小说",
  year: 2024,
  sort: options.value.length + 1,
  link: "",
  intro: "",
});

const pollForm = ref(emptyPollForm());
const optForm = ref(emptyOptForm());

function phaseText(p) {
  const ph = getTimePhase(p.start_at, p.end_at);
  if (ph === "ongoing") return "进行中";
  if (ph === "upcoming") return "未开始";
  return "已截止";
}

function visLabel(v) {
  if (v === "always") return "实时公开";
  if (v === "after_vote") return "投后可见";
  return "截止公开";
}

function generatePollInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "SF";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  pollForm.value.invite_code = code;
}

function openCreatePoll() {
  editingPollId.value = "";
  pollForm.value = emptyPollForm();
  showPollForm.value = true;
}

function openEditPoll(p) {
  editingPollId.value = p.id;
  pollForm.value = {
    title: p.title || "",
    description: p.description || "",
    mode: p.mode || "single",
    max_choices: p.max_choices || 1,
    result_visibility: p.result_visibility || "after_close",
    start_at: toDatetimeLocal(p.start_at),
    end_at: toDatetimeLocal(p.end_at),
    published: Boolean(p.published),
    invite_code: pollCodes.value[p.id] || "",
  };
  showPollForm.value = true;
}

function closePollForm() {
  showPollForm.value = false;
  editingPollId.value = "";
}

async function loadPolls() {
  loading.value = true;
  try {
    const [list, codesRes] = await Promise.all([
      pb.collection("polls").getFullList({ sort: "-start_at,-created" }),
      pb.send("/api/admin/polls/codes", { method: "GET" }).catch(() => ({ codes: {} })),
    ]);
    polls.value = list;
    pollCodes.value = codesRes?.codes || {};
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载投票失败");
  } finally {
    loading.value = false;
  }
}

async function savePoll() {
  savingPoll.value = true;
  feedback.value = "";
  try {
    const payload = {
      title: pollForm.value.title,
      description: pollForm.value.description,
      mode: pollForm.value.mode,
      max_choices: pollForm.value.mode === "single" ? 1 : Math.max(1, Number(pollForm.value.max_choices) || 1),
      result_visibility: pollForm.value.result_visibility,
      start_at: fromDatetimeLocal(pollForm.value.start_at),
      end_at: fromDatetimeLocal(pollForm.value.end_at),
      published: Boolean(pollForm.value.published),
    };
    const inviteCode = String(pollForm.value.invite_code || "").trim().toUpperCase();
    if (editingPollId.value) {
      await pb.collection("polls").update(editingPollId.value, payload);
      await pb.send(`/api/admin/polls/${editingPollId.value}/invite-code`, {
        method: "POST",
        body: { invite_code: inviteCode },
      });
      feedback.value = "投票设置已更新";
    } else {
      const created = await pb.collection("polls").create(payload);
      await pb.send(`/api/admin/polls/${created.id}/invite-code`, {
        method: "POST",
        body: { invite_code: inviteCode },
      });
      feedback.value = "投票已创建，请在下方为其添加候选作品";
      await selectPollForOptions(created);
    }
    feedbackType.value = "success";
    closePollForm();
    await loadPolls();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "保存投票失败");
  } finally {
    savingPoll.value = false;
  }
}

async function removePoll(p) {
  if (!window.confirm(`确定要删除投票「${p.title}」及其全部候选作品与选票吗？`)) return;
  try {
    await pb.collection("polls").delete(p.id);
    if (activePoll.value?.id === p.id) activePoll.value = null;
    feedbackType.value = "success";
    feedback.value = `已删除投票「${p.title}」`;
    await loadPolls();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "删除投票失败");
  }
}

async function selectPollForOptions(p) {
  activePoll.value = p;
  showOptForm.value = false;
  optsLoading.value = true;
  try {
    options.value = await pb.collection("poll_options").getFullList({
      filter: `poll = "${p.id}"`,
      sort: "sort,created",
    });
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载候选作品失败");
  } finally {
    optsLoading.value = false;
  }
}

function onOptFileChange(e) {
  optCoverFile.value = e.target.files?.[0] || null;
}

function openCreateOption() {
  editingOptId.value = "";
  optCoverFile.value = null;
  optForm.value = emptyOptForm();
  showOptForm.value = true;
}

function openEditOption(opt) {
  editingOptId.value = opt.id;
  optCoverFile.value = null;
  optForm.value = {
    title: opt.title || "",
    creator: opt.creator || "",
    category: opt.category || "小说",
    year: opt.year || 2024,
    sort: opt.sort || 1,
    link: opt.link || "",
    intro: opt.intro || "",
  };
  showOptForm.value = true;
}

async function saveOption() {
  if (!activePoll.value) return;
  savingOpt.value = true;
  feedback.value = "";
  try {
    const fd = new FormData();
    fd.append("poll", activePoll.value.id);
    fd.append("title", optForm.value.title);
    fd.append("creator", optForm.value.creator);
    fd.append("category", optForm.value.category);
    if (optForm.value.year) fd.append("year", String(optForm.value.year));
    fd.append("sort", String(optForm.value.sort || 1));
    fd.append("link", optForm.value.link || "");
    fd.append("intro", optForm.value.intro || "");
    if (optCoverFile.value) fd.append("cover", optCoverFile.value);

    if (editingOptId.value) {
      await pb.collection("poll_options").update(editingOptId.value, fd);
      feedback.value = "候选作品已更新";
    } else {
      await pb.collection("poll_options").create(fd);
      feedback.value = "已添加候选作品";
    }
    feedbackType.value = "success";
    showOptForm.value = false;
    await selectPollForOptions(activePoll.value);
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "保存候选作品失败");
  } finally {
    savingOpt.value = false;
  }
}

async function removeOption(opt) {
  if (!window.confirm(`确定要移除候选作品「${opt.title}」吗？`)) return;
  try {
    await pb.collection("poll_options").delete(opt.id);
    feedbackType.value = "success";
    feedback.value = `已删除「${opt.title}」`;
    await selectPollForOptions(activePoll.value);
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "删除候选作品失败");
  }
}

onMounted(loadPolls);
</script>

<style scoped>
.section-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.bar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.hint {
  font-size: 13px;
  color: var(--text-muted);
}

.edit-panel {
  padding: 22px;
  margin-bottom: 22px;
  border-color: var(--border-accent-soft);
}

.edit-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.edit-head h3 {
  margin: 0;
  font-size: 18px;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 14px;
}

.check-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  cursor: pointer;
}

.item-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item-row {
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.row-active {
  border-color: var(--accent-cyan);
}

.item-badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.item-title {
  margin: 0 0 4px;
  font-size: 16px;
}

.item-meta {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-muted);
}

.item-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.options-manager {
  margin-top: 24px;
  padding: 22px;
  border-color: var(--border-accent-soft);
}

.sub-form {
  padding: 16px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
  margin-bottom: 18px;
}

.opt-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opt-row {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-inset);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.opt-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.opt-creator {
  font-size: 13px;
  color: var(--accent-amber);
}

.opt-year {
  font-size: 12px;
  color: var(--text-muted);
}

.opt-intro {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-secondary);
}

.btn-sm {
  padding: 8px 14px;
  font-size: 13px;
}

.btn-xs {
  padding: 5px 11px;
  font-size: 12.5px;
}

@media (max-width: 720px) {
  .form-grid-2,
  .form-grid-3 {
    grid-template-columns: 1fr;
  }
}
</style>
