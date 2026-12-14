<template>
  <div class="admin-tab-body">
    <div class="section-bar">
      <div class="bar-left">
        <strong>共 {{ works.length }} 部待评作品</strong>
        <span class="hint">发布作品供访客免登打星（满星 5 颗星）并在讨论楼层交流评议，管理层可置顶、删评或一键锁评</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" @click="openCreate">
        + 发布待评作品
      </button>
    </div>

    <div v-if="feedback" class="alert" :class="feedbackType === 'error' ? 'alert-error' : 'alert-success'">
      {{ feedback }}
    </div>

    <!-- Create / Edit Work Form -->
    <form v-if="showForm" class="panel hud-frame edit-panel" @submit.prevent="saveWork">
      <div class="edit-head">
        <h3>{{ editingId ? "编辑待评作品" : "发布待评作品" }}</h3>
        <button type="button" class="btn btn-ghost btn-xs" @click="closeForm">取消</button>
      </div>

      <div class="form-grid-3">
        <div class="form-group">
          <label class="form-label" for="wk-title">作品名称 *</label>
          <input id="wk-title" v-model.trim="form.title" type="text" class="form-input" placeholder="例如：沙丘" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="wk-creator">作者 / 导演 / 社员署名</label>
          <input id="wk-creator" v-model.trim="form.creator" type="text" class="form-input" placeholder="例如：弗兰克·赫伯特" />
        </div>
        <div class="form-group">
          <label class="form-label" for="wk-cat">作品分类 *</label>
          <select id="wk-cat" v-model="form.category" class="form-select" required>
            <option v-for="c in WORK_CATEGORIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
      </div>

      <div class="form-grid-3">
        <div class="form-group">
          <label class="form-label" for="wk-year">年份（可选）</label>
          <input id="wk-year" v-model.number="form.year" type="number" min="1800" max="2100" class="form-input mono" placeholder="2024" />
        </div>
        <div class="form-group">
          <label class="form-label" for="wk-sort">推荐排序权重（越大越靠前）</label>
          <input id="wk-sort" v-model.number="form.sort" type="number" class="form-input mono" />
        </div>
        <div class="form-group">
          <label class="form-label" for="wk-cover">作品封面图（可选，≤4MB）</label>
          <input
            id="wk-cover"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="form-input"
            @change="onCoverSelected"
          />
          <label v-if="editingCoverName && !coverFile" class="inline-check" style="margin-top: 6px; font-size: 12px">
            <input v-model="clearExistingCover" type="checkbox" />
            <span>清空当前封面（{{ editingCoverName }}）</span>
          </label>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="wk-url">原作品 / 外部参考链接（可选）</label>
        <input id="wk-url" v-model.trim="form.external_url" type="url" class="form-input mono" placeholder="https://..." />
      </div>

      <div class="form-group">
        <label class="form-label" for="wk-summary">一句话导读 / 简介</label>
        <input id="wk-summary" v-model.trim="form.summary" type="text" maxlength="500" class="form-input" placeholder="简短介绍作品背景或本期共读看点" />
      </div>

      <div class="form-group">
        <label class="form-label" for="wk-content">详细导赏与背景说明（支持直接粘贴纯文本，自动分段）</label>
        <textarea id="wk-content" v-model="form.content" rows="5" class="form-textarea"></textarea>
      </div>

      <div class="switch-row">
        <label class="inline-check">
          <input v-model="form.published" type="checkbox" />
          <span>公开发布到评鉴广场</span>
        </label>
        <label class="inline-check">
          <input v-model="form.allow_comments" type="checkbox" />
          <span>允许访客评星与评论</span>
        </label>
        <label class="inline-check">
          <input v-model="form.pinned" type="checkbox" />
          <span>广场置顶推荐</span>
        </label>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">
          {{ saving ? "保存中..." : editingId ? "保存修改" : "发布作品" }}
        </button>
      </div>
    </form>

    <!-- Comment Moderation Drawer -->
    <div v-if="moderatingWork" class="panel hud-frame mod-drawer">
      <div class="edit-head">
        <div>
          <h3>评论楼层管理 · 《{{ moderatingWork.title }}》</h3>
          <span class="hint">可置顶精华评议或清理违规楼层（不影响未关联评论的独立星级评分）</span>
        </div>
        <button type="button" class="btn btn-ghost btn-xs" @click="closeModeration">关闭</button>
      </div>

      <div v-if="modLoading" class="skeleton-card" style="height: 110px"></div>

      <EmptyState
        v-else-if="modComments.length === 0"
        variant="radar"
        code="COMMENTS // 0"
        title="该作品暂无讨论楼层"
        description="等待社员发布第一条评论。"
      />

      <div v-else class="mod-list">
        <div v-for="c in modComments" :key="c.id" class="mod-row">
          <div class="mod-meta">
            <div class="mod-head-line">
              <span class="badge badge-cyan mono">#{{ c.floor || "?" }}</span>
              <strong>{{ c.author_name || "观星者" }}</strong>
              <span v-if="c.author_tag" class="badge badge-muted mono">{{ c.author_tag }}</span>
              <span v-if="c.rating > 0" class="badge badge-amber mono">★ {{ c.rating }}</span>
              <span v-if="c.pinned" class="badge badge-green">已置顶</span>
              <span class="mono time-txt">{{ formatDateTime(c.created) }}</span>
            </div>
            <p class="mod-content">{{ c.content }}</p>
          </div>

          <div class="mod-actions">
            <button type="button" class="btn btn-xs" @click="togglePinComment(c)">
              {{ c.pinned ? "取消置顶" : "置顶" }}
            </button>
            <button type="button" class="btn btn-danger btn-xs" @click="removeComment(c)">
              删除
            </button>
          </div>
        </div>
      </div>

      <div v-if="modTotalPages > 1" class="mod-pager">
        <button type="button" class="btn btn-xs" :disabled="modPage <= 1" @click="loadModerationComments(modPage - 1)">
          上一页
        </button>
        <span class="mono">第 {{ modPage }} / {{ modTotalPages }} 页</span>
        <button type="button" class="btn btn-xs" :disabled="modPage >= modTotalPages" @click="loadModerationComments(modPage + 1)">
          下一页
        </button>
      </div>
    </div>

    <!-- Works Table/List -->
    <div v-if="loading" class="skeleton-card" style="height: 180px"></div>

    <EmptyState
      v-else-if="works.length === 0"
      variant="radar"
      code="WORKS // 0 ITEMS"
      title="暂未发布任何待评作品"
      description="点击右上角「+ 发布待评作品」，即可添加小说、电影、动画或社员原创供大家评星讨论。"
    />

    <div v-else class="works-list">
      <div v-for="w in works" :key="w.id" class="panel work-row">
        <div class="work-row-left">
          <img
            v-if="w.cover"
            :src="fileUrl(w, w.cover, '160x160')"
            :alt="w.title"
            class="work-thumb"
          />
          <div v-else class="work-thumb-fallback mono">{{ (w.category || "作").slice(0, 2) }}</div>

          <div class="work-row-info">
            <div class="row-badges">
              <span class="badge badge-cyan">{{ w.category || "作品" }}</span>
              <span class="badge" :class="w.published ? 'badge-green' : 'badge-muted'">
                {{ w.published ? "已发布" : "草稿" }}
              </span>
              <span class="badge" :class="w.allow_comments !== false ? 'badge-cyan' : 'badge-amber'">
                {{ w.allow_comments !== false ? "可评星/评论" : "已锁评" }}
              </span>
              <span v-if="w.pinned" class="badge badge-amber">置顶</span>
            </div>

            <div class="row-title">{{ w.title }}</div>
            <div class="row-sub mono">
              <span>{{ w.creator || "未知作者" }}</span>
              <span v-if="w.year">· {{ w.year }}</span>
              <span>· 均分 {{ (summaryMap[w.id]?.rating_count || 0) > 0 ? Number(summaryMap[w.id].avg_rating).toFixed(1) : "—" }}</span>
              <span>· {{ summaryMap[w.id]?.rating_count || 0 }} 人评分</span>
              <span>· {{ summaryMap[w.id]?.comment_count || 0 }} 条评议</span>
            </div>
          </div>
        </div>

        <div class="work-row-actions">
          <button type="button" class="btn btn-xs" @click="openModeration(w)">
            管理评论 ({{ summaryMap[w.id]?.comment_count || 0 }})
          </button>
          <button type="button" class="btn btn-xs" @click="openEdit(w)">编辑</button>
          <button type="button" class="btn btn-xs" @click="toggleCommentsLock(w)">
            {{ w.allow_comments !== false ? "锁评" : "开评" }}
          </button>
          <RouterLink :to="`/reviews/${w.id}`" class="btn btn-ghost btn-xs">
            前台查看 ↗
          </RouterLink>
          <button type="button" class="btn btn-danger btn-xs" @click="removeWork(w)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import {
  extractErrorMessage,
  fileUrl,
  formatDateTime,
  htmlToEditableText,
  pb,
  plainOrHtmlToHtml,
} from "../../api/pb";
import EmptyState from "../EmptyState.vue";

