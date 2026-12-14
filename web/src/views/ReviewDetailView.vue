<template>
  <div class="container detail-wrap">
    <PageBackBar fallback="/reviews" parent-to="/reviews" parent-label="作品评鉴" />

    <div v-if="loading" class="skeleton-card" style="height: 380px"></div>

    <EmptyState
      v-else-if="loadError"
      variant="orbit"
      code="ARCHIVE // 404"
      title="无法查看该作品"
      :description="loadError"
    >
      <RouterLink to="/reviews" class="btn btn-primary">返回作品评鉴档案</RouterLink>
    </EmptyState>

    <template v-else-if="work">
      <!-- 1. Work Showcase -->
      <article class="panel hud-frame showcase-card">
        <div class="showcase-grid" :class="{ 'no-cover': !coverSrc }">
          <div v-if="coverSrc" class="showcase-cover">
            <img :src="coverSrc" :alt="work.title" />
          </div>

          <div class="showcase-main">
            <div class="badges-row">
              <span class="badge badge-cyan">{{ work.category || "作品" }}</span>
              <span v-if="work.year" class="badge badge-muted mono">{{ work.year }}</span>
              <span v-if="work.pinned" class="badge badge-amber">置顶推荐</span>
              <span v-if="work.allow_comments === false" class="badge badge-muted">已关闭评分与评论</span>
            </div>

            <h1 class="work-title">{{ work.title }}</h1>

            <div class="creator-line">
              <span class="creator-label">作者 / 导演 / 出品：</span>
              <span class="creator-val">{{ work.creator || "未知" }}</span>
              <a
                v-if="work.external_url"
                :href="work.external_url"
                target="_blank"
                rel="noopener noreferrer"
                class="ext-link"
              >
                查看原作品 / 外部资料 ↗
              </a>
            </div>

            <p v-if="work.summary" class="work-summary">{{ work.summary }}</p>

            <template v-if="hasRichContent">
              <div class="divider-line"></div>
              <div class="prose" v-html="safeContent"></div>
            </template>
          </div>
        </div>
      </article>

      <!-- 2. Star Rating Observatory -->
      <section class="panel hud-frame rating-box">
        <div class="rating-summary-col">
          <div class="eyebrow">STAR TELEMETRY // 星级统计</div>
          <div class="score-hero">
            <div class="score-big mono">
              {{ summary.rating_count > 0 ? Number(summary.avg_rating || 0).toFixed(1) : "—" }}
            </div>
            <div class="score-meta">
              <StarRating :model-value="Number(summary.avg_rating || 0)" readonly size="md" />
              <div class="score-sub mono">
                {{ summary.rating_count > 0 ? `共 ${summary.rating_count} 人打分（满星 5 颗星）` : "暂无评分，欢迎成为首位评价者" }}
              </div>
            </div>
          </div>

          <div class="dist-list">
            <div v-for="star in [5, 4, 3, 2, 1]" :key="star" class="dist-row">
              <span class="dist-label mono">{{ star }} 星</span>
              <div class="dist-track">
                <div class="dist-fill" :style="{ width: `${starPct(star)}%` }"></div>
              </div>
              <span class="dist-count mono">{{ summary.distribution?.[star] || 0 }}</span>
            </div>
          </div>
        </div>

        <div class="my-rating-col">
          <div class="eyebrow">MY RATING // 我的评价</div>
          <h3>给《{{ work.title }}》打星</h3>

          <template v-if="work.allow_comments === false && !isStaff">
            <p class="rate-hint">管理员已暂时关闭该作品的评分与讨论提交，当前仅支持浏览历史评分与楼层。</p>
          </template>

          <template v-else>
            <div class="interactive-stars">
              <StarRating
                :model-value="summary.my_rating || 0"
                :disabled="ratingBusy"
                size="lg"
                show-label
                @change="submitStarRating"
              />
            </div>

            <div class="rate-actions">
              <span v-if="summary.my_rating > 0" class="my-score-tag mono">
                当前已评 {{ summary.my_rating }} 颗星（点击星标可直接改分）
              </span>
              <span v-else class="rate-hint-inline">免登即可点击上方星星即时打分</span>

              <button
                v-if="summary.my_rating > 0"
                type="button"
                class="btn btn-ghost btn-xs"
                :disabled="ratingBusy"
                @click="submitStarRating(0)"
              >
                清除评分
              </button>
            </div>

            <div v-if="rateFeedback" class="alert alert-sm" :class="rateError ? 'alert-error' : 'alert-success'">
              {{ rateFeedback }}
            </div>
          </template>
        </div>
      </section>

      <!-- 3. Forum Discussion -->
      <section class="panel hud-frame forum-section">
        <div class="forum-head">
          <div>
            <div class="eyebrow">CREW FORUM // 评议讨论楼层</div>
            <h2 class="forum-title">
              作品讨论区
              <span class="count-pill mono">{{ summary.comment_count }} 条评议</span>
            </h2>
          </div>

          <div class="forum-controls">
            <div class="tabs" role="tablist" aria-label="评论筛选">
              <button
                type="button"
                class="tab-btn"
                :class="{ active: commentFilter === 'all' }"
                @click="changeCommentFilter('all')"
              >
                全部讨论
              </button>
              <button
                type="button"
                class="tab-btn"
                :class="{ active: commentFilter === 'rated' }"
                @click="changeCommentFilter('rated')"
              >
                只看含星级评议
              </button>
            </div>

            <select v-model="commentSort" class="form-select sort-select" aria-label="楼层排序" @change="reloadCommentsFirstPage">
              <option value="floor">按楼层正序</option>
              <option value="newest">最新发表</option>
            </select>
          </div>
        </div>

        <!-- Composer (Open to Guests & Staff) -->
        <div ref="composerRef" class="composer-box">
          <div v-if="work.allow_comments === false && !isStaff" class="composer-gate">
            <span>该作品讨论区已被管理员关闭，当前仅支持浏览历史楼层。</span>
          </div>

          <form v-else class="composer-form" @submit.prevent="submitComment">
            <div v-if="replyTarget" class="reply-banner">
              <span class="mono">
                正在回复 #{{ replyTarget.floor }} 楼 @{{ formatAuthorLabel(replyTarget) }}：
                {{ excerptText(replyTarget.content, 40) }}
              </span>
              <button type="button" class="btn btn-ghost btn-xs" @click="replyTarget = null">取消回复</button>
            </div>

            <div v-if="!isStaff" class="guest-nick-row">
              <label class="composer-star-label" for="guest-nick-input">科幻署名（选填）：</label>
              <div class="guest-nick-controls">
                <input
                  id="guest-nick-input"
                  v-model.trim="guestNickname"
                  type="text"
                  maxlength="20"
                  class="form-input guest-nick-input"
                  placeholder="留空则默认「观星者」"
                />
                <button
                  type="button"
                  class="btn btn-xs dice-btn"
                  title="随机生成一个科幻代号"
                  @click="rollSciFiCodename"
                >
                  🎲 随机代号
                </button>
              </div>
              <span v-if="summary.my_callsign" class="nick-preview" title="本设备专属 4 位防伪短呼号，防止同名混淆">
                <span class="preview-label">预览：</span>
                <strong>{{ guestNickname || "观星者" }}</strong>
                <span class="callsign-pill mono">{{ summary.my_callsign }}</span>
              </span>
            </div>

            <div class="composer-star-row">
              <span class="composer-star-label">附带星级（可选，提交后同步更新我的星级）：</span>
              <StarRating v-model="draftRating" size="sm" allow-clear show-label />
              <button
                v-if="draftRating > 0"
                type="button"
                class="btn btn-ghost btn-xs"
                @click="draftRating = 0"
              >
                不附星级
              </button>
            </div>

            <textarea
              v-model="draftContent"
              rows="4"
              maxlength="2000"
              class="form-textarea"
              :placeholder="replyTarget ? `回复 #${replyTarget.floor} 楼的观点...` : '免登即可聊聊你对这部作品的印象、推荐理由或槽点（纯文本，2–2000 字）'"
            ></textarea>

            <div class="composer-foot">
              <span class="char-count mono" :class="{ warn: draftContent.trim().length > 1900 }">
                {{ draftContent.trim().length }} / 2000
              </span>

              <button type="submit" class="btn btn-primary btn-sm" :disabled="submittingComment">
                {{ submittingComment ? "发送中..." : replyTarget ? "发布回复" : "发表评论" }}
              </button>
            </div>

            <div v-if="commentFeedback" class="alert alert-sm" :class="commentError ? 'alert-error' : 'alert-success'">
              {{ commentFeedback }}
            </div>
          </form>
        </div>

        <!-- Thread List -->
        <div v-if="commentsLoading" class="thread-skeleton">
          <div class="skeleton-card" style="height: 110px"></div>
          <div class="skeleton-card" style="height: 110px"></div>
        </div>

        <EmptyState
          v-else-if="comments.length === 0"
          variant="radar"
          code="FORUM // 0 POSTS"
          title="讨论区暂无楼层"
          :description="commentFilter === 'rated' ? '暂无附带星级的评议，切换到“全部讨论”看看吧。' : '还没有人发言，免登即可抢下 1 楼发表你的看法！'"
        />

        <div v-else class="thread-list">
          <article
            v-for="c in comments"
            :key="c.id"
            class="comment-card"
            :class="{ 'is-pinned': c.pinned }"
          >
            <header class="comment-head">
              <div class="author-block">
                <span class="floor-tag mono">#{{ c.floor || "?" }}</span>
                <span class="avatar-dot mono">{{ (c.author_name || "观").slice(0, 1) }}</span>
                <strong class="author-name">{{ c.author_name || "观星者" }}</strong>
                <span v-if="c.author_tag" class="callsign-pill mono" title="访客设备专属短呼号">
                  {{ c.author_tag }}
                </span>
                <span v-if="c.author_role === 'admin'" class="badge badge-amber">管理员</span>
                <span v-else-if="c.author_role === 'officer'" class="badge badge-cyan">干事</span>
                <span v-if="c.pinned" class="badge badge-amber">置顶</span>
                <span v-if="c.rating > 0" class="inline-star mono" :title="`附带评分 ${c.rating} 星`">
                  ★ {{ c.rating }}
                </span>
              </div>

              <div class="time-block mono">
                <span>{{ formatDateTime(c.created) }}</span>
                <span v-if="c.edited" class="edited-tag">(已编辑)</span>
              </div>
            </header>

            <blockquote v-if="c.reply_to_floor > 0" class="quote-box">
              <div class="quote-meta mono">
                回复 #{{ c.reply_to_floor }} 楼 @{{ c.reply_to_author || "观星者" }}
              </div>
              <div v-if="c.reply_to_excerpt" class="quote-body">{{ c.reply_to_excerpt }}</div>
            </blockquote>

            <div v-if="editingId === c.id" class="edit-box">
              <textarea v-model="editContent" rows="3" maxlength="2000" class="form-textarea"></textarea>
              <div class="edit-actions">
                <button type="button" class="btn btn-primary btn-xs" :disabled="savingEdit" @click="saveEdit(c)">
                  {{ savingEdit ? "保存中..." : "保存修改" }}
                </button>
                <button type="button" class="btn btn-ghost btn-xs" @click="cancelEdit">取消</button>
              </div>
            </div>

            <p v-else class="comment-body">{{ c.content }}</p>

            <footer class="comment-actions">
              <button
                type="button"
                class="action-pill mono"
                :class="{ liked: myLikesSet.has(c.id) }"
                :disabled="likeBusyId === c.id"
                @click="toggleLike(c)"
              >
                <span>{{ myLikesSet.has(c.id) ? "♥" : "♡" }}</span>
                <span>{{ summary.like_counts?.[c.id] || 0 }}</span>
              </button>

              <button
                v-if="work.allow_comments !== false || isStaff"
                type="button"
                class="action-pill"
                @click="startReply(c)"
              >
                回复
              </button>

              <button
                v-if="isStaff && currentUser && currentUser.id === c.user && editingId !== c.id"
                type="button"
                class="action-pill"
                @click="startEdit(c)"
              >
                编辑
              </button>

              <button
                v-if="isStaff"
                type="button"
                class="action-pill"
                @click="togglePinComment(c)"
              >
                {{ c.pinned ? "取消置顶" : "置顶" }}
              </button>

              <button
                v-if="isStaff"
                type="button"
                class="action-pill danger"
                @click="deleteComment(c)"
              >
                删除
              </button>
            </footer>
          </article>
        </div>

        <div v-if="totalCommentPages > 1" class="pager">
          <button type="button" class="btn btn-sm" :disabled="commentPage <= 1" @click="goCommentPage(commentPage - 1)">
            上一页
          </button>
          <span class="pager-info mono">第 {{ commentPage }} / {{ totalCommentPages }} 页</span>
          <button
            type="button"
            class="btn btn-sm"
            :disabled="commentPage >= totalCommentPages"
            @click="goCommentPage(commentPage + 1)"
          >
            下一页
          </button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import DOMPurify from "dompurify";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import {
  currentUser,
  extractErrorMessage,
  fileUrl,
  formatDateTime,
  getOrCreateVoterToken,
  isStaffUser,
  pb,
} from "../api/pb";
import EmptyState from "../components/EmptyState.vue";
import PageBackBar from "../components/PageBackBar.vue";
import StarRating from "../components/StarRating.vue";

