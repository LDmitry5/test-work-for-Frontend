<template>
  <v-app>
    <v-app-bar color="white" density="compact">
      <object class="logo ml-12 mr-4" :data="logoUrl" />
      <v-app-bar-title>Управление задачами</v-app-bar-title>
    </v-app-bar>

    <v-main>
      <v-container fluid>
        <v-row>
          <v-col cols="12" md="8">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <h1 class="text-h4 mb-4">Мои задачи</h1>

                  <div class="filter-section mb-4">
                    <v-btn
                      @click="setFilter('all')"
                      :variant="currentFilter === 'all' ? 'elevated' : 'tonal'"
                      :class="{ 'bg-primary': currentFilter === 'all' }"
                      class="mr-2"
                    >
                      Все ({{ taskStats.total }})
                    </v-btn>
                    <v-btn
                      @click="setFilter('active')"
                      :variant="
                        currentFilter === 'active' ? 'elevated' : 'tonal'
                      "
                      :class="{ 'bg-primary': currentFilter === 'active' }"
                      class="mr-2"
                    >
                      Активные ({{ taskStats.active }})
                    </v-btn>
                    <v-btn
                      @click="setFilter('completed')"
                      :variant="
                        currentFilter === 'completed' ? 'elevated' : 'tonal'
                      "
                      :class="{ 'bg-primary': currentFilter === 'completed' }"
                      class="mr-2"
                    >
                      Завершенные ({{ taskStats.completed }})
                    </v-btn>
                  </div>

                  <v-form @submit.prevent="handleSubmit" class="mb-6">
                    <v-text-field
                      v-model="newTaskTitle"
                      label="Новая задача"
                      variant="outlined"
                      density="comfortable"
                    />
                    <v-btn type="submit" color="primary" class="mt-2"
                      >Добавить</v-btn
                    >
                  </v-form>

                  <v-list lines="two" class="elevation-1 rounded">
                    <v-list-item v-for="task in filteredTasks" :key="task.id">
                      <template v-slot:prepend>
                        <v-checkbox
                          :model-value="task.completed"
                          @update:model-value="toggleTask(task.id)"
                          density="comfortable"
                        />
                      </template>

                      <v-list-item-title
                        :class="{
                          'text-decoration-line-through text-grey':
                            task.completed,
                        }"
                        class="font-weight-medium"
                      >
                        {{ task.title }}
                      </v-list-item-title>
                      <v-list-item-subtitle>
                        Создано: {{ formatDate(task.createdAt) }} | Обновлено:
                        {{ formatDate(task.updatedAt) }}
                        <span v-if="task.completed">
                          | Завершено: {{ formatDate(task.completedAt) }}
                        </span>
                      </v-list-item-subtitle>

                      <template v-slot:append>
                        <div
                          v-if="pendingDeletions.has(task.id)"
                          class="deletion-pending"
                        >
                          <v-chip color="error" size="small" class="mr-2">
                            Удаление через
                            {{ deletionTimers[task.id]?.timeLeft || 10 }}
                          </v-chip>
                          <v-btn
                            @click="cancelDeletion(task.id)"
                            variant="text"
                            color="warning"
                            size="small"
                          >
                            Отмена
                          </v-btn>
                        </div>
                        <v-btn
                          v-else
                          icon
                          @click="startDeletion(task.id)"
                          variant="text"
                          color="error"
                          size="small"
                        >
                          <v-icon>mdi-delete</v-icon>
                        </v-btn>
                      </template>
                    </v-list-item>
                  </v-list>

                  <v-card class="mt-6">
                    <v-card-text>
                      <p>Всего задач: {{ taskStats.total }}</p>
                      <p>Активных: {{ taskStats.active }}</p>
                      <p>Завершенных: {{ taskStats.completed }}</p>
                      <p>
                        Процент завершения:
                        {{ taskStats.percentage }}%
                      </p>
                    </v-card-text>
                  </v-card>
                  <v-card class="mt-6">
                    <TaskHistory />
                  </v-card>
                </v-col>
              </v-row>
            </v-container>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useTasks } from "@/composables/useTasks";
import TaskHistory from "./components/TaskHistory.vue";
import { loadFromStorage } from "./utils/storage";

const {
  tasks,
  history,
  filteredTasks,
  currentFilter,
  taskStats,
  addTask,
  toggleTask,
  startDeletion,
  cancelDeletion,
  pendingDeletions,
  deletionTimers,
} = useTasks();

// Локальные состояния
const newTaskTitle = ref("");

// Вычисляемые свойства
const logoUrl = computed(
  () => "https://storage.yandexcloud.net/forlogo/logo.svg"
);

// Методы
const setFilter = (filter: "all" | "active" | "completed") => {
  currentFilter.value = filter;
};

async function handleSubmit() {
  addTask(newTaskTitle.value);
  newTaskTitle.value = "";
}

const formatDate = (date: Date | null) => {
  if (!date) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
};

onMounted(() => {
  const savedData = loadFromStorage();
  if (savedData?.tasks && savedData.tasks.length > 0) {
    tasks.value = savedData.tasks;
    history.value = savedData.history || [];
  } else {
    tasks.value = [
      {
        id: "1",
        title: "Изучить Vue 3 Composition API",
        completed: true,
        createdAt: new Date("2024-01-15"),
        updatedAt: new Date("2024-01-20"),
        completedAt: new Date("2024-01-20"),
      },
      {
        id: "2",
        title: "Написать тестовое задание",
        completed: false,
        createdAt: new Date("2024-02-01"),
        updatedAt: new Date("2024-02-01"),
        completedAt: null,
      },
      {
        id: "3",
        title: "Рефакторинг legacy кода",
        completed: false,
        createdAt: new Date("2024-02-10"),
        updatedAt: new Date("2024-02-10"),
        completedAt: null,
      },
      {
        id: "4",
        title: "Изучить Pinia и лучшие практики",
        completed: true,
        createdAt: new Date("2024-01-25"),
        updatedAt: new Date("2024-01-30"),
        completedAt: new Date("2024-01-30"),
      },
      {
        id: "101",
        title: "Подготовить отчет",
        completed: true,
        createdAt: new Date("2024-02-01T10:00:00"),
        updatedAt: null,
        completedAt: new Date("2024-02-05T15:30:00"),
      },
      {
        id: "102",
        title: "Создать презентацию",
        completed: false,
        createdAt: new Date("2024-02-10T09:15:00"),
        updatedAt: null,
        completedAt: null,
      },
      {
        id: "103",
        title: "Провести митинг",
        completed: false,
        createdAt: new Date("2024-02-12T11:00:00"),
        updatedAt: null,
        completedAt: null,
      },
      {
        id: "104",
        title: "Код ревью",
        completed: true,
        createdAt: new Date("2024-02-08T14:20:00"),
        updatedAt: null,
        completedAt: new Date("2024-02-09T16:45:00"),
      },
    ];
  }
});

onUnmounted(() => {
  // Очистка таймеров при уничтожении компонента
  Object.values(deletionTimers.value).forEach((timer) => {
    clearInterval(timer.timerId);
  });
});
</script>

<style scoped>
.logo {
  width: 50px;
  height: 50px;
}

.filter-section {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.deletion-pending {
  display: flex;
  align-items: center;
}

.text-decoration-line-through {
  text-decoration: line-through;
}

@media (max-width: 960px) {
  .filter-section {
    flex-direction: column;
    align-items: flex-start;
  }

  .filter-section button {
    width: 100%;
    margin-bottom: 8px;
  }
}
</style>
