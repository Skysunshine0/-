<template>
  <div class="admin-tab-body">
    <div class="section-bar">
      <div class="bar-left">
        <strong>共 {{ events.length }} 场活动</strong>
        <span class="hint">可发布常规活动，也可直接发布多作品投票比票活动</span>
      </div>
      <div class="bar-right">
        <button type="button" class="btn btn-sm" @click="openCreate('regular')">
          + 新建常规活动
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openCreate('voting')">
          + 发布作品投票活动
        </button>
      </div>
    </div>

    <div v-if="feedback" class="alert" :class="feedbackType === 'error' ? 'alert-error' : 'alert-success'">
      {{ feedback }}
    </div>

    <!-- Create / Edit Event & Voting Activity Form -->
    <form v-if="showForm" class="panel hud-frame edit-panel" @submit.prevent="saveEvent">
      <div class="edit-head">
        <h3>
          {{
            editingId
              ? form.event_type === "voting"
                ? "编辑投票活动"
                : "编辑常规活动"
              : form.event_type === "voting"
                ? "发布作品投票活动"
                : "新建常规活动"
          }}
        </h3>
        <button type="button" class="btn btn-ghost btn-xs" @click="closeForm">取消</button>
      </div>

      <!-- Activity Type Selector -->
      <div class="form-group">
        <span class="form-label">活动类型</span>
        <div class="tabs">
          <button
            type="button"
            class="tab-btn"
            :class="{ active: form.event_type === 'regular' }"
            @click="switchEventType('regular')"
          >
            常规活动（观影 / 沙龙 / 讲座等）
          </button>
          <button
            type="button"
            class="tab-btn"
            :class="{ active: form.event_type === 'voting' }"
            @click="switchEventType('voting')"
          >
            作品投票活动（多作品比票数）
          </button>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-group">
          <label class="form-label" for="ev-title">活动标题 *</label>
          <input
            id="ev-title"
            v-model.trim="form.title"
            type="text"
            class="form-input"
            :placeholder="form.event_type === 'voting' ? '例如：下月「星海共读」书目票选' : '例如：经典科幻观影夜：《降临》'"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="ev-loc">
            {{ form.event_type === "voting" ? "地点 / 形式（可选）" : "活动地点" }}
          </label>
          <input
            id="ev-loc"
            v-model.trim="form.location"
            type="text"
            class="form-input"
            :placeholder="form.event_type === 'voting' ? '留空则默认显示「线上多作品比票」' : '例如：教一楼 204'"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="ev-start">开始时间 *</label>
          <input id="ev-start" v-model="form.start_at" type="datetime-local" class="form-input mono" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="ev-end">
            {{ form.event_type === "voting" ? "投票截止时间 *" : "结束时间 *" }}
          </label>
          <input id="ev-end" v-model="form.end_at" type="datetime-local" class="form-input mono" required />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="ev-summary">一句话简介</label>
        <input
          id="ev-summary"
          v-model.trim="form.summary"
          type="text"
          class="form-input"
          maxlength="300"
          placeholder="展示在活动卡片上的简短介绍"
        />
      </div>

      <div class="form-group">
        <span class="form-label">活动标签（最多选 3 个）</span>
        <div class="tag-picker">
          <button
            v-for="tag in TAG_OPTIONS"
            :key="tag"
            type="button"
            class="tag-pill"
            :class="{ active: form.tags.includes(tag) }"
            @click="toggleTag(tag)"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="ev-cover">活动海报图（可选，≤4MB）</label>
        <input id="ev-cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="form-input" @change="onFileChange" />
      </div>

      <div class="form-group">
        <label class="form-label" for="ev-content">详细介绍（可选，直接换行分段，也支持 HTML）</label>
        <textarea id="ev-content" v-model="form.content" rows="4" class="form-input" placeholder="介绍活动流程、投票规则或背景说明..."></textarea>
      </div>

      <!-- Voting Rules & Multi-Candidate Builder -->
      <div v-if="form.event_type === 'voting'" class="voting-builder">
        <div class="builder-head">
          <div>
            <div class="eyebrow">VOTING RULES & CANDIDATE WORKS</div>
            <h4 style="margin: 4px 0 0">投票规则与候选作品（至少 2 部作品一起比票数）</h4>
          </div>
          <button type="button" class="btn btn-xs" @click="addCandidate">
            + 添加候选作品
          </button>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label" for="vp-mode">投票模式 *</label>
            <select id="vp-mode" v-model="form.pollMode" class="form-select">
              <option value="multiple">多选（可投多部作品）</option>
              <option value="single">单选（每人限选 1 部）</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="vp-max">最多可选几部</label>
            <input
              id="vp-max"
              v-model.number="form.maxChoices"
              type="number"
              min="1"
              max="20"
              class="form-input mono"
              :disabled="form.pollMode === 'single'"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="vp-vis">比票结果公开时机 *</label>
            <select id="vp-vis" v-model="form.resultVisibility" class="form-select">
              <option value="after_vote">投票后立即可见比票结果</option>
              <option value="always">实时公开票数对比</option>
              <option value="after_close">截止后才公开结果</option>
            </select>
          </div>
        </div>

        <div class="form-group invite-code-box">
          <label class="form-label" for="vp-invite-code">预设投票邀请码（推荐填写，不区分大小写）</label>
          <div class="invite-input-row">
            <input
              id="vp-invite-code"
              v-model.trim="form.inviteCode"
              type="text"
              maxlength="64"
              class="form-input mono invite-input"
              placeholder="例如：SF2026（留空则免邀请码直接投票）"
              autocomplete="off"
            />
            <button type="button" class="btn btn-xs" @click="generateInviteCode">
              随机生成
            </button>
            <button
              v-if="form.inviteCode"
              type="button"
              class="btn btn-ghost btn-xs"
              @click="form.inviteCode = ''"
            >
              清空
            </button>
          </div>
          <span class="form-hint">
            设置后，访客无需注册账号，仅输入该预设邀请码即可进入查看候选作品并投票；邀请码不会在公开接口中泄露。
          </span>
        </div>

        <div class="candidates-list">
          <div v-for="(cand, idx) in candidates" :key="cand._key" class="cand-box">
            <div class="cand-box-head">
              <span class="mono cand-no">候选作品 #{{ idx + 1 }}</span>
              <button
                v-if="candidates.length > 2"
                type="button"
                class="btn btn-danger btn-xs"
                @click="removeCandidate(idx)"
              >
                移除
              </button>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">作品名称 *</label>
                <input v-model.trim="cand.title" type="text" class="form-input" placeholder="例如：三体 / 星际穿越" required />
              </div>
              <div class="form-group">
                <label class="form-label">作者 / 导演</label>
                <input v-model.trim="cand.creator" type="text" class="form-input" placeholder="可选" />
              </div>
              <div class="form-group">
                <label class="form-label">类型</label>
                <select v-model="cand.category" class="form-select">
                  <option v-for="c in CAT_OPTIONS" :key="c" :value="c">{{ c }}</option>
                </select>
              </div>
            </div>

            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">年份</label>
                <input v-model.number="cand.year" type="number" min="1800" max="2100" class="form-input mono" />
              </div>
              <div class="form-group">
                <label class="form-label">外链（豆瓣/百科，可选）</label>
                <input v-model.trim="cand.link" type="url" class="form-input" placeholder="https://..." />
              </div>
              <div class="form-group">
                <label class="form-label">作品封面（可选）</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  class="form-input"
                  @change="(e) => (cand.file = e.target.files?.[0] || null)"
                />
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 0">
              <label class="form-label">一句话推荐 / 简介</label>
              <input v-model.trim="cand.intro" type="text" maxlength="300" class="form-input" placeholder="简短介绍这部作品的看点" />
            </div>
          </div>
        </div>
      </div>

      <div class="check-row">
        <label class="check-item">
          <input v-model="form.published" type="checkbox" />
          <span>立即公开发布（前台免登可见）</span>
        </label>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" :disabled="saving">
          {{
            saving
              ? "保存中..."
              : editingId
                ? "保存活动修改"
                : form.event_type === "voting"
                  ? "发布作品投票活动"
                  : "创建常规活动"
          }}
        </button>
      </div>
    </form>

    <!-- Events List -->
    <div v-if="loading" class="skeleton-card" style="height: 220px"></div>

    <div v-else-if="events.length === 0" class="panel empty-state">
      <h3>当前还没有任何活动</h3>
      <p>点击右上角「+ 新建常规活动」或「+ 发布作品投票活动」即可发布。</p>
    </div>

    <div v-else class="item-list">
      <div v-for="ev in events" :key="ev.id" class="panel item-card">
        <div class="item-row">
          <div class="item-main">
            <div class="item-badges">
              <span class="badge" :class="ev.published ? 'badge-green' : 'badge-muted'">
                {{ ev.published ? "已发布" : "草稿" }}
              </span>
              <span class="badge badge-cyan">{{ phaseText(ev) }}</span>
              <span v-if="ev.event_type === 'voting'" class="badge badge-amber">
                投票活动 · {{ optionCounts[ev.linked_poll] || 0 }} 部作品
              </span>
              <span
                v-if="ev.event_type === 'voting' && ev.linked_poll && pollCodes[ev.linked_poll]"
                class="badge badge-cyan mono"
              >
                邀请码：{{ pollCodes[ev.linked_poll] }}
              </span>
              <span
                v-else-if="ev.event_type === 'voting' && ev.linked_poll"
                class="badge badge-muted"
              >
                免码投票
              </span>
            </div>
            <h4 class="item-title">{{ ev.title }}</h4>
            <div class="item-meta mono">
              <span>{{ formatShortDate(ev.start_at) }} ~ {{ formatShortDate(ev.end_at) }}</span>
              <span>{{ ev.location || (ev.event_type === "voting" ? "线上多作品比票" : "地点待定") }}</span>
            </div>
          </div>

          <div class="item-actions">
            <button
              v-if="ev.event_type === 'voting' && ev.linked_poll && pollCodes[ev.linked_poll]"
              type="button"
              class="btn btn-xs"
              @click="copyInviteCode(ev.linked_poll)"
            >
              {{ copiedPollId === ev.linked_poll ? "✓ 已复制邀请码" : "复制邀请码" }}
            </button>
            <button
              v-if="ev.event_type === 'voting' && ev.linked_poll"
              type="button"
              class="btn btn-primary btn-xs"
              @click="toggleResultPreview(ev)"
            >
              {{ previewPollId === ev.linked_poll ? "收起比票" : "查看比票数" }}
            </button>
            <button type="button" class="btn btn-xs" @click="togglePublish(ev)">
              {{ ev.published ? "转为草稿" : "发布" }}
            </button>
            <button type="button" class="btn btn-xs" @click="openEdit(ev)">编辑</button>
            <RouterLink :to="`/events/${ev.id}`" class="btn btn-ghost btn-xs">预览</RouterLink>
            <button type="button" class="btn btn-danger btn-xs" @click="removeEvent(ev)">删除</button>
          </div>
        </div>

        <!-- Inline Admin Vote Comparison Drawer -->
        <div v-if="previewPollId === ev.linked_poll" class="inline-results">
          <div v-if="previewLoading" class="mono" style="font-size: 13px; color: var(--text-muted)">
            正在统计实时票数...
          </div>
          <div v-else-if="previewData">
            <div class="ir-head mono">
              <span>当前共有 {{ previewData.total_voters }} 人参与 · 累计 {{ previewData.total_selections || 0 }} 票</span>
            </div>
            <div v-for="(item, idx) in previewSortedItems" :key="item.option_id" class="ir-row">
              <div class="ir-label">
                <span class="mono" style="color: var(--accent-cyan)">#{{ idx + 1 }}</span>
                <strong>{{ item.title }}</strong>
                <span class="mono">{{ item.count }} 票 ({{ item.voter_percent }}%)</span>
              </div>
              <div class="ir-track">
                <div class="ir-fill" :style="{ width: `${Math.max(item.count > 0 ? 3 : 0, item.voter_percent)}%` }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import {
  extractErrorMessage,
  formatShortDate,
  fromDatetimeLocal,
  getTimePhase,
  htmlToEditableText,
  pb,
  plainOrHtmlToHtml,
  toDatetimeLocal,
} from "../../api/pb";