const COMMENTS_PER_PAGE = 20;

const SCIFI_CODENAMES = [
  "红岸听风", "曲率旅人", "猎户座信使", "图灵观测员", "银心拾荒者", "面壁思考者",
  "拉格朗日点", "星环守望者", "赛博图书员", "熵增观察者", "时间箭旅人", "半人马过客",
  "戴森球学徒", "深空电台员", "量子幽灵", "重力井漫步", "银河漫游者", "轨道测绘员",
  "光锥捕手", "巴别塔译者", "费米提问者", "星云记录官", "仿生梦行者", "苍白蓝点",
  "脉冲星听众", "超空间航手", "碳基思考者", "硅基旁观者", "黑石碑凝视", "索拉里斯客",
  "太空电梯员", "木卫二潜者", "泰坦星来客", "跃迁引擎手", "双星系统客", "阿西莫夫迷",
  "南湖观星人", "星海漂流瓶", "零重力读者", "暗物质寻踪", "虫洞绘图师", "末日钟校准",
  "光子邮差", "地外信号员", "火星植物学", "星舰轮机手", "奇点守门人", "远航日志员",
];

const route = useRoute();
const isStaff = computed(() => isStaffUser(currentUser.value));

const loading = ref(true);
const loadError = ref("");
const work = ref(null);
const summary = ref({
  avg_rating: 0,
  rating_count: 0,
  comment_count: 0,
  distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  my_rating: 0,
  my_callsign: "",
  like_counts: {},
  my_likes: [],
});

