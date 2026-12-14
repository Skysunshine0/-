<template>
  <div class="admin-tab-body">
    <!-- Zine Visibility Gate Bar -->
    <div class="panel hud-frame zine-gate-bar">
      <div class="gate-info">
        <div class="gate-badges">
          <span class="badge" :class="siteSettings.zine_public ? 'badge-green' : 'badge-amber'">
            {{ siteSettings.zine_public ? "已对外开放（前台免登公开阅览）" : "已锁定（仅管理层可预览）" }}
          </span>
        </div>
        <p class="gate-desc">
          {{
            siteSettings.zine_public
              ? "当前前台访客均可免登进入社刊书架并在线阅读已发布的刊期与篇目。"
              : "当前社刊处于锁定状态：前台访客会看到“暂未开放”提示；管理层可在后台编辑并在前台预览排版。"
          }}
        </p>
      </div>

      <button
        v-if="isAdmin"
        type="button"
        class="btn btn-sm"
        :class="siteSettings.zine_public ? 'btn-danger' : 'btn-primary'"
        :disabled="togglingGate"
        @click="toggleZinePublic"
      >
        {{
          togglingGate
            ? "切换中..."
            : siteSettings.zine_public
              ? "重新锁定（仅管理层预览）"
              : "立即公开发布社刊栏目"
        }}
      </button>
    </div>

    <div class="section-bar">
      <div class="bar-left">
        <strong>共 {{ issues.length }} 期社刊</strong>
        <span class="hint">支持整期 PDF 上传、外链阅读以及分篇网页文章管理</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" @click="openCreateIssue">
        + 发布新一期社刊
      </button>
    </div>

    <div v-if="feedback" class="alert" :class="feedbackType === 'error' ? 'alert-error' : 'alert-success'">
      {{ feedback }}
    </div>

    <!-- Issue Form -->
    <form v-if="showIssueForm" class="panel hud-frame edit-panel" @submit.prevent="saveIssue">
      <div class="edit-head">
        <h3>{{ editingIssueId ? "编辑社刊期次" : "新建社刊期次" }}</h3>
        <button type="button" class="btn btn-ghost btn-xs" @click="closeIssueForm">取消</button>
      </div>

      <div class="form-grid-3">
        <div class="form-group">
          <label class="form-label" for="zi-no">期号 *</label>
          <input id="zi-no" v-model.trim="issueForm.issue_no" type="text" class="form-input mono" placeholder="例如：Vol.01" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="zi-title">刊物名称 / 本期主题 *</label>
          <input id="zi-title" v-model.trim="issueForm.title" type="text" class="form-input" placeholder="例如：星海第一纪" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="zi-sub">副标题</label>
          <input id="zi-sub" v-model.trim="issueForm.subtitle" type="text" class="form-input" placeholder="例如：2026 秋季特辑" />
        </div>
      </div>

      <div class="form-grid-3">
        <div class="form-group">
          <label class="form-label" for="zi-ed">编辑部 / 主编署名</label>
          <input id="zi-ed" v-model.trim="issueForm.editors" type="text" class="form-input" />
        </div>
        <div class="form-group">
          <label class="form-label" for="zi-pub">刊出时间</label>
          <input id="zi-pub" v-model="issueForm.published_at" type="datetime-local" class="form-input mono" />
        </div>
        <div class="form-group">
          <label class="form-label" for="zi-sort">排序权重（越大越靠前）</label>
          <input id="zi-sort" v-model.number="issueForm.sort" type="number" class="form-input mono" />
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-group">
          <label class="form-label" for="zi-cover">封面图（建议 3:4 竖版，≤4MB）</label>
          <input id="zi-cover" type="file" accept="image/jpeg,image/png,image/webp" class="form-input" @change="(e) => (coverFile = e.target.files?.[0] || null)" />
        </div>
        <div class="form-group">
          <label class="form-label" for="zi-pdf">整期 PDF 文件（可选，≤25MB）</label>
          <input id="zi-pdf" type="file" accept="application/pdf" class="form-input" @change="(e) => (pdfFile = e.target.files?.[0] || null)" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="zi-url">外部阅读 / 网盘链接（可选）</label>
        <input id="zi-url" v-model.trim="issueForm.external_url" type="url" class="form-input" placeholder="https://..." />
      </div>

      <div class="form-group">
        <label class="form-label" for="zi-sum">卷首导读 / 简介</label>
        <textarea id="zi-sum" v-model.trim="issueForm.summary" rows="3" maxlength="600" class="form-input"></textarea>
      </div>

      <div class="check-row">
        <label class="check-item">
          <input v-model="issueForm.published" type="checkbox" />
          <span>公开发布</span>
        </label>
      </div>

      <button type="submit" class="btn btn-primary" :disabled="savingIssue">
        {{ savingIssue ? "保存中..." : editingIssueId ? "保存刊期修改" : "创建刊期" }}
      </button>
    </form>

    <!-- Issues List -->
    <div v-if="loading" class="skeleton-card" style="height: 220px"></div>

    <div v-else-if="issues.length === 0" class="panel empty-state">
      <h3>当前还没有发布任何社刊</h3>
      <p>点击右上角「+ 发布新一期社刊」开始编辑第一期内容。</p>
    </div>

    <div v-else class="item-list">
      <div
        v-for="iss in issues"
        :key="iss.id"
        class="panel item-row"
        :class="{ 'row-active': activeIssue?.id === iss.id }"
      >
        <div class="item-main">
          <div class="item-badges">
            <span class="badge badge-amber mono">{{ iss.issue_no }}</span>
            <span class="badge" :class="iss.published ? 'badge-green' : 'badge-muted'">
              {{ iss.published ? "已发布" : "草稿" }}
            </span>
            <span v-if="iss.pdf_file" class="badge badge-muted">含 PDF</span>
          </div>
          <h4 class="item-title">{{ iss.title }} <span v-if="iss.subtitle" style="font-weight: 400; color: var(--text-secondary)">· {{ iss.subtitle }}</span></h4>
          <div class="item-meta mono">
            <span v-if="iss.editors">编辑：{{ iss.editors }}</span>
            <span v-if="iss.published_at">刊出：{{ formatShortDate(iss.published_at) }}</span>
          </div>
        </div>

        <div class="item-actions">
          <button type="button" class="btn btn-primary btn-xs" @click="selectIssue(iss)">
            管理本期篇目
          </button>
          <button type="button" class="btn btn-xs" @click="openEditIssue(iss)">编辑</button>
          <RouterLink :to="`/zine/${iss.id}`" class="btn btn-ghost btn-xs">预览</RouterLink>
          <button type="button" class="btn btn-danger btn-xs" @click="removeIssue(iss)">删除</button>
        </div>
      </div>
    </div>

    <!-- Articles Manager -->
    <section v-if="activeIssue" class="panel hud-frame articles-manager">
      <div class="section-bar" style="margin-bottom: 14px">
        <div>
          <div class="eyebrow">ARTICLES MANAGER</div>
          <h3 style="margin: 4px 0 0; font-size: 18px">
            「{{ activeIssue.issue_no }} · {{ activeIssue.title }}」在线篇目（{{ articles.length }}）
          </h3>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="btn btn-primary btn-xs" @click="openCreateArt">
            + 添加篇目
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="activeIssue = null">收起</button>
        </div>
      </div>

      <!-- Article Form -->
      <form v-if="showArtForm" class="sub-form" @submit.prevent="saveArt">
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label" for="art-title">篇目标题 *</label>
            <input id="art-title" v-model.trim="artForm.title" type="text" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="art-author">作者署名</label>
            <input id="art-author" v-model.trim="artForm.author" type="text" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label" for="art-cat">栏目分类</label>
            <select id="art-cat" v-model="artForm.category" class="form-select">
              <option v-for="c in ART_CATS" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="art-excerpt">导读摘要</label>
            <input id="art-excerpt" v-model.trim="artForm.excerpt" type="text" maxlength="300" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label" for="art-sort">目录排序（越小越靠前）</label>
            <input id="art-sort" v-model.number="artForm.sort" type="number" class="form-input mono" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="art-content">文章正文（直接回车空行分段，也支持 HTML）</label>
          <textarea id="art-content" v-model="artForm.content" rows="8" class="form-input" placeholder="粘贴或输入文章正文..."></textarea>
        </div>

        <div style="display: flex; gap: 10px">
          <button type="submit" class="btn btn-primary btn-xs" :disabled="savingArt">
            {{ savingArt ? "保存中..." : editingArtId ? "保存篇目" : "添加到目录" }}
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="showArtForm = false">取消</button>
        </div>
      </form>

      <div v-if="artsLoading" class="skeleton-card" style="height: 120px"></div>
      <div v-else-if="articles.length === 0" class="empty-state" style="padding: 28px">
        <p>本期暂无在线篇目（纯 PDF 版可直接略过，或点上方「+ 添加篇目」录入网页正文）。</p>
      </div>
      <div v-else class="art-list">
        <div v-for="(art, idx) in articles" :key="art.id" class="art-row">
          <div>
            <div class="art-head">
              <span class="mono" style="color: var(--accent-cyan)">{{ String(idx + 1).padStart(2, "0") }}</span>
              <span v-if="art.category" class="badge badge-cyan">{{ art.category }}</span>
              <strong>{{ art.title }}</strong>
              <span v-if="art.author" style="color: var(--accent-amber); font-size: 13px">· {{ art.author }}</span>
            </div>
            <div v-if="art.excerpt" class="art-excerpt">{{ art.excerpt }}</div>
          </div>
          <div class="item-actions">
            <RouterLink :to="`/zine/${activeIssue.id}/read/${art.id}`" class="btn btn-ghost btn-xs">阅读</RouterLink>
            <button type="button" class="btn btn-xs" @click="openEditArt(art)">编辑</button>
            <button type="button" class="btn btn-danger btn-xs" @click="removeArt(art)">删除</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import {
  currentUser,
  extractErrorMessage,
  formatShortDate,
  fromDatetimeLocal,
  htmlToEditableText,
  isAdminUser,
  loadSiteSettings,
  pb,
  plainOrHtmlToHtml,
  siteSettings,
  toDatetimeLocal,
} from "../../api/pb";