const emit = defineEmits(["changed"]);
const TAG_OPTIONS = ["观影", "读书会", "讲座", "写作", "桌游", "投票", "其他"];
const CAT_OPTIONS = ["小说", "电影", "剧集", "动画", "漫画", "游戏", "其他"];

const loading = ref(true);
const saving = ref(false);
const events = ref([]);
const optionCounts = ref({});
const pollCodes = ref({});
const copiedPollId = ref("");
const showForm = ref(false);
const editingId = ref("");
const editingLinkedPollId = ref("");
const deletedOptionIds = ref([]);
const coverFile = ref(null);
const feedback = ref("");
const feedbackType = ref("success");

const previewPollId = ref("");
const previewLoading = ref(false);
const previewData = ref(null);

let candSeq = 1;
const newCandidate = () => ({
  _key: `c-${candSeq++}`,
  id: "",
  title: "",
  creator: "",
  category: "小说",
  year: 2024,
  link: "",
  intro: "",
  file: null,
});

const emptyForm = (type = "regular") => ({
  event_type: type,
  title: "",
  summary: "",
  location: "",
  start_at: "",
  end_at: "",
  tags: type === "voting" ? ["投票"] : [],
  content: "",
  published: true,
  members_only: false,
  pollMode: "multiple",
  maxChoices: 2,
  resultVisibility: "after_vote",
  inviteCode: "",
});

