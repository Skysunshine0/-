<template>
  <div class="admin-tab-body">
    <form class="panel hud-frame add-bar" @submit.prevent="addCollege">
      <div class="add-fields">
        <div class="form-group" style="margin-bottom: 0; flex: 1; min-width: 200px">
          <label class="form-label" for="col-name">新增学院名称</label>
          <input id="col-name" v-model.trim="newName" type="text" class="form-input" placeholder="例如：数理与光电工程学院" required />
        </div>
        <div class="form-group" style="margin-bottom: 0; width: 120px">
          <label class="form-label" for="col-sort">排序</label>
          <input id="col-sort" v-model.number="newSort" type="number" class="form-input mono" />
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">
        {{ saving ? "添加中..." : "+ 添加学院" }}
      </button>
    </form>

    <div v-if="feedback" class="alert" :class="feedbackType === 'error' ? 'alert-error' : 'alert-success'">
      {{ feedback }}
    </div>

    <div v-if="loading" class="skeleton-card" style="height: 200px"></div>

    <div v-else class="col-list">
      <div v-for="col in colleges" :key="col.id" class="panel col-row">
        <div class="col-info">
          <span class="mono col-sort">#{{ col.sort ?? 0 }}</span>
          <strong>{{ col.name }}</strong>
          <span class="badge" :class="col.active ? 'badge-green' : 'badge-muted'">
            {{ col.active ? "启用中" : "已停用" }}
          </span>
        </div>

        <div class="col-actions">
          <button type="button" class="btn btn-xs" @click="toggleActive(col)">
            {{ col.active ? "停用" : "启用" }}
          </button>
          <button type="button" class="btn btn-danger btn-xs" @click="removeCollege(col)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { extractErrorMessage, pb } from "../../api/pb";

const loading = ref(true);
const saving = ref(false);
const colleges = ref([]);
const newName = ref("");
const newSort = ref(18);
const feedback = ref("");
const feedbackType = ref("success");

async function loadColleges() {
  loading.value = true;
  try {
    colleges.value = await pb.collection("colleges").getFullList({ sort: "sort,name" });
    newSort.value = colleges.value.length + 1;
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "加载学院列表失败");
  } finally {
    loading.value = false;
  }
}

async function addCollege() {
  if (!newName.value) return;
  saving.value = true;
  feedback.value = "";
  try {
    await pb.collection("colleges").create({
      name: newName.value,
      sort: Number(newSort.value) || 1,
      active: true,
    });
    feedbackType.value = "success";
    feedback.value = `已添加学院「${newName.value}」`;
    newName.value = "";
    await loadColleges();
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "添加学院失败");
  } finally {
    saving.value = false;
  }
}

async function toggleActive(col) {
  try {
    await pb.collection("colleges").update(col.id, { active: !col.active });
    feedbackType.value = "success";
    feedback.value = `已${col.active ? "停用" : "启用"}「${col.name}」`;
    await loadColleges();
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "更新学院状态失败");
  }
}

async function removeCollege(col) {
  if (!window.confirm(`确定要删除「${col.name}」吗？若已有社员关联该学院，建议改用“停用”。`)) return;
  try {
    await pb.collection("colleges").delete(col.id);
    feedbackType.value = "success";
    feedback.value = `已删除「${col.name}」`;
    await loadColleges();
  } catch (err) {
    feedbackType.value = "error";
    feedback.value = extractErrorMessage(err, "删除失败（可能已有社员关联该学院，建议停用）");
  }
}

onMounted(loadColleges);
</script>

<style scoped>
.add-bar {
  padding: 18px 20px;
  margin-bottom: 18px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.add-fields {
  display: flex;
  gap: 12px;
  flex: 1;
  flex-wrap: wrap;
}

.col-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.col-row {
  padding: 13px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.col-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.col-sort {
  font-size: 12.5px;
  color: var(--accent-cyan);
  min-width: 30px;
}

.col-actions {
  display: flex;
  gap: 8px;
}

.btn-sm {
  padding: 10px 16px;
  font-size: 13.5px;
}

.btn-xs {
  padding: 5px 11px;
  font-size: 12.5px;
}
</style>
