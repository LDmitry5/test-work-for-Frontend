<template>
  <v-card>
    <template #title>
      История изменений
      <v-btn color="primary" size="small" @click="clearHistory">
        Очистка хранилища
      </v-btn>
    </template>

    <v-list lines="two">
      <transition-group name="list">
        <v-list-item v-for="item in history" :key="item.id" class="list-item">
          <v-list-item-title>
            <span class="font-weight-bold">{{ item.taskTitle }}</span>
            — {{ getActionText(item.action) }}
          </v-list-item-title>
          <v-list-item-subtitle>
            {{ formatDate(item.timestamp) }}
          </v-list-item-subtitle>
          <v-btn
            size="small"
            variant="text"
            color="error"
            @click="deleteHistoryItem(item.id)"
          >
            Удалить
          </v-btn>
        </v-list-item>
      </transition-group>
    </v-list>
  </v-card>
</template>

<script setup lang="ts">
import { useTasks } from "@/composables/useTasks";
import { clearStorage, saveToStorage } from "@/utils/storage";
import { triggerRef } from "vue";

const { history, tasks } = useTasks();

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

const getActionText = (action: string) => {
  return action === "created"
    ? "создана"
    : action === "completed"
    ? "завершена"
    : action === "restored"
    ? "восстановлена"
    : "удалена";
};

function clearHistory() {
  history.value = [];
  clearStorage();
}

function deleteHistoryItem(id: string) {
  history.value = history.value.filter((item) => item.id !== id);
  triggerRef(history);
  saveToStorage({ tasks: tasks.value, history: history.value });
}
</script>

<style scoped>
:deep(.v-card-title) {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
