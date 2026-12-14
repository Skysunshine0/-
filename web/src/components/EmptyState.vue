<template>
  <div class="panel hud-frame empty-state">
    <div class="empty-icon" aria-hidden="true">
      <!-- Radar -->
      <svg v-if="variant === 'radar'" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="24" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5" />
        <circle cx="32" cy="32" r="15" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="3 3" />
        <circle cx="32" cy="32" r="5" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5" />
        <line x1="32" y1="32" x2="50" y2="16" stroke="var(--accent-amber)" stroke-width="1.8" stroke-linecap="round" />
        <circle cx="50" cy="16" r="2.5" fill="var(--accent-amber)" />
      </svg>

      <!-- Orbit -->
      <svg v-else-if="variant === 'orbit'" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="10" stroke="currentColor" stroke-width="1.6" />
        <ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(-24 32 32)" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.5" />
        <ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(28 32 32)" stroke="var(--accent-amber)" stroke-opacity="0.6" stroke-width="1.4" stroke-dasharray="4 3" />
        <circle cx="32" cy="32" r="3" fill="currentColor" />
      </svg>

      <!-- Ballot -->
      <svg v-else-if="variant === 'ballot'" viewBox="0 0 64 64" fill="none">
        <rect x="14" y="12" width="36" height="40" rx="6" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.6" />
        <line x1="22" y1="24" x2="42" y2="24" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.6" stroke-linecap="round" />
        <line x1="22" y1="33" x2="38" y2="33" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.6" stroke-linecap="round" />
        <path d="M23 42l4 4 10-10" stroke="var(--accent-amber)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>

      <!-- Zine -->
      <svg v-else-if="variant === 'zine'" viewBox="0 0 64 64" fill="none">
        <path d="M14 14h16a4 4 0 0 1 4 4v32a3 3 0 0 0-3-3H14V14Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M50 14H34a4 4 0 0 0-4 4v32a3 3 0 0 1 3-3h17V14Z" stroke="currentColor" stroke-opacity="0.65" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M39 14v13l3.5-2.5L46 27V14" stroke="var(--accent-amber)" stroke-width="1.6" stroke-linejoin="round" />
        <circle cx="22" cy="25" r="2.2" fill="var(--accent-amber)" />
        <line x1="19" y1="33" x2="27" y2="33" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.5" stroke-linecap="round" />
        <line x1="19" y1="39" x2="25" y2="39" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.5" stroke-linecap="round" />
      </svg>

      <!-- Lock -->
      <svg v-else viewBox="0 0 64 64" fill="none">
        <rect x="16" y="28" width="32" height="24" rx="5" stroke="currentColor" stroke-width="1.6" />
        <path d="M23 28v-6a9 9 0 0 1 18 0v6" stroke="var(--accent-amber)" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="32" cy="39" r="3" fill="currentColor" />
        <line x1="32" y1="42" x2="32" y2="46" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      </svg>
    </div>

    <div v-if="code" class="empty-code mono">{{ code }}</div>
    <h3>{{ title }}</h3>
    <p v-if="description">{{ description }}</p>

    <div v-if="$slots.default" class="empty-actions">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  variant: { type: String, default: "radar" },
  code: { type: String, default: "" },
  title: { type: String, required: true },
  description: { type: String, default: "" },
});
</script>

<style scoped>
.empty-code {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--accent-cyan);
  opacity: 0.85;
}

.empty-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
</style>
