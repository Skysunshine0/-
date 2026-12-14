import { createRouter, createWebHistory } from "vue-router";
import { isStaffUser, pb } from "../api/pb";

import HomeView from "../views/HomeView.vue";
import EventsView from "../views/EventsView.vue";
import EventDetailView from "../views/EventDetailView.vue";
import PollsView from "../views/PollsView.vue";
import PollDetailView from "../views/PollDetailView.vue";
import ZineView from "../views/ZineView.vue";
import ZineIssueView from "../views/ZineIssueView.vue";
import ZineArticleView from "../views/ZineArticleView.vue";
import ReviewsView from "../views/ReviewsView.vue";
import ReviewDetailView from "../views/ReviewDetailView.vue";
import AdminView from "../views/AdminView.vue";
import LoginView from "../views/LoginView.vue";
import ProfileView from "../views/ProfileView.vue";
import AboutView from "../views/AboutView.vue";
import PrivacyView from "../views/PrivacyView.vue";
import NotFoundView from "../views/NotFoundView.vue";

const routes = [
  { path: "/", name: "home", component: HomeView, meta: { title: "首页" } },
  { path: "/events", name: "events", component: EventsView, meta: { title: "社团活动" } },
  { path: "/events/:id", name: "event-detail", component: EventDetailView, meta: { title: "活动详情" } },
  { path: "/polls", name: "polls", component: PollsView, meta: { title: "作品投票" } },
  { path: "/polls/:id", name: "poll-detail", component: PollDetailView, meta: { title: "投票详情" } },
  { path: "/reviews", name: "reviews", component: ReviewsView, meta: { title: "作品评鉴" } },
  { path: "/reviews/:id", name: "review-detail", component: ReviewDetailView, meta: { title: "作品详情与评议" } },
  { path: "/zine", name: "zine", component: ZineView, meta: { title: "协会社刊" } },
  { path: "/zine/:id", name: "zine-issue", component: ZineIssueView, meta: { title: "社刊目录" } },
  { path: "/zine/:id/read/:articleId", name: "zine-article", component: ZineArticleView, meta: { title: "社刊阅读" } },
  { path: "/about", name: "about", component: AboutView, meta: { title: "关于协会" } },
  { path: "/privacy", name: "privacy", component: PrivacyView, meta: { title: "隐私说明" } },

  // Hidden management-only routes
  { path: "/admin/login", name: "admin-login", component: LoginView, meta: { title: "管理层登录" } },
  { path: "/login", redirect: "/" },
  { path: "/me", name: "me", component: ProfileView, meta: { title: "管理层账号设置", requiresStaff: true } },
  { path: "/admin", name: "admin", component: AdminView, meta: { title: "管理后台", requiresStaff: true } },

  { path: "/:pathMatch(.*)*", name: "not-found", component: NotFoundView, meta: { title: "信号丢失" } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach((to) => {
  document.title = to.meta?.title
    ? `${to.meta.title} · 湖北工业大学科幻协会`
    : "湖北工业大学科幻协会 · 星海观测站";

  if (to.meta?.requiresStaff && (!pb.authStore.isValid || !isStaffUser(pb.authStore.record))) {
    return { name: "admin-login", query: { redirect: to.fullPath } };
  }
});

export default router;
