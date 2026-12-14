<template>
  <div class="voting-panel">
    <div v-if="loading" class="skeleton-card" style="height: 260px"></div>

    <EmptyState
      v-else-if="loadError"
      variant="orbit"
      code="VOTING DECK // 404"
      title="无法加载投票数据"
      :description="loadError"
    />

    <div v-else-if="poll">
      <!-- Standalone Header (when used in /polls/:id) -->
      <section v-if="!embedded" class="panel hud-frame poll-header">
        <div class="poll-badges">
          <span class="badge" :class="phaseMeta.badge">
            <span v-if="phase === 'ongoing'" class="pulse-dot"></span>
            {{ phaseMeta.label }}
          </span>
          <span class="badge badge-amber">
            {{ poll.mode === "single" ? "单选" : `多选 · 最多 ${maxChoices} 项` }}
          </span>
          <span class="badge badge-muted">{{ visibilityText }}</span>
          <span v-if="requiresInviteCode && !unlocked" class="badge badge-cyan">需邀请码进入</span>
          <span v-else-if="requiresInviteCode && isStaff" class="badge badge-cyan">已设邀请码 · 管理层免码预览</span>
          <span v-else-if="requiresInviteCode" class="badge badge-green">邀请码已验证</span>
        </div>

        <h1 class="poll-title">{{ poll.title }}</h1>
        <p v-if="poll.description" class="poll-desc">{{ poll.description }}</p>

        <div class="header-progress">
          <div class="hp-row mono">
            <span>{{ countdownLabel }}</span>
            <span>时间进度 {{ timeProgress }}%</span>
          </div>
          <div class="hp-track" aria-hidden="true">
            <div class="hp-fill" :style="{ width: `${timeProgress}%` }"></div>
          </div>
        </div>

        <div class="poll-meta mono">
          <span>开始：{{ formatDateTime(poll.start_at) }}</span>
          <span>截止：{{ formatDateTime(poll.end_at) }}</span>
          <span v-if="unlocked" class="meta-voters">已有 {{ results.total_voters }} 人参与</span>
          <span v-else class="meta-voters">需验证预设邀请码后进入</span>
        </div>
      </section>

      <!-- Embedded Rule Strip (when inside EventDetailView) -->
      <section v-else class="panel hud-frame embedded-strip">
        <div class="strip-top">
          <div class="poll-badges" style="margin-bottom: 0">
            <span class="badge badge-amber">
              {{ poll.mode === "single" ? "单选投票" : `多选投票 · 最多选 ${maxChoices} 部作品` }}
            </span>
            <span class="badge badge-cyan">{{ visibilityText }}</span>
            <span v-if="unlocked" class="badge badge-muted mono">已有 {{ results.total_voters }} 人参与比票</span>
            <span v-else-if="requiresInviteCode" class="badge badge-muted">需预设邀请码进入</span>
            <span v-if="requiresInviteCode && isStaff" class="badge badge-cyan">管理层免码预览</span>
            <span v-else-if="requiresInviteCode && unlocked" class="badge badge-green">邀请码已验证</span>
          </div>
          <span class="mono strip-cd">{{ countdownLabel }}</span>
        </div>

        <div class="hp-track" aria-hidden="true">
          <div class="hp-fill" :style="{ width: `${timeProgress}%` }"></div>
        </div>
      </section>

      <!-- Invite Code Gate -->
      <section v-if="requiresInviteCode && !unlocked" class="panel hud-frame invite-gate">
        <div class="gate-head">
          <div class="gate-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
              <rect x="4" y="10.5" width="16" height="10" rx="2.5" stroke="currentColor" stroke-width="1.6" />
              <path d="M8 10.5V7.5a4 4 0 1 1 8 0v3" stroke="var(--accent-amber)" stroke-width="1.6" stroke-linecap="round" />
              <circle cx="12" cy="15.5" r="1.4" fill="currentColor" />
            </svg>
          </div>
          <div>
            <div class="eyebrow">ACCESS GATE // 邀请码验证</div>
            <h2 class="gate-title">输入预设邀请码进入投票</h2>
          </div>
        </div>

        <p class="gate-desc">
          本次投票已开启邀请码验证，无需注册或登录账号。请输入协会预先发布的邀请码（可在官方 QQ 群
          <strong>656646189</strong> 或活动现场公告获取），验证通过后即可查看候选作品并参与投票。
        </p>

        <div v-if="unlockError" class="alert alert-error gate-alert">{{ unlockError }}</div>

        <form class="gate-form" @submit.prevent="handleUnlock">
          <input
            v-model.trim="inviteInput"
            type="text"
            class="form-input mono gate-input"
            placeholder="请输入预设邀请码（不区分大小写）"
            autocomplete="off"
            maxlength="64"
            required
          />
          <button type="submit" class="btn btn-primary gate-btn" :disabled="unlocking || !inviteInput">
            {{ unlocking ? "正在校验..." : "验证并进入投票 →" }}
          </button>
        </form>
      </section>

      <!-- Unlocked Voting Content -->
      <template v-else>
        <!-- Feedback Alerts -->
        <div v-if="submitSuccess" class="alert alert-success">{{ submitSuccess }}</div>
        <div v-if="submitError" class="alert alert-error">{{ submitError }}</div>

        <!-- Status Banner -->
        <div v-if="results.has_voted" class="alert alert-success">
          你已完成本次投票（每次投票限投一次，提交后不可更改）。下方已标出你的选择。
        </div>
        <div v-else-if="phase === 'upcoming'" class="alert alert-warn">
          本次投票尚未开始，请在 {{ formatDateTime(poll.start_at) }} 之后前来投票。
        </div>
        <div v-else-if="phase === 'ended'" class="alert">
          本次投票已截止，感谢各位同学的参与。
        </div>

        <!-- Candidate Works -->
        <section class="poll-section">
          <div class="section-head">
            <div>
              <div class="eyebrow">CANDIDATE WORKS // 作品比票</div>
              <h2 class="section-title">候选科幻作品（{{ options.length }}）</h2>
            </div>
            <span v-if="canVote" class="mono selected-counter">
              已选 {{ selected.length }} / {{ maxChoices }}
            </span>
          </div>

          <EmptyState
            v-if="options.length === 0"
            variant="orbit"
            code="CANDIDATES // EMPTY"
            title="暂未录入候选作品"
            description="管理员可在后台为此投票活动添加多部候选作品进行比较投票。"
          />

          <div v-else class="options-grid">
            <div
              v-for="(opt, idx) in options"
              :key="opt.id"
              class="panel option-card"
              :class="{
                selectable: canVote,
                selected: selected.includes(opt.id),
                voted: results.my_choices.includes(opt.id),
              }"
              :role="canVote ? (poll.mode === 'single' ? 'radio' : 'checkbox') : undefined"
              :aria-checked="canVote ? selected.includes(opt.id) : undefined"
              :tabindex="canVote ? 0 : undefined"
              @click="toggleOption(opt.id)"
              @keydown.enter.prevent="toggleOption(opt.id)"
              @keydown.space.prevent="toggleOption(opt.id)"
            >
              <div class="option-head">
                <div class="option-tags">
                  <span class="mono opt-index">{{ String(idx + 1).padStart(2, "0") }}</span>
                  <span v-if="opt.category" class="badge badge-cyan">{{ opt.category }}</span>
                  <span v-if="opt.year" class="mono opt-year">{{ opt.year }}</span>
                  <span v-if="results.my_choices.includes(opt.id)" class="badge badge-green">已投此项</span>
                </div>

                <span
                  v-if="canVote"
                  class="check-indicator"
                  :class="{
                    checked: selected.includes(opt.id),
                    radio: poll.mode === 'single',
                  }"
                >
                  <span v-if="selected.includes(opt.id)">✓</span>
                </span>
              </div>

              <div v-if="opt.cover" class="option-cover">
                <img :src="fileUrl(opt, opt.cover, '480x270')" :alt="opt.title" loading="lazy" />
              </div>

              <h3 class="option-title">{{ opt.title }}</h3>
              <div v-if="opt.creator" class="option-creator">{{ opt.creator }}</div>
              <p class="option-intro">{{ opt.intro || "暂无作品简介。" }}</p>

              <a
                v-if="opt.link"
                :href="opt.link"
                target="_blank"
                rel="noopener noreferrer"
                class="option-link"
                @click.stop
              >
                查看作品资料 ↗
              </a>
            </div>
          </div>

          <!-- Sticky Ballot Dock -->
          <div v-if="canVote" class="panel hud-frame ballot-dock">
            <div class="dock-left">
              <div class="dock-title">
                <span class="mono dock-count">已选 {{ selected.length }} / {{ maxChoices }} 项</span>
                <span class="dock-tip">提交后将锁定，不可重复或修改</span>
              </div>
              <div v-if="selectedItems.length > 0" class="dock-chips">
                <button
                  v-for="item in selectedItems"
                  :key="item.id"
                  type="button"
                  class="dock-chip"
                  :title="`取消选择 ${item.title}`"
                  @click="toggleOption(item.id)"
                >
                  <span>{{ item.title }}</span>
                  <span class="chip-x" aria-hidden="true">×</span>
                </button>
              </div>
              <div v-else class="dock-placeholder">点击上方作品卡片进行选择</div>
            </div>

            <button
              type="button"
              class="btn btn-primary dock-submit"
              :disabled="submitting || selected.length === 0"
              @click="submitVote"
            >
              {{ submitting ? "正在提交选票..." : "确认提交选票" }}
            </button>
          </div>
        </section>

        <!-- Vote Comparison Results Section -->
        <section class="poll-section">
          <div class="section-head">
            <div>
              <div class="eyebrow">TELEMETRY // 比票排行榜</div>
              <h2 class="section-title">作品票数对比</h2>
            </div>
            <span class="mono" style="font-size: 13px; color: var(--text-muted)">
              共 {{ results.total_voters }} 人参与 · 累计 {{ results.total_selections || 0 }} 票
            </span>
          </div>

          <EmptyState
            v-if="!results.visible"
            variant="lock"
            code="RESULTS // SEALED"
            title="比票结果暂未公开"
            :description="results.reason || '等待条件满足后自动公布各作品得票数对比。'"
          />

          <EmptyState
            v-else-if="results.total_voters === 0"
            variant="ballot"
            code="BALLOT BOX // 0 VOTES"
            title="暂无有效选票"
            description="成为第一位投出选票的同学吧。"
          />

          <div v-else class="panel hud-frame results-panel">
            <div
              v-for="(item, idx) in sortedResultItems"
              :key="item.option_id"
              class="result-row"
              :class="{ 'result-top': topVoteCount > 0 && item.count === topVoteCount }"
            >
              <div class="result-head">
                <div class="result-name">
                  <span class="rank-tag mono">#{{ idx + 1 }}</span>
                  <strong>{{ item.title }}</strong>
                  <span v-if="item.creator" class="result-creator">· {{ item.creator }}</span>
                  <span v-if="topVoteCount > 0 && item.count === topVoteCount" class="badge badge-amber">
                    {{ leaderCount > 1 ? "并列领先" : "领先 LEADING" }}
                  </span>
                  <span v-if="results.my_choices.includes(item.option_id)" class="badge badge-green">我的选择</span>
                </div>
                <div class="mono result-nums">
                  <strong>{{ item.count }} 票</strong>
                  <span>({{ item.voter_percent }}%)</span>
                </div>
              </div>
              <div class="bar-track" aria-hidden="true">
                <div
                  class="bar-fill"
                  :style="{ width: `${Math.max(item.count > 0 ? 3 : 0, item.voter_percent)}%` }"
                ></div>
              </div>
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  currentUser,
  extractErrorMessage,
  fileUrl,
  formatCountdown,
  formatDateTime,
  formatShortDate,
  getOrCreateVoterToken,
  getTimePhase,
  getTimeProgress,
  isStaffUser,
  pb,
} from "../api/pb";
import EmptyState from "./EmptyState.vue";

