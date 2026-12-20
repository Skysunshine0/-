import PocketBase from "pocketbase";
import { ref } from "vue";

const baseUrl = import.meta.env.VITE_PB_URL || window.location.origin;
export const pb = new PocketBase(baseUrl);
pb.autoCancellation(false);

// Purge expired or non-staff cached auth on startup so public visitors never see stale state.
if (!pb.authStore.isValid || !isStaffUser(pb.authStore.record)) {
  if (pb.authStore.token || pb.authStore.record) {
    pb.authStore.clear();
  }
}

export const currentUser = ref(pb.authStore.isValid && isStaffUser(pb.authStore.record) ? pb.authStore.record : null);

pb.authStore.onChange(() => {
  currentUser.value =
    pb.authStore.isValid && isStaffUser(pb.authStore.record) ? pb.authStore.record : null;
});

// If a stale or revoked token triggers 401 on any API request, silently clear local auth
// without forcing public visitors to redirect to a login page.
pb.afterSend = (response, data) => {
  if (response?.status === 401 && (pb.authStore.isValid || pb.authStore.token || pb.authStore.record)) {
    pb.authStore.clear();
    currentUser.value = null;
  }
  return data;
};

export async function refreshAuth() {
  if (!pb.authStore.isValid) {
    if (pb.authStore.token || pb.authStore.record) {
      pb.authStore.clear();
    }
    currentUser.value = null;
    return null;
  }
  try {
    const res = await pb.collection("users").authRefresh({ expand: "college" });
    if (!isStaffUser(res.record)) {
      pb.authStore.clear();
      currentUser.value = null;
      return null;
    }
    currentUser.value = res.record;
    return res.record;
  } catch (_) {
    pb.authStore.clear();
    currentUser.value = null;
    return null;
  }
}

export function getOrCreateVoterToken() {
  const key = "scifi-club-voter-token";
  try {
    let existing = window.localStorage.getItem(key);
    if (existing && existing.length >= 16) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID() + "-" + Date.now().toString(36)
        : "v-" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.localStorage.setItem(key, generated);
    return generated;
  } catch (_) {
    return "ephemeral-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

export function logout() {
  pb.authStore.clear();
  currentUser.value = null;
}

export function fileUrl(record, filename, thumb = "") {
  if (!record || !filename) return "";
  return pb.files.getURL(record, filename, thumb ? { thumb } : undefined);
}

export function parsePbDate(str) {
  if (!str) return null;
  const iso = str.includes("T") ? str : str.replace(" ", "T");
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateTime(str) {
  const d = parsePbDate(str);
  if (!d) return "待定";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatShortDate(str) {
  const d = parsePbDate(str);
  if (!d) return "待定";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function getTimePhase(startStr, endStr, now = Date.now()) {
  const s = parsePbDate(startStr)?.getTime() ?? 0;
  const e = parsePbDate(endStr)?.getTime() ?? 0;
  if (now < s) return "upcoming";
  if (now >= s && now < e) return "ongoing";
  return "ended";
}

export function formatCountdown(targetStr, now = Date.now()) {
  const target = parsePbDate(targetStr)?.getTime();
  if (!target) return "待定";
  const diff = target - now;
  if (diff <= 0) return "已截止";
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return "即将截止";
  if (mins < 60) return `剩余 ${mins} 分钟`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `剩余 ${hours} 小时 ${mins % 60} 分`;
  const days = Math.floor(hours / 24);
  return `剩余 ${days} 天 ${hours % 24} 小时`;
}

export function getTimeProgress(startStr, endStr, now = Date.now()) {
  const s = parsePbDate(startStr)?.getTime() ?? 0;
  const e = parsePbDate(endStr)?.getTime() ?? 0;
  if (!s || !e || e <= s) return 0;
  if (now <= s) return 0;
  if (now >= e) return 100;
  return Math.round(((now - s) / (e - s)) * 100);
}

export const USER_STATUS_META = {
  incomplete: { label: "资料未完善", badge: "badge-amber" },
  pending: { label: "待管理员审核", badge: "badge-amber" },
  approved: { label: "已认证社员", badge: "badge-green" },
  rejected: { label: "审核未通过（可修改重提）", badge: "badge-red" },
  banned: { label: "已封禁", badge: "badge-red" },
};

export function extractErrorMessage(err, fallback = "操作失败，请稍后重试") {
  if (!err) return fallback;
  const data = err.response?.data || err.data?.data;
  if (data && typeof data === "object") {
    const firstKey = Object.keys(data)[0];
    if (firstKey && data[firstKey]?.message) {
      const fieldMap = {
        email: "邮箱",
        student_id: "学号",
        qq: "QQ 号",
        oldPassword: "当前密码",
        newPassword: "新密码",
        confirmPassword: "确认新密码",
        password: "密码",
        passwordConfirm: "确认密码",
        name: "昵称",
        college: "学院",
      };
      const label = fieldMap[firstKey] || firstKey;
      return `${label}：${data[firstKey].message}`;
    }
  }
  return err.response?.message || err.message || fallback;
}

export function isStaffUser(user) {
  return Boolean(
    user &&
      user.status === "approved" &&
      (user.role === "admin" || user.role === "officer")
  );
}

export function isAdminUser(user) {
  return Boolean(user && user.status === "approved" && user.role === "admin");
}

export function toDatetimeLocal(pbStr) {
  const d = parsePbDate(pbStr);
  if (!d) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocal(localStr) {
  if (!localStr) return "";
  const d = new Date(localStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString();
}

export function plainOrHtmlToHtml(text) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  if (/<(p|div|ul|ol|li|h[1-6]|blockquote|br)\b/i.test(raw)) {
    return raw;
  }
  const escapeHtml = (s) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  return raw
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export function htmlToEditableText(html) {
  const raw = String(html || "").trim();
  if (!raw) return "";
  if (!/<[^>]+>/.test(raw)) return raw;
  // Keep simple paragraph HTML readable if it only uses <p> and <br>
  const onlySimpleParagraphs = /^(<p>([\s\S]*?)<\/p>)+$/i.test(raw) && !/<(?!\/?p\b|br\s*\/?>)[a-z]/i.test(raw);
  if (onlySimpleParagraphs) {
    return raw
      .replace(/<\/p>\s*<p>/gi, "\n\n")
      .replace(/^<p>/i, "")
      .replace(/<\/p>$/i, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  }
  return raw;
}

export const siteSettings = ref({
  zine_public: false,
  loaded: false,
  zineRecordId: "",
});

let settingsPromise = null;

export async function loadSiteSettings(force = false) {
  if (siteSettings.value.loaded && !force) return siteSettings.value;
  if (settingsPromise && !force) return settingsPromise;

  settingsPromise = (async () => {
    try {
      const list = await pb.collection("site_settings").getFullList();
      const zineRec = list.find((item) => item.key === "zine_public");
      siteSettings.value = {
        zine_public: zineRec?.value === "true",
        loaded: true,
        zineRecordId: zineRec?.id || "",
      };
    } catch (_) {
      siteSettings.value = {
        ...siteSettings.value,
        zine_public: false,
        loaded: true,
      };
    } finally {
      settingsPromise = null;
    }
    return siteSettings.value;
  })();

  return settingsPromise;
}

export function canAccessZine(user = currentUser.value) {
  return Boolean(siteSettings.value.zine_public || isStaffUser(user));
}