const ratingBusy = ref(false);
const rateFeedback = ref("");
const rateError = ref(false);

const commentsLoading = ref(false);
const comments = ref([]);
const commentPage = ref(1);
const totalCommentPages = ref(1);
const commentFilter = ref("all"); // all | rated
const commentSort = ref("floor"); // floor | newest

const composerRef = ref(null);
const replyTarget = ref(null);
const draftRating = ref(0);
const draftContent = ref("");
const guestNickname = ref("");
try {
  guestNickname.value = (window.localStorage.getItem("hbut-sf-guest-nick") || "").trim().slice(0, 20);
} catch (_) {}

function rollSciFiCodename() {
  const pool = SCIFI_CODENAMES.filter((n) => n !== guestNickname.value);
  const picked = pool[Math.floor(Math.random() * pool.length)] || SCIFI_CODENAMES[0];
  guestNickname.value = picked;
  try {
    window.localStorage.setItem("hbut-sf-guest-nick", picked);
  } catch (_) {}
}

function formatAuthorLabel(comment) {
  const name = comment?.author_name || "观星者";
  return comment?.author_tag ? `${name} · ${comment.author_tag}` : name;
}
const submittingComment = ref(false);
const commentFeedback = ref("");
const commentError = ref(false);

const editingId = ref("");
const editContent = ref("");
const savingEdit = ref(false);
const likeBusyId = ref("");

