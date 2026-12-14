<template>
  <div class="container poll-wrap">
    <PageBackBar fallback="/events?type=voting" parent-to="/events?type=voting" parent-label="社团投票活动" />
    <EventVotingPanel :poll-id="String(route.params.id)" :embedded="false" />
  </div>
</template>

<script setup>
import { useRoute } from "vue-router";
import EventVotingPanel from "../components/EventVotingPanel.vue";
import PageBackBar from "../components/PageBackBar.vue";

const route = useRoute();
</script>

<style scoped>
.poll-wrap {
  max-width: 960px;
}
</style>