const props = defineProps({
  pollId: { type: String, required: true },
  embedded: { type: Boolean, default: true },
});

const route = useRoute();
const isStaff = computed(() => isStaffUser(currentUser.value));

function emptyResults() {
  return {
    visible: false,
    reason: "",
    has_voted: false,
    my_choices: [],
    total_voters: 0,
    total_selections: 0,
    items: [],
  };
}

const loading = ref(true);
const loadError = ref("");
const poll = ref(null);
const requiresInviteCode = ref(false);
const unlocked = ref(false);
const inviteInput = ref("");
const verifiedCode = ref("");
const unlocking = ref(false);
const unlockError = ref("");

const options = ref([]);
const results = ref(emptyResults());

const selected = ref([]);
const submitting = ref(false);
const submitError = ref("");
const submitSuccess = ref("");

function codeStorageKey(id) {
  return `hbut-poll-code:${id}`;
}

function readSavedCode(id) {
  try {
    return (window.sessionStorage.getItem(codeStorageKey(id)) || "").trim().toUpperCase();
  } catch (_) {
    return "";
  }
}

function saveCode(id, code) {
  try {
    const clean = String(code || "").trim().toUpperCase();
    if (clean) window.sessionStorage.setItem(codeStorageKey(id), clean);
    else window.sessionStorage.removeItem(codeStorageKey(id));
  } catch (_) {}
}

