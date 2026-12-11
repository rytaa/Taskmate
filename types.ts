export type TaskStatus = "todo" | "progress" | "review" | "done";
export type TaskPriority = "urgent" | "high" | "medium" | "low";

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  course: string;
  course_color: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  estimated_hours: number;
  description: string;
  subtasks: TaskSubtask[];
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  course: string;
  course_color: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  estimated_hours: number;
  description: string;
  subtasks: TaskSubtask[];
}

export interface HealthResponse {
  message: string;
}
