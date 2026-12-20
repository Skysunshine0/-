<template>
  <div class="panel empty-state">
    <div class="empty-icon" aria-hidden="true">
      <!-- Orbital coordinate reticle -->
      <svg v-if="variant === 'radar'" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="22" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.2" />
        <circle cx="32" cy="32" r="12" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.1" stroke-dasharray="2 3" />
        <line x1="6" y1="32" x2="58" y2="32" stroke="currentColor" stroke-opacity="0.28" stroke-width="1" />
        <line x1="32" y1="6" x2="32" y2="58" stroke="currentColor" stroke-opacity="0.28" stroke-width="1" />
        <circle cx="32" cy="32" r="2.5" fill="var(--accent-cyan)" />
      </svg>

      <!-- Orbit -->
      <svg v-else-if="variant === 'orbit'" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="8" stroke="currentColor" stroke-width="1.2" />
        <ellipse cx="32" cy="32" rx="25" ry="10" transform="rotate(-24 32 32)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.2" />
        <ellipse cx="32" cy="32" rx="25" ry="10" transform="rotate(28 32 32)" stroke="var(--accent-amber)" stroke-opacity="0.65" stroke-width="1.1" stroke-dasharray="4 3" />
        <circle cx="32" cy="32" r="2.5" fill="currentColor" />
      </svg>

      <!-- Ballot -->
      <svg v-else-if="variant === 'ballot'" viewBox="0 0 64 64" fill="none">
        <rect x="14" y="12" width="36" height="40" rx="3" stroke="currentColor" stroke-opacity="0.65" stroke-width="1.2" />
        <line x1="22" y1="24" x2="42" y2="24" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.2" stroke-linecap="round" />
        <line x1="22" y1="33" x2="38" y2="33" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.2" stroke-linecap="round" />
        <path d="M23 42l4 4 10-10" stroke="var(--accent-amber)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>

      <!-- Zine -->
      <svg v-else-if="variant === 'zine'" viewBox="0 0 64 64" fill="none">
        <path d="M14 14h16a4 4 0 0 1 4 4v32a3 3 0 0 0-3-3H14V14Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
        <path d="M50 14H34a4 4 0 0 0-4 4v32a3 3 0 0 1 3-3h17V14Z" stroke="currentColor" stroke-opacity="0.65" stroke-width="1.2" stroke-linejoin="round" />
        <path d="M39 14v13l3.5-2.5L46 27V14" stroke="var(--accent-amber)" stroke-width="1.2" stroke-linejoin="round" />
        <line x1="19" y1="26" x2="27" y2="26" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.2" stroke-linecap="round" />
        <line x1="19" y1="33" x2="27" y2="33" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.2" stroke-linecap="round" />
        <line x1="19" y1="40" x2="25" y2="40" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.2" stroke-linecap="round" />
      </svg>

      <!-- Lock -->
      <svg v-else viewBox="0 0 64 64" fill="none">
        <rect x="16" y="28" width="32" height="24" rx="3" stroke="currentColor" stroke-width="1.2" />
        <path d="M23 28v-6a9 9 0 0 1 18 0v6" stroke="var(--accent-amber)" stroke-width="1.2" stroke-linecap="round" />
        <circle cx="32" cy="39" r="2.6" fill="currentColor" />
        <line x1="32" y1="42" x2="32" y2="46" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
      </svg>
    </div>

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
  title: { type: String, required: true },
  description: { type: String, default: "" },
});
</script>

<style scoped>
.empty-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
</style>