const phase = computed(() =>
  poll.value ? getTimePhase(poll.value.start_at, poll.value.end_at) : "ended"
);

const timeProgress = computed(() =>
  poll.value ? getTimeProgress(poll.value.start_at, poll.value.end_at) : 0
);

const countdownLabel = computed(() => {
  if (!poll.value) return "";
  if (phase.value === "upcoming") return `开始于 ${formatShortDate(poll.value.start_at)}`;
  if (phase.value === "ended") return `已于 ${formatShortDate(poll.value.end_at)} 截止`;
  return formatCountdown(poll.value.end_at);
});

const phaseMeta = computed(() => {
  if (phase.value === "ongoing") return { label: "投票进行中", badge: "badge-green" };
  if (phase.value === "upcoming") return { label: "尚未开始", badge: "badge-cyan" };
  return { label: "已截止", badge: "badge-muted" };
});

const maxChoices = computed(() =>
  poll.value?.mode === "single" ? 1 : Math.max(1, poll.value?.max_choices || 1)
);

const visibilityText = computed(() => {
  const v = poll.value?.result_visibility;
  if (v === "always") return "实时公开比票";
  if (v === "after_vote") return "投票后可见比票";
  return "截止后公开比票";
});

const canVote = computed(
  () =>
    unlocked.value &&
    phase.value === "ongoing" &&
    !results.value.has_voted &&
    options.value.length > 0
);