const form = ref(emptyForm("regular"));
const candidates = ref([newCandidate(), newCandidate()]);

const previewSortedItems = computed(() =>
  [...(previewData.value?.items || [])].sort((a, b) => b.count - a.count)
);

function phaseText(ev) {
  const p = getTimePhase(ev.start_at, ev.end_at);
  if (p === "ongoing") return "进行中";
  if (p === "upcoming") return "即将开始";
  return "已结束";
}

function toggleTag(tag) {
  const idx = form.value.tags.indexOf(tag);
  if (idx >= 0) {
    form.value.tags.splice(idx, 1);
  } else if (form.value.tags.length < 3) {
    form.value.tags.push(tag);
  }
}

function switchEventType(nextType) {
  form.value.event_type = nextType;
  if (nextType === "voting" && candidates.value.length < 2) {
    while (candidates.value.length < 2) candidates.value.push(newCandidate());
  }
  if (nextType === "voting" && !form.value.tags.includes("投票") && form.value.tags.length < 3) {
    form.value.tags.push("投票");
  }
}

function addCandidate() {
  candidates.value.push(newCandidate());
}

function removeCandidate(idx) {
  if (candidates.value.length <= 2) return;
  const [removed] = candidates.value.splice(idx, 1);
  if (removed?.id) deletedOptionIds.value.push(removed.id);
}

function generateInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "SF";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  form.value.inviteCode = code;
}

async function copyInviteCode(pollId) {
  const code = pollCodes.value[pollId];
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    copiedPollId.value = pollId;
    setTimeout(() => {
      if (copiedPollId.value === pollId) copiedPollId.value = "";
    }, 2000);
  } catch (_) {}
}

function onFileChange(e) {
  coverFile.value = e.target.files?.[0] || null;
}

function openCreate(type = "regular") {
  editingId.value = "";
  editingLinkedPollId.value = "";
  deletedOptionIds.value = [];
  coverFile.value = null;
  form.value = emptyForm(type);
  candidates.value = [newCandidate(), newCandidate()];
  showForm.value = true;
}

async function openEdit(ev) {
  editingId.value = ev.id;
  editingLinkedPollId.value = ev.linked_poll || "";
  deletedOptionIds.value = [];
  coverFile.value = null;

  const isVoting = ev.event_type === "voting";
  const linked = ev.expand?.linked_poll;

  form.value = {
    event_type: isVoting ? "voting" : "regular",
    title: ev.title || "",
    summary: ev.summary || "",
    location: ev.location || "",
    start_at: toDatetimeLocal(ev.start_at),
    end_at: toDatetimeLocal(ev.end_at),
    tags: Array.isArray(ev.tags) ? [...ev.tags] : [],
    content: htmlToEditableText(ev.content || ""),
    published: Boolean(ev.published),
    members_only: Boolean(ev.members_only),
    pollMode: linked?.mode || "multiple",
    maxChoices: linked?.max_choices || 2,
    resultVisibility: linked?.result_visibility || "after_vote",
    inviteCode: ev.linked_poll ? pollCodes.value[ev.linked_poll] || "" : "",
  };

  if (isVoting && ev.linked_poll) {
    try {
      const opts = await pb.collection("poll_options").getFullList({
        filter: `poll = "${ev.linked_poll}"`,
        sort: "sort,created",
      });
      candidates.value = opts.map((o) => ({
        _key: o.id,
        id: o.id,
        title: o.title || "",
        creator: o.creator || "",
        category: o.category || "小说",
        year: o.year || 2024,
        link: o.link || "",
        intro: o.intro || "",
        file: null,
      }));
      while (candidates.value.length < 2) candidates.value.push(newCandidate());
    } catch (_) {
      candidates.value = [newCandidate(), newCandidate()];
    }
  } else {
    candidates.value = [newCandidate(), newCandidate()];
  }

  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  editingId.value = "";
  editingLinkedPollId.value = "";
  deletedOptionIds.value = [];
  coverFile.value = null;
}