const emit = defineEmits(["changed"]);
const ART_CATS = ["卷首语", "短篇小说", "微科幻", "书评影评", "科普随笔", "访谈", "诗歌", "其他"];

const isAdmin = computed(() => isAdminUser(currentUser.value));
const togglingGate = ref(false);

const loading = ref(true);
const issues = ref([]);
const showIssueForm = ref(false);
const editingIssueId = ref("");
const savingIssue = ref(false);
const coverFile = ref(null);
const pdfFile = ref(null);
const feedback = ref("");
const feedbackType = ref("success");

const activeIssue = ref(null);
const articles = ref([]);
const artsLoading = ref(false);
const showArtForm = ref(false);
const editingArtId = ref("");
const savingArt = ref(false);

const emptyIssueForm = () => ({
  issue_no: `Vol.${String(issues.value.length + 1).padStart(2, "0")}`,
  title: "",
  subtitle: "",
  editors: "",
  published_at: "",
  sort: issues.value.length + 1,
  external_url: "",
  summary: "",
  published: true,
  members_only: false,
});

const emptyArtForm = () => ({
  title: "",
  author: "",
  category: "短篇小说",
  excerpt: "",
  sort: articles.value.length + 1,
  content: "",
});

const issueForm = ref(emptyIssueForm());
const artForm = ref(emptyArtForm());