const selectedItems = computed(() =>
  options.value.filter((opt) => selected.value.includes(opt.id))
);

const sortedResultItems = computed(() =>
  [...(results.value.items || [])].sort((a, b) => b.count - a.count)
);

const topVoteCount = computed(() => sortedResultItems.value[0]?.count || 0);
const leaderCount = computed(() =>
  topVoteCount.value > 0
    ? sortedResultItems.value.filter((i) => i.count === topVoteCount.value).length
    : 0
);

function toggleOption(optId) {
  if (!canVote.value) return;
  submitError.value = "";

  if (poll.value.mode === "single") {
    selected.value = [optId];
    return;
  }

  const idx = selected.value.indexOf(optId);
  if (idx >= 0) {
    selected.value.splice(idx, 1);
  } else {
    if (selected.value.length >= maxChoices.value) {
      submitError.value = `本投票最多选择 ${maxChoices.value} 项，请先取消一项后再选。`;
      return;
    }
    selected.value.push(optId);
  }
}

async function fetchBallot(code = "", { fallbackToLockedOn403 = false } = {}) {
  const cleanCode = String(code || "").trim().toUpperCase();
  const voterToken = getOrCreateVoterToken();
  try {
    const res = await pb.send(`/api/polls/${props.pollId}/ballot`, {
      method: "POST",
      body: {
        invite_code: cleanCode,
        voter_token: voterToken,
      },
    });
    poll.value = res.poll || null;
    requiresInviteCode.value = Boolean(res.requires_invite_code);
    unlocked.value = Boolean(res.unlocked);
    options.value = Array.isArray(res.options) ? res.options : [];
    results.value = res.results || emptyResults();
    if (res.unlocked && cleanCode) {
      verifiedCode.value = cleanCode;
      saveCode(props.pollId, cleanCode);
    }
    unlockError.value = "";
    return true;
  } catch (err) {
    if (err?.status === 403 && fallbackToLockedOn403 && cleanCode) {
      saveCode(props.pollId, "");
      verifiedCode.value = "";
      inviteInput.value = "";
      await fetchBallot("", { fallbackToLockedOn403: false });
      unlockError.value = "之前保存的邀请码已失效，请重新输入最新的预设邀请码。";
      return false;
    }
    if (err?.status === 403) {
      unlockError.value = extractErrorMessage(err, "邀请码不正确，请核对后重试");
      return false;
    }
    if (err?.status === 429) {
      unlockError.value = "尝试次数过多，请稍等片刻后再试。";
      return false;
    }
    throw err;
  }
}