const coverSrc = computed(() => (work.value ? fileUrl(work.value, work.value.cover) : ""));

const safeContent = computed(() => {
  const raw = work.value?.content || "";
  return DOMPurify.sanitize(raw, {
    USE_PROFILES: { html: true },
  });
});

const hasRichContent = computed(() => {
  const stripped = safeContent.value.replace(/<[^>]*>/g, "").trim();
  return stripped.length > 0 || safeContent.value.includes("<img");
});

const myLikesSet = computed(() => new Set(summary.value.my_likes || []));

function starPct(star) {
  const total = summary.value.rating_count || 0;
  if (total === 0) return 0;
  const count = summary.value.distribution?.[star] || 0;
  return Math.round((count / total) * 100);
}

function excerptText(text, max = 50) {
  const single = String(text || "").replace(/\s+/g, " ").trim();
  return single.length > max ? single.slice(0, max) + "…" : single;
}

async function loadSummary() {
  if (!work.value) return;
  const res = await pb.send(`/api/works/${work.value.id}/summary`, {
    method: "GET",
    headers: { "X-Voter-Token": getOrCreateVoterToken() },
  });
  summary.value = res;
  if (!draftContent.value && res.my_rating > 0 && draftRating.value === 0) {
    draftRating.value = res.my_rating;
  }
}

