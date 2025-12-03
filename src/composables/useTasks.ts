import { ref, computed, watch, nextTick, triggerRef } from "vue";
import { saveToStorage, loadFromStorage } from "@/utils/storage";

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date | null;
  completedAt: Date | null;
}

interface DeletionTimer {
  timerId: number;
  timeLeft: number;
}

interface IData {
  history: TaskHistory[];
  tasks: Task[];
}

export interface TaskHistory {
  id: string;
  action: "created" | "completed" | "restored" | "deleted";
  taskTitle: string;
  timestamp: Date;
}

export function useTasks() {
  // Загрузка из localStorage при инициализации
  const savedData: IData = loadFromStorage();

  if (savedData) {
    savedData.tasks.forEach((t) => {
      t.createdAt = new Date(t.createdAt);
      t.updatedAt = t.updatedAt ? new Date(t.updatedAt) : null;
      t.completedAt = t.completedAt ? new Date(t.completedAt) : null;
    });
    savedData.history.forEach((h) => (h.timestamp = new Date(h.timestamp)));
  }

  const tasks = ref<Task[]>(savedData?.tasks || []);
  const history = ref<TaskHistory[]>(savedData?.history || []);

  const pendingDeletions = ref<Set<string>>(new Set());
  const deletionTimers = ref<Record<string, DeletionTimer>>({});
  const currentFilter = ref<"all" | "active" | "completed">("all");

  // Вычисляемые свойства для фильтрации
  const activeTasks = computed(() => tasks.value.filter((t) => !t.completed));
  const completedTasks = computed(() => tasks.value.filter((t) => t.completed));

  const filteredTasks = computed(() => {
    switch (currentFilter.value) {
      case "active":
        return tasks.value.filter((t) => !t.completed);
      case "completed":
        return tasks.value.filter((t) => t.completed);
      default:
        return tasks.value;
    }
  });

  // Статистика по задачам
  const taskStats = computed(() => {
    const total = tasks.value.length;
    const active = activeTasks.value.length;
    const completed = completedTasks.value.length;
    const percentage = total > 0 ? ((completed / total) * 100).toFixed(1) : "0";

    return { total, active, completed, percentage };
  });

  // Добавление новой задачи
  function addTask(title: string) {
    if (!title.trim()) return;

    const newTask: Task = {
      id: crypto.randomUUID(),
      title: title.trim(),
      completed: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    };

    tasks.value = [...tasks.value, newTask];
    logHistory("created", newTask);
  }

  // Переключение статуса задачи
  function toggleTask(id: string) {
    const task = tasks.value.find((t) => t.id === id);
    if (!task) return;

    const wasCompleted = task.completed;
    task.completed = !task.completed;
    task.updatedAt = new Date();
    task.completedAt = task.completed ? new Date() : null;

    // Явно обновляем массив задач
    tasks.value = [...tasks.value];

    if (wasCompleted) {
      logHistory("restored", task);
    } else {
      logHistory("completed", task);
    }

    // Принудительное сохранение
    saveToStorage({
      tasks: tasks.value,
      history: history.value,
    });
  }

  // Запуск удаления задачи (с таймером)
  function startDeletion(id: string) {
    const task = tasks.value.find((t) => t.id === id);
    if (!task) return;

    pendingDeletions.value.add(id);

    const timerId = window.setInterval(() => {
      if (deletionTimers.value[id]) {
        deletionTimers.value[id].timeLeft--;

        if (deletionTimers.value[id].timeLeft <= 0) {
          tasks.value = tasks.value.filter((t) => t.id !== id);
          pendingDeletions.value.delete(id);

          const timer = deletionTimers.value[id];
          if (timer) {
            clearInterval(timer.timerId);
            delete deletionTimers.value[id];
            logHistory("deleted", task);
          }
        }
      }
    }, 1000);

    deletionTimers.value[id] = {
      timerId,
      timeLeft: 10,
    };
  }

  // Отмена удаления
  function cancelDeletion(id: string) {
    pendingDeletions.value.delete(id);

    const timer = deletionTimers.value[id];
    if (timer) {
      clearInterval(timer.timerId);
      delete deletionTimers.value[id];
    }
  }

  // Метод для записи в историю
  function logHistory(action: TaskHistory["action"], task: Task) {
    const newEntry: TaskHistory = {
      id: crypto.randomUUID(),
      action,
      taskTitle: task.title.slice(0, 30),
      timestamp: new Date(),
    };

    // Добавляем запись в начало списка
    history.value = [newEntry, ...history.value];

    // Ограничиваем историю до 100 записей
    if (history.value.length > 100) {
      history.value = history.value.slice(0, 100);
    }
  }

  watch(
    () => ({
      tasks: [...tasks.value],
      history: [...history.value],
    }),
    (newData) => {
      saveToStorage(newData);
      nextTick(() => {});
    },
    { deep: true, flush: "sync" }
  );

  return {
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
  };
}
