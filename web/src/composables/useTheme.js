import { computed, ref } from "vue";

export const THEME_STORAGE_KEY = "hbut-sf-theme";
const THEME_COLORS = {
  dark: "#05070e",
  light: "#f5f1e8",
};

function readStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch (_) {
    // Ignore storage errors in restricted webviews
  }
  return "dark";
}

const theme = ref("dark");
let initialized = false;

function applyThemeToDom(nextTheme) {
  const safeTheme = nextTheme === "light" ? "light" : "dark";
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.dataset.theme = safeTheme;
  root.style.colorScheme = safeTheme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", THEME_COLORS[safeTheme]);
  }
}

export function initTheme() {
  if (initialized) return;
  initialized = true;

  const initial = typeof window !== "undefined" ? readStoredTheme() : "dark";
  theme.value = initial;
  applyThemeToDom(initial);

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const synced = event.newValue === "light" ? "light" : "dark";
      theme.value = synced;
      applyThemeToDom(synced);
    });
  }
}

export function setTheme(nextTheme) {
  const safeTheme = nextTheme === "light" ? "light" : "dark";
  theme.value = safeTheme;
  applyThemeToDom(safeTheme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
  } catch (_) {
    // Ignore storage errors in restricted webviews
  }
}

export function toggleTheme() {
  setTheme(theme.value === "light" ? "dark" : "light");
}

export function useTheme() {
  if (!initialized && typeof window !== "undefined") {
    initTheme();
  }
  return {
    theme,
    isLight: computed(() => theme.value === "light"),
    isDark: computed(() => theme.value !== "light"),
    setTheme,
    toggleTheme,
  };
}
