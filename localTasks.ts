import type { Task } from "@/types/task";

const STORAGE_KEY = "taskmate-demo-tasks";

export function readLocalTasks(): Task[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Task[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalTasks(tasks: Task[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Static previews can disable storage; the in-memory query still works.
  }
}

export function replaceLocalTask(nextTask: Task) {
  const tasks = readLocalTasks();
  const next = tasks.some((task) => task.id === nextTask.id)
    ? tasks.map((task) => (task.id === nextTask.id ? nextTask : task))
    : [nextTask, ...tasks];
  writeLocalTasks(next);
}

export function removeLocalTask(taskId: string) {
  writeLocalTasks(readLocalTasks().filter((task) => task.id !== taskId));
}