async function loadAll() {
  if (!props.pollId) return;
  loading.value = true;
  loadError.value = "";
  selected.value = [];
  submitError.value = "";
  submitSuccess.value = "";
  unlockError.value = "";
  verifiedCode.value = "";
  inviteInput.value = "";

  const queryCode = String(route.query.code || route.query.invite || "").trim().toUpperCase();
  const initialCode = queryCode || readSavedCode(props.pollId);

  try {
    await fetchBallot(initialCode, { fallbackToLockedOn403: Boolean(initialCode) });
  } catch (_) {
    loadError.value = "未找到该投票或服务暂时不可用。";
  } finally {
    loading.value = false;
  }
}

async function handleUnlock() {
  const code = inviteInput.value.trim().toUpperCase();
  if (!code || unlocking.value) return;
  unlocking.value = true;
  unlockError.value = "";
  try {
    await fetchBallot(code, { fallbackToLockedOn403: false });
  } catch (err) {
    unlockError.value = extractErrorMessage(err, "校验邀请码失败，请稍后重试");
  } finally {
    unlocking.value = false;
  }
}

async function submitVote() {
  if (!canVote.value || selected.value.length === 0) return;
  submitting.value = true;
  submitError.value = "";
  submitSuccess.value = "";
  try {
    const res = await pb.send(`/api/polls/${props.pollId}/vote`, {
      method: "POST",
      body: {
        invite_code: verifiedCode.value,
        voter_token: getOrCreateVoterToken(),
        options: selected.value,
      },
    });
    submitSuccess.value = "投票成功！感谢你为湖工大科幻协会投出宝贵一票。";
    selected.value = [];
    if (res?.results) {
      results.value = res.results;
    } else {
      await fetchBallot(verifiedCode.value);
    }
  } catch (err) {
    if (err?.status === 403 && requiresInviteCode.value && !isStaff.value) {
      saveCode(props.pollId, "");
      verifiedCode.value = "";
      unlocked.value = false;
      unlockError.value = extractErrorMessage(err, "邀请码已变更，请重新输入预设邀请码后再提交");
    } else if (err?.status === 429) {
      submitError.value = "请求过于频繁，请稍后再试。";
    } else {
      submitError.value = extractErrorMessage(err, "提交投票失败，请重试");
    }
  } finally {
    submitting.value = false;
  }
}

watch(() => props.pollId, loadAll);
onMounted(loadAll);
</script>

<style scoped>
.poll-header {
  padding: clamp(22px, 4vw, 34px);
  margin-bottom: 20px;
  border-color: var(--border-accent-soft);
}

.embedded-strip {
  padding: 16px 20px;
  margin: 22px 0 18px;
  border-color: var(--border-amber-soft);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.strip-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.strip-cd {
  font-size: 12.5px;
  color: var(--accent-cyan);
}

.poll-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.poll-title {
  margin: 0 0 10px;
  font-size: clamp(22px, 3.5vw, 30px);
  line-height: 1.3;
}

.poll-desc {
  margin: 0 0 18px;
  color: var(--text-secondary);
  font-size: 15px;
}

.header-progress {
  margin-bottom: 16px;
}

.hp-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.hp-track {
  height: 5px;
  border-radius: 999px;
  background: var(--bg-track);
  overflow: hidden;
}

.hp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--accent-cyan), var(--accent-amber));
}

.poll-meta {
  display: flex;
  gap: 12px 24px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-muted);
  padding-top: 14px;
  border-top: 1px solid var(--border-subtle);
}

.meta-voters {
  color: var(--accent-cyan);
}

/* Invite Code Gate */
.invite-gate {
  margin-top: 22px;
  padding: clamp(24px, 4vw, 36px);
  border-color: var(--border-accent-soft);
  background: var(--bg-panel);
}

.gate-head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}

.gate-icon {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--accent-cyan-dim);
  border: 1px solid var(--border-accent-soft);
  color: var(--accent-cyan);
  flex-shrink: 0;
}

.gate-title {
  margin: 4px 0 0;
  font-size: clamp(19px, 2.8vw, 24px);
}

.gate-desc {
  margin: 0 0 20px;
  color: var(--text-secondary);
  font-size: 14.5px;
  line-height: 1.75;
  max-width: 680px;
}

.gate-desc strong {
  color: var(--text-primary);
}

.gate-alert {
  margin-bottom: 16px;
}