async function loadEvents() {
  loading.value = true;
  try {
    const [evList, allOpts, codesRes] = await Promise.all([
      pb.collection("events").getFullList({
        expand: "linked_poll",
        sort: "-start_at,-created",
      }),
      pb.collection("poll_options").getFullList({ fields: "id,poll" }).catch(() => []),
      pb.send("/api/admin/polls/codes", { method: "GET" }).catch(() => ({ codes: {} })),
    ]);
    events.value = evList;
    pollCodes.value = codesRes?.codes || {};

    const counts = {};
    for (const o of allOpts) {
      counts[o.poll] = (counts[o.poll] || 0) + 1;
    }
    optionCounts.value = counts;
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载活动列表失败");
  } finally {
    loading.value = false;
  }
}

async function saveEvent() {
  feedback.value = "";

  if (form.value.event_type === "voting") {
    const validCands = candidates.value.filter((c) => c.title.trim().length > 0);
    if (validCands.length < 2) {
      feedbackType.value = "error";
      feedback.value = "投票类活动至少需要 2 部候选作品，才能一起投票比票数。";
      return;
    }
  }

  saving.value = true;
  try {
    let pollId = editingLinkedPollId.value;

    // 1. Create or update linked poll when event_type === 'voting'
    if (form.value.event_type === "voting") {
      const pollPayload = {
        title: form.value.title,
        description: form.value.summary || "",
        mode: form.value.pollMode,
        max_choices:
          form.value.pollMode === "single" ? 1 : Math.max(1, Number(form.value.maxChoices) || 1),
        result_visibility: form.value.resultVisibility,
        start_at: fromDatetimeLocal(form.value.start_at),
        end_at: fromDatetimeLocal(form.value.end_at),
        published: Boolean(form.value.published),
      };

      if (pollId) {
        await pb.collection("polls").update(pollId, pollPayload);
      } else {
        const createdPoll = await pb.collection("polls").create(pollPayload);
        pollId = createdPoll.id;
      }

      await pb.send(`/api/admin/polls/${pollId}/invite-code`, {
        method: "POST",
        body: {
          invite_code: String(form.value.inviteCode || "").trim().toUpperCase(),
        },
      });

      // Remove deleted options
      for (const delId of deletedOptionIds.value) {
        await pb.collection("poll_options").delete(delId).catch(() => {});
      }

      // Upsert candidate works
      for (let i = 0; i < candidates.value.length; i++) {
        const cand = candidates.value[i];
        if (!cand.title.trim()) continue;
        const optFd = new FormData();
        optFd.append("poll", pollId);
        optFd.append("title", cand.title.trim());
        optFd.append("creator", cand.creator.trim());
        optFd.append("category", cand.category || "小说");
        if (cand.year) optFd.append("year", String(cand.year));
        optFd.append("sort", String(i + 1));
        optFd.append("link", cand.link.trim());
        optFd.append("intro", cand.intro.trim());
        if (cand.file) optFd.append("cover", cand.file);

        if (cand.id) {
          await pb.collection("poll_options").update(cand.id, optFd);
        } else {
          await pb.collection("poll_options").create(optFd);
        }
      }
    } else {
      pollId = "";
    }

    // 2. Create or update event record
    const fd = new FormData();
    fd.append("event_type", form.value.event_type);
    fd.append("linked_poll", pollId || "");
    fd.append("title", form.value.title);
    fd.append("summary", form.value.summary);
    fd.append("location", form.value.location);
    fd.append("start_at", fromDatetimeLocal(form.value.start_at));
    fd.append("end_at", fromDatetimeLocal(form.value.end_at));
    fd.append("content", plainOrHtmlToHtml(form.value.content));
    fd.append("published", form.value.published ? "true" : "false");
    fd.append("members_only", form.value.members_only ? "true" : "false");

    if (form.value.tags.length === 0) {
      fd.append("tags", "");
    } else {
      form.value.tags.forEach((t) => fd.append("tags", t));
    }

    if (coverFile.value) {
      fd.append("cover", coverFile.value);
    }

    if (editingId.value) {
      await pb.collection("events").update(editingId.value, fd);
      feedback.value = "活动已更新";
    } else {
      await pb.collection("events").create(fd);
      feedback.value =
        form.value.event_type === "voting"
          ? "作品投票活动与候选作品已全部发布！"
          : "新活动已创建";
    }

    feedbackType.value = "success";
    closeForm();
    await loadEvents();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "保存活动失败");
  } finally {
    saving.value = false;
  }
}