async function loadComments() {
  if (!work.value) return;
  commentsLoading.value = true;
  try {
    const filterParts = [`work = "${work.value.id}"`];
    if (commentFilter.value === "rated") {
      filterParts.push("rating > 0");
    }
    const sortExpr = commentSort.value === "newest" ? "-pinned,-created" : "-pinned,floor,created";
    const res = await pb.collection("work_comments").getList(commentPage.value, COMMENTS_PER_PAGE, {
      filter: filterParts.join(" && "),
      sort: sortExpr,
    });
    comments.value = res.items;
    totalCommentPages.value = Math.max(1, res.totalPages || 1);
  } catch (_) {
    comments.value = [];
  } finally {
    commentsLoading.value = false;
  }
}

async function loadAll() {
  loading.value = true;
  loadError.value = "";
  try {
    const rec = await pb.collection("works").getOne(route.params.id);
    work.value = rec;
    await Promise.all([loadSummary(), loadComments()]);
  } catch (_) {
    loadError.value = "该作品不存在或尚未公开发布。";
  } finally {
    loading.value = false;
  }
}

async function submitStarRating(stars) {
  if (!work.value || ratingBusy.value) return;
  ratingBusy.value = true;
  rateFeedback.value = "";
  rateError.value = false;
  try {
    const res = await pb.send(`/api/works/${work.value.id}/rate`, {
      method: "POST",
      body: {
        stars,
        voter_token: getOrCreateVoterToken(),
      },
    });
    summary.value = {
      ...summary.value,
      my_rating: res.my_rating,
      avg_rating: res.avg_rating,
      rating_count: res.rating_count,
      distribution: res.distribution,
    };
    draftRating.value = res.my_rating || 0;
    rateFeedback.value = stars === 0 ? "已清除你的星级评分" : `已保存评分：${stars} 颗星`;
  } catch (err) {
    rateError.value = true;
    rateFeedback.value = extractErrorMessage(err, "保存评分失败");
  } finally {
    ratingBusy.value = false;
  }
}

