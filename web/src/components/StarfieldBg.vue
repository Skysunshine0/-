<template>
  <div class="cosmos-backdrop" :class="{ 'is-paper': isLight }" aria-hidden="true">
    <canvas v-show="!isLight" ref="canvasRef" class="star-canvas"></canvas>
    <div v-if="!isLight" class="nebula nebula-cyan"></div>
    <div v-if="!isLight" class="nebula nebula-amber"></div>
    <div v-if="!isLight" class="nebula nebula-violet"></div>
    <div v-if="!isLight" class="coord-grid"></div>
    <div v-if="isLight" class="paper-wash"></div>
    <div v-if="isLight" class="paper-grain"></div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";
import { useTheme } from "../composables/useTheme";

const { isLight } = useTheme();
const canvasRef = ref(null);
let rafId = 0;
let resizeHandler = null;
let startLoop = null;
let stopLoop = null;

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let height = 0;
  let stars = [];
  let meteors = [];
  let lastMeteorCheck = 0;
  let running = false;

  function initStars() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(130, Math.max(55, Math.floor((width * height) / 14000)));
    stars = Array.from({ length: count }, () => {
      const tintPick = Math.random();
      let color = "226, 238, 255";
      if (tintPick > 0.84) color = "120, 238, 255";
      else if (tintPick > 0.72) color = "252, 211, 132";
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.35,
        baseAlpha: Math.random() * 0.55 + 0.18,
        speed: Math.random() * 0.0014 + 0.0005,
        phase: Math.random() * Math.PI * 2,
        driftY: -(Math.random() * 0.045 + 0.01),
        color,
      };
    });
  }

  function spawnMeteor() {
    if (meteors.length >= 1) return;
    meteors.push({
      x: width * (0.2 + Math.random() * 0.7),
      y: height * (0.04 + Math.random() * 0.28),
      vx: -4.2 - Math.random() * 2.2,
      vy: 2.1 + Math.random() * 1.4,
      life: 0,
      maxLife: 46,
    });
  }

  function render(time) {
    if (!running || isLight.value) return;
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      let alpha = s.baseAlpha;
      if (!prefersReduced) {
        alpha = s.baseAlpha * (0.58 + 0.42 * Math.sin(time * s.speed + s.phase));
        s.y += s.driftY;
        if (s.y < -2) {
          s.y = height + 2;
          s.x = Math.random() * width;
        }
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    if (!prefersReduced) {
      if (time - lastMeteorCheck > 6500) {
        lastMeteorCheck = time;
        if (Math.random() < 0.45) spawnMeteor();
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life++;
        const progress = m.life / m.maxLife;
        const opacity = Math.sin(progress * Math.PI) * 0.55;

        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 11, m.y - m.vy * 11);
        grad.addColorStop(0, `rgba(125, 249, 255, ${opacity.toFixed(3)})`);
        grad.addColorStop(1, "rgba(125, 249, 255, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 11, m.y - m.vy * 11);
        ctx.stroke();

        if (m.life >= m.maxLife) meteors.splice(i, 1);
      }

      rafId = requestAnimationFrame(render);
    }
  }

  stopLoop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  startLoop = () => {
    if (isLight.value) return;
    stopLoop();
    running = true;
    initStars();
    render(0);
  };

  if (!isLight.value) {
    startLoop();
  }

  resizeHandler = () => {
    if (isLight.value) return;
    initStars();
    if (prefersReduced) render(0);
  };
  window.addEventListener("resize", resizeHandler, { passive: true });
});

watch(isLight, (light) => {
  if (light) {
    if (stopLoop) stopLoop();
  } else {
    if (startLoop) startLoop();
  }
});

onUnmounted(() => {
  if (stopLoop) stopLoop();
  if (resizeHandler) window.removeEventListener("resize", resizeHandler);
});
</script>

<style scoped>
.cosmos-backdrop {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
  background: radial-gradient(ellipse 100% 70% at 50% -15%, #0c1730 0%, #05070e 65%);
  transition: background 0.3s ease;
}

.cosmos-backdrop.is-paper {
  background:
    radial-gradient(ellipse 90% 55% at 50% -10%, #fdfbf6 0%, #f5f1e8 60%, #efe9dc 100%);
}

.paper-wash {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 86% 12%, rgba(180, 93, 11, 0.055), transparent 42%),
    radial-gradient(circle at 12% 78%, rgba(15, 107, 120, 0.045), transparent 46%);
}

.paper-grain {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle at 1px 1px, rgba(96, 80, 58, 0.045) 0.75px, transparent 0);
  background-size: 28px 28px;
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.15) 75%, transparent 100%);
}

.star-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.nebula {
  position: absolute;
  border-radius: 50%;
  filter: blur(95px);
  opacity: 0.45;
}

.nebula-cyan {
  top: -180px;
  left: -120px;
  width: 560px;
  height: 440px;
  background: radial-gradient(circle, rgba(56, 210, 255, 0.22), transparent 70%);
}

.nebula-amber {
  top: 12%;
  right: -160px;
  width: 480px;
  height: 420px;
  background: radial-gradient(circle, rgba(245, 165, 36, 0.14), transparent 70%);
}

.nebula-violet {
  bottom: -220px;
  left: 28%;
  width: 620px;
  height: 420px;
  background: radial-gradient(circle, rgba(139, 92, 246, 0.14), transparent 70%);
}

.coord-grid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle at 1px 1px, rgba(148, 175, 214, 0.08) 1px, transparent 0);
  background-size: 40px 40px;
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.7) 0%, rgba(0, 0, 0, 0.15) 75%, transparent 100%);
}
</style>