.gate-form {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: stretch;
  max-width: 560px;
}

.gate-input {
  flex: 1;
  min-width: 220px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 700;
}

.gate-btn {
  white-space: nowrap;
}

.poll-section {
  margin-top: 34px;
}

.selected-counter {
  font-size: 14px;
  color: var(--accent-cyan);
  font-weight: 700;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.option-card {
  padding: 20px 20px 20px 22px;
  display: flex;
  flex-direction: column;
  border-left: 3px solid var(--border-mid);
}

.option-card.selectable {
  cursor: pointer;
}

.option-card.selectable:hover {
  border-color: var(--border-glow);
  border-left-color: var(--accent-cyan);
  transform: translateY(-2px);
}

.option-card.selected {
  border-color: var(--accent-cyan);
  border-left-color: var(--accent-cyan);
  background: var(--bg-option-selected);
  box-shadow: 0 0 0 1px var(--border-accent-soft), var(--panel-hover-shadow);
}

.option-card.voted {
  border-color: var(--border-green-soft);
  border-left-color: var(--accent-green);
}

.option-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.option-tags {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.opt-index {
  font-size: 11.5px;
  color: var(--accent-cyan);
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--accent-cyan-dim);
  border: 1px solid var(--border-accent-soft);
}

.opt-year {
  font-size: 12px;
  color: var(--text-muted);
}

.check-indicator {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1.5px solid var(--border-mid);
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 800;
  flex-shrink: 0;
  transition: all var(--transition);
}

.check-indicator.radio {
  border-radius: 50%;
}

.check-indicator.checked {
  background: var(--accent-cyan);
  border-color: var(--accent-cyan);
  color: var(--text-on-accent);
  box-shadow: 0 0 14px rgba(77, 232, 255, 0.55);
}

:root[data-theme="light"] .check-indicator.checked {
  box-shadow: none;
}

.option-cover {
  margin-bottom: 12px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  aspect-ratio: 16 / 9;
}

.option-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.option-title {
  margin: 0 0 4px;
  font-size: 18px;
}

.option-creator {
  font-size: 13px;
  color: var(--accent-amber);
  margin-bottom: 10px;
  font-weight: 600;
}

.option-intro {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-secondary);
  flex: 1;
}

.option-link {
  display: inline-block;
  margin-top: 12px;
  font-size: 13px;
}

/* Sticky Ballot Dock */
.ballot-dock {
  position: sticky;
  bottom: 18px;
  z-index: 20;
  margin-top: 22px;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  background: var(--bg-dock);
  border-color: var(--border-glow);
  box-shadow: var(--modal-shadow);
}

.dock-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  min-width: 220px;
}

.dock-title {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.dock-count {
  font-size: 14px;
  font-weight: 700;
  color: var(--accent-cyan);
}

.dock-tip {
  font-size: 12.5px;
  color: var(--text-muted);
}

.dock-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.dock-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-accent-soft);
  background: var(--accent-cyan-dim);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition);
}

.dock-chip:hover {
  border-color: var(--accent-red);
  background: var(--accent-red-dim);
}

.chip-x {
  font-size: 14px;
  line-height: 1;
  opacity: 0.8;
}

.dock-placeholder {
  font-size: 13px;
  color: var(--text-secondary);
}

/* Results */
.results-panel {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.result-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.result-name {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.rank-tag {
  font-size: 12px;
  color: var(--accent-cyan);
  font-weight: 700;
}

.result-creator {
  font-size: 13px;
  color: var(--text-muted);
}

.result-nums {
  display: flex;
  gap: 8px;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.result-nums strong {
  color: var(--text-primary);
}

.bar-track {
  height: 11px;
  border-radius: 999px;
  background: var(--bg-track);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #0ea5e9, var(--accent-cyan));
  transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

:root[data-theme="light"] .bar-fill {
  background: linear-gradient(90deg, #168391, var(--accent-cyan));
}

.result-top .bar-fill {
  background: linear-gradient(90deg, var(--accent-cyan), var(--accent-amber));
  box-shadow: 0 0 16px rgba(77, 232, 255, 0.42);
}

:root[data-theme="light"] .result-top .bar-fill {
  box-shadow: none;
}

@media (max-width: 680px) {
  .options-grid {
    grid-template-columns: 1fr;
  }
  .dock-submit,
  .gate-btn {
    width: 100%;
  }
}
</style>