function openCreateIssue() {
  editingIssueId.value = "";
  coverFile.value = null;
  pdfFile.value = null;
  issueForm.value = emptyIssueForm();
  showIssueForm.value = true;
}

function openEditIssue(iss) {
  editingIssueId.value = iss.id;
  coverFile.value = null;
  pdfFile.value = null;
  issueForm.value = {
    issue_no: iss.issue_no || "",
    title: iss.title || "",
    subtitle: iss.subtitle || "",
    editors: iss.editors || "",
    published_at: toDatetimeLocal(iss.published_at),
    sort: iss.sort || 1,
    external_url: iss.external_url || "",
    summary: iss.summary || "",
    published: Boolean(iss.published),
    members_only: Boolean(iss.members_only),
  };
  showIssueForm.value = true;
}

function closeIssueForm() {
  showIssueForm.value = false;
  editingIssueId.value = "";
}

async function loadIssues() {
  loading.value = true;
  try {
    issues.value = await pb.collection("zine_issues").getFullList({
      sort: "-sort,-published_at,-created",
    });
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载社刊失败");
  } finally {
    loading.value = false;
  }
}

async function saveIssue() {
  savingIssue.value = true;
  feedback.value = "";
  try {
    const fd = new FormData();
    fd.append("issue_no", issueForm.value.issue_no);
    fd.append("title", issueForm.value.title);
    fd.append("subtitle", issueForm.value.subtitle);
    fd.append("editors", issueForm.value.editors);
    fd.append("published_at", fromDatetimeLocal(issueForm.value.published_at));
    fd.append("sort", String(issueForm.value.sort || 1));
    fd.append("external_url", issueForm.value.external_url || "");
    fd.append("summary", issueForm.value.summary || "");
    fd.append("published", issueForm.value.published ? "true" : "false");
    fd.append("members_only", issueForm.value.members_only ? "true" : "false");
    if (coverFile.value) fd.append("cover", coverFile.value);
    if (pdfFile.value) fd.append("pdf_file", pdfFile.value);

    if (editingIssueId.value) {
      await pb.collection("zine_issues").update(editingIssueId.value, fd);
      feedback.value = "社刊信息已更新";
    } else {
      const created = await pb.collection("zine_issues").create(fd);
      feedback.value = "社刊已创建，可在下方继续录入在线阅读篇目";
      await selectIssue(created);
    }
    feedbackType.value = "success";
    closeIssueForm();
    await loadIssues();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "保存社刊失败");
  } finally {
    savingIssue.value = false;
  }
}

