<template>
  <div class="star-rating" :class="[`size-${size}`, { readonly }]">
    <div
      class="stars-row"
      :role="readonly ? 'img' : 'radiogroup'"
      :aria-label="readonly ? `评分 ${displayValue} 分（满分 5 星）` : '作品星级评分（满分 5 星）'"
      @mouseleave="hoverStars = 0"
    >
      <template v-for="n in 5" :key="n">
        <span v-if="readonly" class="star-slot">
          <svg class="star-svg" viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient :id="`star-grad-${uid}-${n}`" x1="0" y1="0" x2="1" y2="0">
                <stop :offset="`${starFillPct(n)}%`" class="star-stop-lit" />
                <stop :offset="`${starFillPct(n)}%`" class="star-stop-empty" />
              </linearGradient>
            </defs>
            <path
              class="star-readonly-path"
              :d="STAR_PATH"
              :fill="`url(#star-grad-${uid}-${n})`"
              stroke-width="1"
              stroke-linejoin="round"
            />
          </svg>
        </span>

        <button
          v-else
          type="button"
          class="star-btn"
          :class="{ lit: n <= activeStars }"
          :aria-checked="modelValue === n"
          :aria-label="`${n} 颗星：${STAR_LABELS[n]}`"
          :disabled="disabled"
          role="radio"
          @mouseenter="hoverStars = n"
          @focus="hoverStars = n"
          @blur="hoverStars = 0"
          @click="selectStar(n)"
        >
          <svg class="star-svg" viewBox="0 0 24 24" aria-hidden="true">
            <path
              class="star-interactive-path"
              :class="{ 'is-lit': n <= activeStars }"
              :d="STAR_PATH"
              stroke-width="1.2"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </template>
    </div>

    <span v-if="showLabel" class="star-label mono">
      <template v-if="activeStars > 0">
        {{ activeStars }} 星 · {{ STAR_LABELS[activeStars] }}
      </template>
      <template v-else>
        点击星标打分
      </template>
    </span>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

let nextUid = 0;

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  readonly: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: "md" }, // sm | md | lg
  showLabel: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue", "change"]);

const STAR_PATH =
  "M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z";

const STAR_LABELS = {
  1: "劝退",
  2: "较差",
  3: "还行",
  4: "推荐",
  5: "力荐",
};

const uid = `${++nextUid}-${Math.random().toString(36).slice(2, 6)}`;
const hoverStars = ref(0);

const displayValue = computed(() => {
  const num = Number(props.modelValue) || 0;
  return Math.max(0, Math.min(5, num));
});

const activeStars = computed(() => hoverStars.value || Math.round(displayValue.value));

function starFillPct(index) {
  const diff = displayValue.value - (index - 1);
  if (diff <= 0) return 0;
  if (diff >= 1) return 100;
  return Math.round(diff * 100);
}

function selectStar(n) {
  if (props.readonly || props.disabled) return;
  const next = props.allowClear && props.modelValue === n ? 0 : n;
  emit("update:modelValue", next);
  emit("change", next);
}
</script>

<style scoped>
.star-rating {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.stars-row {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.star-slot,
.star-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: transparent;
}

.star-btn {
  cursor: pointer;
  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), filter 0.16s ease;
}

.star-stop-lit {
  stop-color: var(--star-color);
}

.star-stop-empty {
  stop-color: var(--star-empty);
}

.star-readonly-path {
  stroke: var(--star-stroke-soft);
}

.star-interactive-path {
  fill: var(--star-empty);
  stroke: var(--star-empty-stroke);
}

.star-interactive-path.is-lit {
  fill: var(--star-color);
  stroke: var(--star-color);
}

.star-btn:hover:not(:disabled) {
  transform: scale(1.16);
  filter: drop-shadow(0 0 8px rgba(245, 165, 36, 0.5));
}

:root[data-theme="light"] .star-btn:hover:not(:disabled) {
  filter: none;
}

.star-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.star-btn.lit .star-svg {
  filter: drop-shadow(0 0 6px rgba(245, 165, 36, 0.32));
}

:root[data-theme="light"] .star-btn.lit .star-svg {
  filter: none;
}

.size-sm .star-svg {
  width: 15px;
  height: 15px;
}

.size-md .star-svg {
  width: 20px;
  height: 20px;
}

.size-lg .star-svg {
  width: 28px;
  height: 28px;
}

.size-lg .stars-row {
  gap: 6px;
}

.star-label {
  font-size: 12.5px;
  color: var(--accent-amber);
  font-weight: 600;
}
</style>