const WORK_CATEGORIES = ["小说", "电影", "剧集", "动画", "漫画", "游戏", "社员原创", "其他"];

const emit = defineEmits(["changed"]);

const loading = ref(true);
const works = ref([]);
const summaryMap = ref({});
const feedback = ref("");
const feedbackType = ref("success");

const showForm = ref(false);
const editingId = ref("");
const editingCoverName = ref("");
const clearExistingCover = ref(false);
const coverFile = ref(null);
const saving = ref(false);

const form = ref(createEmptyForm());

const moderatingWork = ref(null);
const modLoading = ref(false);
const modComments = ref([]);
const modPage = ref(1);
const modTotalPages = ref(1);

function createEmptyForm() {
  return {
    title: "",
    creator: "",
    category: "小说",
    year: "",
    sort: 0,
    external_url: "",
    summary: "",
    content: "",
    published: true,
    allow_comments: true,
    pinned: false,
  };
}

function showMsg(msg, type = "success") {
  feedback.value = msg;
  feedbackType.value = type;
}

function onCoverSelected(e) {
  coverFile.value = e.target.files?.[0] || null;
  if (coverFile.value) clearExistingCover.value = false;
}

function openCreate() {
  editingId.value = "";
  editingCoverName.value = "";
  clearExistingCover.value = false;
  coverFile.value = null;
  form.value = createEmptyForm();
  showForm.value = true;
}