async function removeIssue(iss) {
  if (!window.confirm(`确定要删除社刊「${iss.issue_no} · ${iss.title}」及其全部篇目吗？`)) return;
  try {
    await pb.collection("zine_issues").delete(iss.id);
    if (activeIssue.value?.id === iss.id) activeIssue.value = null;
    feedbackType.value = "success";
    feedback.value = `已删除「${iss.title}」`;
    await loadIssues();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "删除社刊失败");
  }
}

async function selectIssue(iss) {
  activeIssue.value = iss;
  showArtForm.value = false;
  artsLoading.value = true;
  try {
    articles.value = await pb.collection("zine_articles").getFullList({
      filter: `issue = "${iss.id}"`,
      sort: "sort,created",
    });
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载篇目失败");
  } finally {
    artsLoading.value = false;
  }
}

function openCreateArt() {
  editingArtId.value = "";
  artForm.value = emptyArtForm();
  showArtForm.value = true;
}

function openEditArt(art) {
  editingArtId.value = art.id;
  artForm.value = {
    title: art.title || "",
    author: art.author || "",
    category: art.category || "短篇小说",
    excerpt: art.excerpt || "",
    sort: art.sort || 1,
    content: htmlToEditableText(art.content || ""),
  };
  showArtForm.value = true;
}

async function saveArt() {
  if (!activeIssue.value) return;
  savingArt.value = true;
  feedback.value = "";
  try {
    const payload = {
      issue: activeIssue.value.id,
      title: artForm.value.title,
      author: artForm.value.author,
      category: artForm.value.category,
      excerpt: artForm.value.excerpt,
      sort: Number(artForm.value.sort) || 1,
      content: plainOrHtmlToHtml(artForm.value.content),
    };
    if (editingArtId.value) {
      await pb.collection("zine_articles").update(editingArtId.value, payload);
      feedback.value = "篇目已更新";
    } else {
      await pb.collection("zine_articles").create(payload);
      feedback.value = "篇目已添加到目录";
    }
    feedbackType.value = "success";
    showArtForm.value = false;
    await selectIssue(activeIssue.value);
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "保存篇目失败");
  } finally {
    savingArt.value = false;
  }
}

async function removeArt(art) {
  if (!window.confirm(`确定要删除篇目「${art.title}」吗？`)) return;
  try {
    await pb.collection("zine_articles").delete(art.id);
    feedbackType.value = "success";
    feedback.value = `已删除「${art.title}」`;
    await selectIssue(activeIssue.value);
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "删除篇目失败");
  }
}

onMounted(() => {
  loadSiteSettings();
  loadIssues();
});

async function toggleZinePublic() {
  togglingGate.value = true;
  feedback.value = "";
  const nextVal = siteSettings.value.zine_public ? "false" : "true";
  try {
    if (siteSettings.value.zineRecordId) {
      await pb.collection("site_settings").update(siteSettings.value.zineRecordId, {
        value: nextVal,
      });
    } else {
      await pb.collection("site_settings").create({
        key: "zine_public",
        value: nextVal,
        label: "社刊栏目对外开放状态",
      });
    }
    await loadSiteSettings(true);
    feedbackType.value = "success";
    feedback.value =
      nextVal === "true"
        ? "社刊栏目已对外开放，前台访客现在可以免登公开阅览！"
        : "社刊栏目已锁定，当前仅限管理层预览。";
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "切换社刊开放状态失败");
  } finally {
    togglingGate.value = false;
  }
}
</script>

<style scoped>
.zine-gate-bar {
  padding: 16px 20px;
  margin-bottom: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  border-color: var(--border-amber-soft);
}

.gate-info {
  flex: 1;
  min-width: 240px;
}

.gate-badges {
  margin-bottom: 6px;
}

.gate-desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}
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

.check-row {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  margin: 6px 0 18px;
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

.articles-manager {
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

.art-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.art-row {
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

.art-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.art-excerpt {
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
