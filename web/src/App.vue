<template>
  <StarfieldBg />
  <Navbar />
  <main class="page-shell">
    <RouterView v-slot="{ Component }">
      <Transition name="page-fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>
  <Footer />
</template>

<script setup>
import { onMounted } from "vue";
import StarfieldBg from "./components/StarfieldBg.vue";
import Navbar from "./components/Navbar.vue";
import Footer from "./components/Footer.vue";
import { loadSiteSettings, refreshAuth } from "./api/pb";

onMounted(() => {
  refreshAuth();
  loadSiteSettings();
});
</script>