function changeCommentFilter(next) {
  commentFilter.value = next;
  commentPage.value = 1;
  loadComments();
}

function reloadCommentsFirstPage() {
  commentPage.value = 1;
  loadComments();
}

function goCommentPage(p) {
  commentPage.value = p;
  loadComments();
}

function startReply(comment) {
  replyTarget.value = comment;
  composerRef.value?.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function submitComment() {
  if (!work.value || submittingComment.value) return;
  const text = draftContent.value.trim();
  if (text.length < 2) {
    commentError.value = true;
    commentFeedback.value = "评论内容至少需要 2 个字";
    return;
  }

  submittingComment.value = true;
  commentFeedback.value = "";
  commentError.value = false;

  try {
    if (!isStaff.value) {
      try {
        window.localStorage.setItem("hbut-sf-guest-nick", guestNickname.value.trim().slice(0, 20));
      } catch (_) {}
    }
    await pb.send(`/api/works/${work.value.id}/comments`, {
      method: "POST",
      body: {
        content: text,
        rating: draftRating.value || 0,
        parent: replyTarget.value?.id || "",
        author_name: isStaff.value ? "" : guestNickname.value.trim(),
        voter_token: getOrCreateVoterToken(),
      },
    });
    draftContent.value = "";
    replyTarget.value = null;
    commentFeedback.value = "评论发布成功";
    if (commentSort.value === "newest") {
      commentPage.value = 1;
    }
    await Promise.all([loadSummary(), loadComments()]);
    if (commentSort.value === "floor" && totalCommentPages.value > commentPage.value) {
      commentPage.value = totalCommentPages.value;
      await loadComments();
    }
  } catch (err) {
    commentError.value = true;
    commentFeedback.value =
      err?.status === 429
        ? extractErrorMessage(err, "发言太快了，请稍等片刻后再试")
        : extractErrorMessage(err, "评论发布失败");
  } finally {
    submittingComment.value = false;
  }
}

function startEdit(comment) {
  editingId.value = comment.id;
  editContent.value = comment.content || "";
}

function cancelEdit() {
  editingId.value = "";
  editContent.value = "";
}

async function saveEdit(comment) {
  const next = editContent.value.trim();
  if (next.length < 2) {
    alert("评论内容至少需要 2 个字");
    return;
  }
  savingEdit.value = true;
  try {
    await pb.collection("work_comments").update(comment.id, { content: next });
    cancelEdit();
    await loadComments();
  } catch (err) {
    alert(extractErrorMessage(err, "保存失败"));
  } finally {
    savingEdit.value = false;
  }
}

async function deleteComment(comment) {
  if (!confirm(`确定删除 #${comment.floor} 楼的这条评论吗？`)) return;
  try {
    await pb.collection("work_comments").delete(comment.id);
    await Promise.all([loadSummary(), loadComments()]);
  } catch (err) {
    alert(extractErrorMessage(err, "删除失败"));
  }
}

async function togglePinComment(comment) {
  try {
    await pb.collection("work_comments").update(comment.id, {
      content: comment.content,
      pinned: !comment.pinned,
    });
    await loadComments();
  } catch (err) {
    alert(extractErrorMessage(err, "置顶操作失败"));
  }
}

async function toggleLike(comment) {
  if (likeBusyId.value === comment.id) return;

  likeBusyId.value = comment.id;
  try {
    const res = await pb.send(`/api/work-comments/${comment.id}/like`, {
      method: "POST",
      body: { voter_token: getOrCreateVoterToken() },
    });
    const nextCounts = { ...(summary.value.like_counts || {}), [comment.id]: res.likes_count };
    const likesArr = new Set(summary.value.my_likes || []);
    if (res.liked) likesArr.add(comment.id);
    else likesArr.delete(comment.id);

    summary.value = {
      ...summary.value,
      like_counts: nextCounts,
      my_likes: Array.from(likesArr),
    };
  } catch (err) {
    alert(extractErrorMessage(err, "点赞失败"));
  } finally {
    likeBusyId.value = "";
  }
}

onMounted(loadAll);
</script>

<style scoped>
.detail-wrap {
  max-width: 960px;
}

.showcase-card {
  padding: 24px;
  margin-bottom: 22px;
}

.showcase-grid {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.showcase-grid.no-cover {
  grid-template-columns: minmax(0, 1fr);
}

.showcase-cover {
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--bg-deep);
}

.showcase-cover img {
  width: 100%;
  height: auto;
  max-height: 440px;
  object-fit: contain;
  display: block;
}

.badges-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.work-title {
  margin: 0 0 10px;
  font-size: clamp(22px, 3vw, 30px);
  line-height: 1.25;
}

.creator-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13.5px;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.creator-label {
  color: var(--text-muted);
}

.creator-val {
  color: var(--text-primary);
  font-weight: 600;
}

.ext-link {
  margin-left: auto;
  font-size: 12.5px;
  font-weight: 600;
}

.work-summary {
  margin: 0;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.65;
}

.divider-line {
  height: 1px;
  background: var(--border-subtle);
  margin: 18px 0;
}

/* Star Rating Box */
.rating-box {
  padding: 22px 24px;
  margin-bottom: 22px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 26px;
  align-items: start;
}

.score-hero {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 10px 0 16px;
}

.score-big {
  font-size: 42px;
  font-weight: 800;
  line-height: 1;
  color: var(--accent-amber);
}

.score-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.score-sub {
  font-size: 12px;
  color: var(--text-secondary);
}

.dist-list {
  display: grid;
  gap: 7px;
}

.dist-row {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 34px;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}

.dist-label {
  color: var(--text-secondary);
}

.dist-track {
  height: 7px;
  border-radius: 999px;
  background: var(--bg-track);
  overflow: hidden;
}

.dist-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--star-color), var(--accent-amber));
  transition: width 0.3s ease;
}