async function togglePublish(ev) {
  try {
    const nextPub = !ev.published;
    await pb.collection("events").update(ev.id, { published: nextPub });
    if (ev.linked_poll) {
      await pb.collection("polls").update(ev.linked_poll, { published: nextPub }).catch(() => {});
    }
    feedbackType.value = "success";
    feedback.value = nextPub ? `已发布「${ev.title}」` : `已下架「${ev.title}」`;
    await loadEvents();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "修改发布状态失败");
  }
}

async function removeEvent(ev) {
  const tip =
    ev.event_type === "voting"
      ? `确定要删除投票活动「${ev.title}」及其全部候选作品与选票吗？此操作不可恢复。`
      : `确定要删除活动「${ev.title}」吗？此操作不可恢复。`;
  if (!window.confirm(tip)) return;

  try {
    await pb.collection("events").delete(ev.id);
    if (ev.linked_poll) {
      await pb.collection("polls").delete(ev.linked_poll).catch(() => {});
    }
    if (previewPollId.value === ev.linked_poll) previewPollId.value = "";
    feedbackType.value = "success";
    feedback.value = `已删除活动「${ev.title}」`;
    await loadEvents();
    emit("changed");
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "删除活动失败");
  }
}

async function toggleResultPreview(ev) {
  const pid = ev.linked_poll;
  if (!pid) return;
  if (previewPollId.value === pid) {
    previewPollId.value = "";
    return;
  }
  previewPollId.value = pid;
  previewLoading.value = true;
  previewData.value = null;
  try {
    previewData.value = await pb.send(`/api/polls/${pid}/results`, { method: "GET" });
  } catch (_) {
  } finally {
    previewLoading.value = false;
  }
}

onMounted(loadEvents);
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

.bar-right {
  display: flex;
  gap: 8px;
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

.tag-picker {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tag-pill {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-btn);
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
}

.tag-pill.active {
  background: var(--accent-cyan-dim);
  border-color: var(--accent-cyan);
  color: var(--accent-cyan);
}

.voting-builder {
  margin: 18px 0;
  padding: 18px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-amber-soft);
  background: var(--bg-surface-sub);
}

.invite-code-box {
  margin-top: 4px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-panel);
  border: 1px solid var(--border-accent-soft);
}

.invite-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.invite-input {
  flex: 1;
  min-width: 200px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 700;
}

.builder-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.candidates-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 8px;
}

.cand-box {
  padding: 14px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-panel);
}

.cand-box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.cand-no {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--accent-amber);
}

.check-row {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  margin: 8px 0 18px;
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

.item-card {
  padding: 16px 18px;
}

.item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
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

.inline-results {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--border-subtle);
}

.ir-head {
  font-size: 12.5px;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.ir-row {
  margin-bottom: 10px;
}

.ir-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  margin-bottom: 4px;
  flex-wrap: wrap;
}

.ir-track {
  height: 7px;
  border-radius: 999px;
  background: var(--bg-track);
  overflow: hidden;
}

.ir-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--accent-cyan), var(--accent-amber));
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