function openEdit(w) {
  editingId.value = w.id;
  editingCoverName.value = w.cover || "";
  clearExistingCover.value = false;
  coverFile.value = null;
  form.value = {
    title: w.title || "",
    creator: w.creator || "",
    category: w.category || "小说",
    year: w.year || "",
    sort: w.sort || 0,
    external_url: w.external_url || "",
    summary: w.summary || "",
    content: htmlToEditableText(w.content || ""),
    published: Boolean(w.published),
    allow_comments: w.allow_comments !== false,
    pinned: Boolean(w.pinned),
  };
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  editingId.value = "";
  coverFile.value = null;
}

async function loadWorks() {
  loading.value = true;
  try {
    const [res, sumRes] = await Promise.all([
      pb.collection("works").getList(1, 200, { sort: "-pinned,-sort,-created" }),
      pb.send("/api/works/summary", { method: "GET" }).catch(() => ({ items: {} })),
    ]);
    works.value = res.items;
    summaryMap.value = sumRes?.items || {};
  } catch (err) {
    showMsg(extractErrorMessage(err, "加载作品列表失败"), "error");
  } finally {
    loading.value = false;
  }
}

async function saveWork() {
  if (!form.value.title.trim()) {
    showMsg("请填写作品名称", "error");
    return;
  }

  saving.value = true;
  feedback.value = "";
  try {
    const fd = new FormData();
    fd.append("title", form.value.title.trim());
    fd.append("creator", form.value.creator.trim());
    fd.append("category", form.value.category || "小说");
    fd.append("year", form.value.year ? String(Number(form.value.year)) : "0");
    fd.append("sort", String(Number(form.value.sort) || 0));
    fd.append("external_url", form.value.external_url.trim());
    fd.append("summary", form.value.summary.trim());
    fd.append("content", plainOrHtmlToHtml(form.value.content));
    fd.append("published", String(Boolean(form.value.published)));
    fd.append("allow_comments", String(Boolean(form.value.allow_comments)));
    fd.append("pinned", String(Boolean(form.value.pinned)));

    if (coverFile.value) {
      fd.append("cover", coverFile.value);
    } else if (editingId.value && clearExistingCover.value) {
      fd.append("cover", "");
    }

    if (editingId.value) {
      await pb.collection("works").update(editingId.value, fd);
      showMsg(`已更新作品《${form.value.title}》`);
    } else {
      await pb.collection("works").create(fd);
      showMsg(`已发布待评作品《${form.value.title}》`);
    }

    closeForm();
    await loadWorks();
    emit("changed");
  } catch (err) {
    showMsg(extractErrorMessage(err, "保存作品失败"), "error");
  } finally {
    saving.value = false;
  }
}