.dist-count {
  text-align: right;
  color: var(--text-muted);
}

.my-rating-col {
  padding-left: 24px;
  border-left: 1px solid var(--border-subtle);
}

.my-rating-col h3 {
  margin: 6px 0 12px;
  font-size: 17px;
}

.rate-hint {
  margin: 0 0 14px;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.interactive-stars {
  padding: 10px 0;
}

.rate-actions {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.my-score-tag {
  font-size: 12px;
  color: var(--accent-green);
}

.rate-hint-inline {
  font-size: 12.5px;
  color: var(--text-muted);
}

/* Forum Section */
.forum-section {
  padding: 24px;
}

.forum-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.forum-title {
  margin: 4px 0 0;
  font-size: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.count-pill {
  font-size: 12px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-mid);
  color: var(--accent-cyan);
  background: var(--accent-cyan-dim);
}

.forum-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.sort-select {
  width: 138px;
}

.composer-box {
  margin-bottom: 22px;
  padding: 16px;
  border-radius: var(--radius-md);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
}

.composer-gate {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 13.5px;
  color: var(--text-secondary);
}

.composer-form {
  display: grid;
  gap: 12px;
}

.reply-banner {
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--accent-cyan-dim);
  border: 1px solid var(--border-accent-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: var(--accent-cyan);
}

.composer-star-row,
.guest-nick-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.guest-nick-controls {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.guest-nick-input {
  width: 200px;
  max-width: 100%;
  padding: 6px 12px;
  font-size: 13.5px;
}

.dice-btn {
  white-space: nowrap;
}

.nick-preview {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-secondary);
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
}

.nick-preview strong {
  color: var(--text-primary);
  font-weight: 600;
}

.preview-label {
  color: var(--text-muted);
}

.callsign-pill {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  background: var(--bg-surface-inset);
  border: 1px solid var(--border-subtle);
  padding: 1px 6px;
  border-radius: 4px;
}

.composer-star-label {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.composer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.char-count {
  font-size: 12px;
  color: var(--text-muted);
}

.char-count.warn {
  color: var(--accent-amber);
}

.thread-list {
  display: grid;
  gap: 14px;
}

.thread-skeleton {
  display: grid;
  gap: 12px;
}

.comment-card {
  padding: 16px 18px;
  border-radius: var(--radius-md);
  background: var(--bg-surface-sub);
  border: 1px solid var(--border-subtle);
}

.comment-card.is-pinned {
  border-color: var(--border-amber);
  background: var(--bg-pinned-card);
}

.comment-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.author-block {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.floor-tag {
  font-size: 11.5px;
  color: var(--accent-cyan);
  background: var(--accent-cyan-dim);
  padding: 2px 8px;
  border-radius: 6px;
}

.avatar-dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  background: var(--accent-violet-dim);
  color: var(--accent-violet);
  border: 1px solid var(--border-violet-soft);
}

.author-name {
  font-size: 14px;
  color: var(--text-primary);
}

.inline-star {
  font-size: 12px;
  font-weight: 700;
  color: var(--accent-amber);
  background: var(--accent-amber-dim);
  padding: 2px 8px;
  border-radius: 999px;
}

.time-block {
  font-size: 11.5px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}

.edited-tag {
  color: var(--text-secondary);
}

.quote-box {
  margin: 0 0 10px;
  padding: 8px 12px;
  border-left: 3px solid var(--accent-cyan);
  border-radius: 0 8px 8px 0;
  background: var(--bg-callout);
}

.quote-meta {
  font-size: 11.5px;
  color: var(--accent-cyan);
  margin-bottom: 3px;
}

.quote-body {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.comment-body {
  margin: 0 0 12px;
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--text-primary);
  white-space: pre-wrap;
  word-break: break-word;
}

.edit-box {
  display: grid;
  gap: 8px;
  margin-bottom: 10px;
}

.edit-actions {
  display: flex;
  gap: 8px;
}

.comment-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.action-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: transparent;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all var(--transition);
}

.action-pill:hover:not(:disabled) {
  border-color: var(--border-glow);
  color: var(--accent-cyan);
}

.action-pill-static {
  cursor: default;
}

.action-pill-static:hover {
  border-color: var(--border-subtle);
  color: var(--text-secondary);
}

.action-pill.liked {
  border-color: var(--border-red-soft);
  background: var(--accent-red-dim);
  color: var(--accent-red);
}

.action-pill.danger:hover:not(:disabled) {
  border-color: var(--border-red-soft);
  color: var(--accent-red);
}

.alert-sm {
  margin: 4px 0 0;
  padding: 8px 12px;
  font-size: 13px;
}

.btn-sm {
  padding: 7px 14px;
  font-size: 13px;
}

.btn-xs {
  padding: 4px 10px;
  font-size: 12px;
}

.pager {
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.pager-info {
  font-size: 12.5px;
  color: var(--text-secondary);
}

@media (max-width: 780px) {
  .showcase-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .showcase-cover {
    max-width: 240px;
  }
  .rating-box {
    grid-template-columns: minmax(0, 1fr);
  }
  .my-rating-col {
    padding-left: 0;
    padding-top: 18px;
    border-left: none;
    border-top: 1px solid var(--border-subtle);
  }
}
</style>