async function toggleCommentsLock(w) {
  const next = w.allow_comments === false;
  try {
    await pb.collection("works").update(w.id, { allow_comments: next });
    showMsg(next ? `已开启《${w.title}》评分与评论` : `已锁定《${w.title}》评论区`);
    await loadWorks();
  } catch (err) {
    showMsg(extractErrorMessage(err, "切换锁评状态失败"), "error");
  }
}

async function removeWork(w) {
  if (!confirm(`确定删除作品《${w.title}》吗？关联的星级评分与全部讨论楼层也会一并清除！`)) return;
  try {
    await pb.collection("works").delete(w.id);
    if (moderatingWork.value?.id === w.id) {
      closeModeration();
    }
    showMsg(`已删除《${w.title}》`);
    await loadWorks();
    emit("changed");
  } catch (err) {
    showMsg(extractErrorMessage(err, "删除失败"), "error");
  }
}

async function openModeration(w) {
  moderatingWork.value = w;
  await loadModerationComments(1);
}

function closeModeration() {
  moderatingWork.value = null;
  modComments.value = [];
}

async function loadModerationComments(p = 1) {
  if (!moderatingWork.value) return;
  modLoading.value = true;
  modPage.value = p;
  try {
    const res = await pb.collection("work_comments").getList(p, 15, {
      filter: `work = "${moderatingWork.value.id}"`,
      sort: "-pinned,-created",
    });
    modComments.value = res.items;
    modTotalPages.value = Math.max(1, res.totalPages || 1);
  } catch (err) {
    showMsg(extractErrorMessage(err, "加载评论楼层失败"), "error");
  } finally {
    modLoading.value = false;
  }
}

async function togglePinComment(c) {
  try {
    await pb.collection("work_comments").update(c.id, {
      content: c.content,
      pinned: !c.pinned,
    });
    await loadModerationComments(modPage.value);
  } catch (err) {
    showMsg(extractErrorMessage(err, "置顶操作失败"), "error");
  }
}

async function removeComment(c) {
  if (!confirm(`确定删除 #${c.floor} 楼（${c.author_name || "社员"}）的这条评论吗？`)) return;
  try {
    await pb.collection("work_comments").delete(c.id);
    await Promise.all([loadModerationComments(modPage.value), loadWorks()]);
    emit("changed");
  } catch (err) {
    showMsg(extractErrorMessage(err, "删除评论失败"), "error");
  }
}

onMounted(loadWorks);
</script>

<style scoped>
.admin-tab-body {
  display: grid;
  gap: 16px;
}

.section-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.bar-left {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.hint {
  font-size: 12.5px;
  color: var(--text-muted);
}

.edit-panel,
.mod-drawer {
  padding: 20px;
  display: grid;
  gap: 14px;
}

.edit-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.edit-head h3 {
  margin: 0;
  font-size: 17px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.switch-row {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.inline-check {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13.5px;
  color: var(--text-secondary);
  cursor: pointer;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
}

.mod-list {
  display: grid;
  gap: 10px;
}

.mod-row {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface-sub);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.mod-meta {
  flex: 1;
  min-width: 240px;
}

.mod-head-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.time-txt {
  font-size: 11.5px;
  color: var(--text-muted);
}

.mod-content {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  white-space: pre-wrap;
  word-break: break-word;
}

.mod-actions {
  display: flex;
  gap: 6px;
}

.mod-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 12px;
}

.works-list {
  display: grid;
  gap: 12px;
}

.work-row {
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.work-row-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1;
}

.work-thumb,
.work-thumb-fallback {
  width: 56px;
  height: 74px;
  border-radius: 8px;
  flex-shrink: 0;
  border: 1px solid var(--border-subtle);
}

.work-thumb {
  object-fit: cover;
}

.work-thumb-fallback {
  display: grid;
  place-items: center;
  background: var(--accent-cyan-dim);
  color: var(--accent-cyan);
  font-size: 13px;
  font-weight: 700;
}

.work-row-info {
  min-width: 0;
}

.row-badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.row-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.row-sub {
  font-size: 12px;
  color: var(--text-muted);
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.work-row-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-sm {
  padding: 7px 14px;
  font-size: 13px;
}

.btn-xs {
  padding: 4px 10px;
  font-size: 12px;
}

@media (max-width: 760px) {
  .form-grid-3 {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
