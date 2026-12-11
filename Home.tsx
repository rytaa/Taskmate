import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast, Toaster } from "sonner";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock3,
  Columns3,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  User,
  X,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import {
  readLocalTasks,
  removeLocalTask,
  replaceLocalTask,
  writeLocalTasks,
} from "@/lib/taskStore";
import type {
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
} from "@/types/task";

type ViewName = "dashboard" | "roadmap" | "kanban";
type SemesterStatus = "Lulus" | "Sedang berjalan" | "Rencana";

interface UserProfile {
  name: string;
  email: string;
  major: string;
  password?: string;
}

interface SemesterItem {
  id: string;
  label: string;
  meta: string;
  credits: number;
  status: SemesterStatus;
  progress: number;
  courses: string[];
}

interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  kind: "deadline" | "activity" | "roadmap";
}

const AUTH_CURRENT_KEY = "taskmate-current-user";
const AUTH_USERS_KEY = "taskmate-registered-users";
const WHATSAPP_HELP_URL =
  "https://wa.me/6285123607827?text=Halo%20Admin%20TaskMate%2C%20saya%20butuh%20bantuan%20terkait%20aplikasi%20TaskMate.";

const DEFAULT_DEMO_USER: UserProfile = {
  name: "Dimas Prasetya",
  email: "dimas@taskmate.id",
  major: "S1 Teknik Informatika",
};

const DEFAULT_SEMESTERS: SemesterItem[] = [
  {
    id: "sem-1",
    label: "Semester 1",
    meta: "20 SKS",
    credits: 20,
    status: "Lulus",
    progress: 100,
    courses: ["Kalkulus 1", "Pemrograman Dasar", "Pengantar Teknologi Informasi"],
  },
  {
    id: "sem-2",
    label: "Semester 2",
    meta: "22 SKS",
    credits: 22,
    status: "Lulus",
    progress: 100,
    courses: ["Struktur Data", "Basis Data", "Matematika Diskrit"],
  },
  {
    id: "sem-5",
    label: "Semester 5",
    meta: "20 SKS",
    credits: 20,
    status: "Sedang berjalan",
    progress: 64,
    courses: [
      "Rekayasa Perangkat Lunak",
      "Sistem Terdistribusi",
      "Kecerdasan Buatan",
      "Metodologi Penelitian",
    ],
  },
  {
    id: "sem-6",
    label: "Semester 6",
    meta: "18 SKS",
    credits: 18,
    status: "Rencana",
    progress: 0,
    courses: ["Machine Learning", "Kerja Praktik", "Keamanan Informasi"],
  },
];

const FALLBACK_TASKS: Task[] = [
  {
    id: "demo-rpl",
    title: "Rekayasa Perangkat Lunak",
    course: "RPL • 4 SKS",
    course_color: "indigo",
    priority: "high",
    status: "todo",
    due_date: "2026-06-12",
    estimated_hours: 4,
    description: "Rangkum pola arsitektur dan siapkan diagram untuk diskusi kelas.",
    subtasks: [
      { id: "rpl-1", title: "Baca materi minggu 8", completed: true },
      { id: "rpl-2", title: "Buat diagram arsitektur", completed: false },
      { id: "rpl-3", title: "Upload ke LMS", completed: false },
    ],
    created_at: "2026-06-01T08:00:00.000Z",
    updated_at: "2026-06-01T08:00:00.000Z",
  },
  {
    id: "demo-sister",
    title: "Coding API Sistem Terdistribusi",
    course: "Sister • 3 SKS",
    course_color: "violet",
    priority: "urgent",
    status: "progress",
    due_date: "2026-06-14",
    estimated_hours: 6,
    description: "Implementasi endpoint katalog dengan dokumentasi OpenAPI.",
    subtasks: [
      { id: "sister-1", title: "Setup project", completed: true },
      { id: "sister-2", title: "Implement endpoint", completed: true },
      { id: "sister-3", title: "Tulis integration test", completed: false },
    ],
    created_at: "2026-06-02T08:00:00.000Z",
    updated_at: "2026-06-02T08:00:00.000Z",
  },
  {
    id: "demo-dasdat",
    title: "Quiz 2 Basis Data Lanjut",
    course: "DasDat • 3 SKS",
    course_color: "teal",
    priority: "medium",
    status: "done",
    due_date: "2026-06-08",
    estimated_hours: 2,
    description: "Latihan query window function dan indexing.",
    subtasks: [
      { id: "dasdat-1", title: "Review modul 4", completed: true },
      { id: "dasdat-2", title: "Kerjakan latihan", completed: true },
    ],
    created_at: "2026-05-28T08:00:00.000Z",
    updated_at: "2026-05-28T08:00:00.000Z",
  },
  {
    id: "demo-metodologi",
    title: "Proposal Proyek Akhir",
    course: "Metodologi • 2 SKS",
    course_color: "amber",
    priority: "high",
    status: "review",
    due_date: "2026-06-16",
    estimated_hours: 5,
    description: "Rapikan latar belakang dan siapkan catatan untuk review dosen.",
    subtasks: [
      { id: "metodologi-1", title: "Revisi latar belakang", completed: true },
      { id: "metodologi-2", title: "Cek format sitasi", completed: false },
    ],
    created_at: "2026-06-03T08:00:00.000Z",
    updated_at: "2026-06-03T08:00:00.000Z",
  },
  {
    id: "demo-ml",
    title: "Slide Presentasi Machine Learning",
    course: "ML • 3 SKS",
    course_color: "rose",
    priority: "low",
    status: "todo",
    due_date: "2026-06-20",
    estimated_hours: 3,
    description: "Susun storytelling singkat untuk presentasi kelompok.",
    subtasks: [],
    created_at: "2026-06-04T08:00:00.000Z",
    updated_at: "2026-06-04T08:00:00.000Z",
  },
];

const STATUS_META: Record<TaskStatus, { label: string; color: string; soft: string }> = {
  todo: { label: "Belum dimulai", color: "text-slate-600", soft: "bg-slate-100" },
  progress: { label: "Sedang dikerjakan", color: "text-indigo-600", soft: "bg-indigo-50" },
  review: { label: "Review / revisi", color: "text-amber-600", soft: "bg-amber-50" },
  done: { label: "Selesai", color: "text-emerald-600", soft: "bg-emerald-50" },
};

const PRIORITY_META: Record<TaskPriority, { label: string; className: string }> = {
  urgent: { label: "Mendesak", className: "bg-red-50 text-red-600" },
  high: { label: "Prioritas tinggi", className: "bg-orange-50 text-orange-600" },
  medium: { label: "Sedang", className: "bg-blue-50 text-blue-600" },
  low: { label: "Rendah", className: "bg-slate-100 text-slate-500" },
};

const COURSE_COLORS: Record<string, string> = {
  indigo: "#4f46e5",
  violet: "#7c3aed",
  teal: "#0f766e",
  amber: "#d97706",
  rose: "#e11d48",
  sky: "#0284c7",
};

const VIEW_META: Record<ViewName, { label: string; icon: typeof LayoutDashboard }> = {
  dashboard: { label: "Dashboard", icon: LayoutDashboard },
  roadmap: { label: "Roadmap Semester", icon: GraduationCap },
  kanban: { label: "Kanban Tugas", icon: Columns3 },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatDue(date: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(
    new Date(`${date}T12:00:00`),
  );
}

function taskProgress(task: Task) {
  if (!task.subtasks.length) return task.status === "done" ? 100 : 0;
  return Math.round(
    (task.subtasks.filter((subtask) => subtask.completed).length / task.subtasks.length) * 100,
  );
}

function taskToInput(task?: Task, defaultStatus?: TaskStatus): TaskInput {
  return {
    title: task?.title ?? "",
    course: task?.course ?? "Pemrograman Web II • 3 SKS",
    course_color: task?.course_color ?? "indigo",
    priority: task?.priority ?? "medium",
    status: task?.status ?? defaultStatus ?? "todo",
    due_date: task?.due_date ?? new Date().toISOString().slice(0, 10),
    estimated_hours: task?.estimated_hours ?? 2,
    description: task?.description ?? "",
    subtasks: task?.subtasks ?? [],
  };
}

function daysUntilDue(dueDate: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

async function fetchTasks() {
  try {
    const tasks = await apiGet<Task[]>("/tasks");
    writeLocalTasks(tasks);
    return tasks;
  } catch {
    const localTasks = readLocalTasks();
    if (localTasks.length) return localTasks;
    writeLocalTasks(FALLBACK_TASKS);
    return FALLBACK_TASKS;
  }
}

async function saveTask(taskId: string | undefined, input: TaskInput): Promise<Task> {
  try {
    const saved = taskId
      ? await apiPatch<Task>(`/tasks/${taskId}`, input)
      : await apiPost<Task>("/tasks", input);
    replaceLocalTask(saved);
    return saved;
  } catch {
    const now = new Date().toISOString();
    const localTasks = readLocalTasks().length ? readLocalTasks() : FALLBACK_TASKS;
    const localTask: Task = {
      ...input,
      id: taskId ?? `local-${Date.now()}`,
      created_at: localTasks.find((task) => task.id === taskId)?.created_at ?? now,
      updated_at: now,
    };
    replaceLocalTask(localTask);
    return localTask;
  }
}

async function updateTask(task: Task, changes: Partial<Task>) {
  try {
    const updated = await apiPatch<Task>(`/tasks/${task.id}`, changes);
    replaceLocalTask(updated);
    return updated;
  } catch {
    const updated = { ...task, ...changes, updated_at: new Date().toISOString() };
    replaceLocalTask(updated);
    return updated;
  }
}

function playNotifChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore audio context restrictions
  }
}

function AppLogo() {
  return (
    <div className="flex items-center gap-3" data-testid="taskmate-brand-mark">
      <div className="grid size-10 place-items-center rounded-2xl bg-indigo-600 text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,.7)]">
        <CheckCircle2 className="size-5" strokeWidth={2.5} />
      </div>
      <div>
        <p className="font-heading text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-white">
          TaskMate
        </p>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Student planner
        </p>
      </div>
    </div>
  );
}

function AuthPage({ onLogin }: { onLogin: (user: UserProfile) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [major, setMajor] = useState("S1 Teknik Informatika");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password.trim()) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    const users = readStorage<UserProfile[]>(AUTH_USERS_KEY, []);

    if (mode === "register") {
      if (!name.trim()) {
        setError("Nama lengkap wajib diisi.");
        return;
      }
      if (password.length < 6) {
        setError("Kata sandi minimal 6 karakter.");
        return;
      }
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        setError("Email sudah terdaftar. Silakan masuk.");
        return;
      }
      const newUser: UserProfile = {
        name: name.trim(),
        email: normalizedEmail,
        major: major.trim() || "Mahasiswa",
        password,
      };
      writeStorage(AUTH_USERS_KEY, [...users, newUser]);
      const sessionUser: UserProfile = {
        name: newUser.name,
        email: newUser.email,
        major: newUser.major,
      };
      writeStorage(AUTH_CURRENT_KEY, sessionUser);
      toast.success(`Selamat datang, ${sessionUser.name}!`);
      onLogin(sessionUser);
      return;
    }

    const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!found) {
      if (normalizedEmail === DEFAULT_DEMO_USER.email && password === "demo123") {
        writeStorage(AUTH_CURRENT_KEY, DEFAULT_DEMO_USER);
        toast.success("Berhasil masuk dengan akun demo");
        onLogin(DEFAULT_DEMO_USER);
        return;
      }
      setError("Akun tidak ditemukan. Daftar dulu atau gunakan akun demo.");
      return;
    }
    if (found.password !== password) {
      setError("Kata sandi salah.");
      return;
    }

    const sessionUser: UserProfile = {
      name: found.name,
      email: found.email,
      major: found.major,
    };
    writeStorage(AUTH_CURRENT_KEY, sessionUser);
    toast.success(`Selamat datang kembali, ${sessionUser.name}!`);
    onLogin(sessionUser);
  };

  const handleDemoLogin = () => {
    writeStorage(AUTH_CURRENT_KEY, DEFAULT_DEMO_USER);
    toast.success(`Masuk sebagai ${DEFAULT_DEMO_USER.name}`);
    onLogin(DEFAULT_DEMO_USER);
  };

  return (
    <div
      className="flex min-h-svh items-center justify-center bg-[#f8fafc] px-4 py-10 dark:bg-[#0f172a]"
      data-testid="auth-page"
    >
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.28)] dark:border-slate-800 dark:bg-slate-900 md:grid-cols-2">
        <div className="relative flex flex-col justify-between overflow-hidden bg-indigo-600 p-8 text-white">
          <div className="absolute -right-16 -top-20 size-56 rounded-full border-[24px] border-white/10" />
          <div className="absolute -bottom-24 left-12 size-56 rounded-full border-[16px] border-teal-300/15" />
          <div className="relative flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-white/15 text-white backdrop-blur">
              <CheckCircle2 className="size-5" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-heading text-lg font-extrabold tracking-tight">TaskMate</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-100">
                Student planner
              </p>
            </div>
          </div>
          <div className="relative my-10">
            <Badge className="border-0 bg-white/15 text-indigo-50">
              <Sparkles className="mr-1 size-3" /> Produktivitas Kuliah
            </Badge>
            <h1 className="mt-4 font-heading text-3xl font-extrabold leading-tight tracking-tight">
              Atur tugas, roadmap semester, dan deadline dalam satu tempat.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-indigo-100">
              Masuk untuk menyimpan progres kuliah, edit roadmap akademikmu, dan aktifkan pengingat deadline otomatis.
            </p>
          </div>
          <div className="relative flex items-center gap-3 text-xs text-indigo-100">
            <BellRing className="size-4 shrink-0" />
            <span>Notifikasi pintar untuk setiap deadline mendesak.</span>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition-all ${
                mode === "login"
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              data-testid="auth-tab-login"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition-all ${
                mode === "register"
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              data-testid="auth-tab-register"
            >
              Daftar Akun
            </button>
          </div>

          <h2 className="mt-6 font-heading text-2xl font-extrabold text-slate-900 dark:text-white">
            {mode === "login" ? "Selamat datang kembali" : "Buat akun TaskMate"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mode === "login"
              ? "Masukkan email dan kata sandi akun mahasiswamu."
              : "Mulai atur jadwal kuliah dan roadmap belajarmu."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" data-testid="auth-form">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nama lengkap
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Dimas Prasetya"
                      className="h-11 rounded-xl pl-9"
                      data-testid="auth-name-input"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Program studi / Jurusan
                  </label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      placeholder="Contoh: S1 Teknik Informatika"
                      className="h-11 rounded-xl pl-9"
                      data-testid="auth-major-input"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kampus.ac.id"
                  className="h-11 rounded-xl pl-9"
                  data-testid="auth-email-input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Kata sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="h-11 rounded-xl pl-9"
                  data-testid="auth-password-input"
                  required
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="h-11 w-full rounded-xl bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-700"
              data-testid="auth-submit-button"
            >
              {mode === "login" ? "Masuk ke Workspace" : "Daftar & Mulai"}
            </Button>
          </form>

          <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={handleDemoLogin}
              className="h-10 w-full rounded-xl text-xs font-bold"
              data-testid="auth-demo-button"
            >
              Coba Cepat (Akun Demo: Dimas Prasetya)
            </Button>
            <a
              href={WHATSAPP_HELP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 py-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              data-testid="auth-whatsapp-help"
            >
              <MessageCircle className="size-4" /> Butuh bantuan? Hubungi WhatsApp (085123607827)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sidebar({
  view,
  onViewChange,
  onAddTask,
  activeCount,
  currentSemester,
}: {
  view: ViewName;
  onViewChange: (view: ViewName) => void;
  onAddTask: () => void;
  activeCount: number;
  currentSemester?: SemesterItem;
}) {
  const progress = currentSemester?.progress ?? 64;
  return (
    <aside
      className="hidden w-[248px] shrink-0 flex-col border-r border-slate-200/80 bg-white/70 px-5 py-6 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70 lg:flex"
      data-testid="desktop-sidebar"
    >
      <AppLogo />
      <Button
        className="mt-10 h-11 w-full justify-start gap-3 rounded-xl bg-indigo-600 px-4 text-white shadow-[0_12px_24px_-14px_rgba(79,70,229,.9)] hover:bg-indigo-700"
        onClick={onAddTask}
        data-testid="add-task-button"
      >
        <Plus className="size-4" />
        Tambah tugas baru
      </Button>
      <nav
        className="mt-8 space-y-1"
        aria-label="Navigasi utama"
        data-testid="desktop-main-navigation"
      >
        <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
          Workspace
        </p>
        {(Object.keys(VIEW_META) as ViewName[]).map((item) => {
          const meta = VIEW_META[item];
          const Icon = meta.icon;
          const active = item === view;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onViewChange(item)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition-all duration-200 ${
                active
                  ? "bg-indigo-50 text-indigo-700 shadow-sm dark:bg-indigo-950/50 dark:text-indigo-300"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-900 dark:hover:text-white"
              }`}
              data-testid={`nav-${item}-link`}
            >
              <Icon className="size-[17px]" />
              {meta.label}
              {item === "kanban" && (
                <span className="ml-auto rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] text-indigo-700">
                  {activeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto space-y-3">
        <a
          href={WHATSAPP_HELP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
          data-testid="sidebar-whatsapp-help"
        >
          <MessageCircle className="size-4 shrink-0" />
          <span>Bantuan WhatsApp</span>
        </a>
        <div
          className="rounded-2xl border border-indigo-100 bg-indigo-50/80 p-4 dark:border-indigo-900 dark:bg-indigo-950/40"
          data-testid="sidebar-semester-card"
        >
        <div className="mb-3 flex items-center justify-between">
          <span className="grid size-8 place-items-center rounded-lg bg-white text-indigo-600 shadow-sm dark:bg-indigo-900">
            <Target className="size-4" />
          </span>
          <span className="text-[11px] font-bold text-indigo-600">{progress}% selesai</span>
        </div>
        <p className="text-xs font-bold text-slate-900 dark:text-white">
          {currentSemester?.label ?? "Semester 5"}
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          {currentSemester
            ? `${currentSemester.meta} sedang aktif berjalan.`
            : "Tinggal 20 SKS untuk target tahun ini."}
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white dark:bg-indigo-900">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        </div>
      </div>
    </aside>
  );
}

function Header({
  view,
  user,
  onAddTask,
  onToggleTheme,
  theme,
  onMobileMenu,
  notifications,
  unreadCount,
  onMarkAllRead,
  onMarkOneRead,
  browserNotifEnabled,
  onEnableBrowserNotif,
  soundEnabled,
  onToggleSound,
  onTestNotif,
  onClearNotifs,
  onLogout,
}: {
  view: ViewName;
  user: UserProfile;
  onAddTask: () => void;
  onToggleTheme: () => void;
  theme: "light" | "dark";
  onMobileMenu: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
  browserNotifEnabled: boolean;
  onEnableBrowserNotif: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTestNotif: () => void;
  onClearNotifs: () => void;
  onLogout: () => void;
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header
      className="relative z-30 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/70 px-4 py-4 backdrop-blur-xl sm:px-8 lg:px-10 dark:border-slate-800 dark:bg-slate-950/70"
      data-testid="app-header"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMobileMenu}
          className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:hover:bg-slate-900"
          data-testid="mobile-menu-button"
          aria-label="Buka menu"
        >
          <Menu className="size-5" />
        </button>
        <div className="lg:hidden">
          <AppLogo />
        </div>
        <div className="hidden sm:block">
          <p
            className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400"
            data-testid="current-view-label"
          >
            Workspace / {VIEW_META[view].label}
          </p>
          <h1
            className="mt-1 truncate font-heading text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl"
            data-testid="current-view-title"
          >
            {VIEW_META[view].label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleTheme}
          className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-800 dark:hover:bg-slate-900"
          data-testid="theme-toggle-button"
          aria-label="Ganti tema"
        >
          {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-800 dark:hover:bg-slate-900"
            data-testid="notifications-button"
            aria-label="Notifikasi"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:w-96 dark:border-slate-800 dark:bg-slate-900"
              data-testid="notifications-panel"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="font-heading text-sm font-extrabold text-slate-900 dark:text-white">
                    Notifikasi
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {unreadCount ? `${unreadCount} belum dibaca` : "Semua sudah dibaca"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                      data-testid="mark-all-read-button"
                    >
                      <CheckCheck className="size-3.5" /> Tandai dibaca
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Tutup notifikasi"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 space-y-2 rounded-xl bg-indigo-50/80 p-3 text-[11px] dark:bg-indigo-950/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-indigo-900 dark:text-indigo-200">
                    <BellRing className="size-3.5 text-indigo-600" />
                    {browserNotifEnabled ? "Notifikasi browser aktif" : "Aktifkan pengingat browser"}
                  </span>
                  {!browserNotifEnabled && (
                    <button
                      type="button"
                      onClick={onEnableBrowserNotif}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-indigo-700"
                      data-testid="enable-browser-notif-button"
                    >
                      Aktifkan
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-indigo-100/80 pt-2 dark:border-indigo-900">
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={onToggleSound}
                      className="accent-indigo-600"
                    />
                    Bunyi pengingat
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onTestNotif}
                      className="rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-indigo-600 shadow-sm hover:bg-indigo-100 dark:bg-slate-900 dark:text-indigo-300"
                      data-testid="test-notif-button"
                    >
                      Tes Notif
                    </button>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifs}
                        className="rounded-lg px-2 py-1 text-[10px] font-bold text-slate-500 hover:bg-white hover:text-red-600 dark:hover:bg-slate-900"
                        data-testid="clear-notif-button"
                      >
                        Bersihkan
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                {notifications.length ? (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onMarkOneRead(item.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                        item.read
                          ? "border-slate-100 bg-white opacity-75 dark:border-slate-800 dark:bg-slate-900"
                          : "border-indigo-100 bg-indigo-50/50 dark:border-indigo-900 dark:bg-indigo-950/30"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${
                          item.kind === "deadline"
                            ? "bg-amber-100 text-amber-600"
                            : item.kind === "roadmap"
                              ? "bg-emerald-100 text-emerald-600"
                              : "bg-indigo-100 text-indigo-600"
                        }`}
                      >
                        {item.kind === "deadline" ? (
                          <AlertTriangle className="size-3.5" />
                        ) : item.kind === "roadmap" ? (
                          <GraduationCap className="size-3.5" />
                        ) : (
                          <Bell className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          {!item.read && <span className="size-2 shrink-0 rounded-full bg-indigo-600" />}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                          {item.message}
                        </p>
                        <p className="mt-1 text-[10px] font-semibold text-slate-400">{item.time}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Belum ada notifikasi saat ini.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="hidden h-8 w-px bg-slate-200 sm:block dark:bg-slate-800" />

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl p-1 text-left hover:bg-slate-100 dark:hover:bg-slate-900"
            data-testid="profile-summary"
          >
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-extrabold text-white">
              {getInitials(user.name)}
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-bold text-slate-900 dark:text-white">{user.name}</p>
              <p className="text-[10px] text-slate-400">{user.major}</p>
            </div>
            <ChevronDown className="hidden size-3.5 text-slate-400 sm:block" />
          </button>

          {profileOpen && (
            <div
              className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900"
              data-testid="profile-menu"
            >
              <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-slate-400">{user.email}</p>
              </div>
              <a
                href={WHATSAPP_HELP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                data-testid="profile-whatsapp-help"
              >
                <MessageCircle className="size-3.5" /> Bantuan (WhatsApp)
              </a>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                data-testid="logout-button"
              >
                <LogOut className="size-3.5" /> Keluar dari akun
              </button>
            </div>
          )}
        </div>

        <Button
          onClick={onAddTask}
          className="hidden h-10 gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 sm:flex"
          data-testid="header-add-task-button"
        >
          <Plus className="size-4" /> Tugas baru
        </Button>
      </div>
    </header>
  );
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof Target;
  accent: string;
}) {
  return (
    <div
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_14px_30px_-25px_rgba(15,23,42,.5)] transition-transform duration-200 hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-900"
      data-testid={`stat-card-${label.toLowerCase().replaceAll(" ", "-")}`}
    >
      <div className="flex items-start justify-between">
        <span className={`grid size-9 place-items-center rounded-xl ${accent}`}>
          <Icon className="size-4" />
        </span>
        <ArrowUpRight className="size-4 text-slate-300" />
      </div>
      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {value}
      </p>
      <p className="mt-1 text-[11px] font-semibold text-slate-500">{note}</p>
    </div>
  );
}

function MiniTask({ task, onEdit }: { task: Task; onEdit: (task: Task) => void }) {
  return (
    <button
      type="button"
      onClick={() => onEdit(task)}
      className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-950 dark:hover:border-indigo-800"
      data-testid={`upcoming-task-${task.id}`}
    >
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: COURSE_COLORS[task.course_color] ?? COURSE_COLORS.indigo }}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-bold text-slate-800 dark:text-slate-100">
          {task.title}
        </span>
        <span className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
          <CalendarDays className="size-3" /> {formatDue(task.due_date)}{" "}
          <span className="text-slate-300">•</span> {task.course.split(" • ")[0]}
        </span>
      </span>
      <ChevronRight className="size-4 text-slate-300 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

function Dashboard({
  user,
  tasks,
  onAddTask,
  onEditTask,
  onOpenKanban,
  completedCredits,
}: {
  user: UserProfile;
  tasks: Task[];
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
  onOpenKanban: () => void;
  completedCredits: number;
}) {
  const doneCount = tasks.filter((task) => task.status === "done").length;
  const progressCount = tasks.filter((task) => task.status === "progress").length;
  const upcoming = tasks.filter((task) => task.status !== "done").slice(0, 3);
  const totalSubtasks = tasks.reduce((total, task) => total + task.subtasks.length, 0);
  const completedSubtasks = tasks.reduce(
    (total, task) => total + task.subtasks.filter((subtask) => subtask.completed).length,
    0,
  );
  const semesterProgress = totalSubtasks ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

  return (
    <div className="space-y-6" data-testid="dashboard-view">
      <section
        className="relative overflow-hidden rounded-[26px] bg-indigo-600 p-6 text-white shadow-[0_24px_50px_-30px_rgba(79,70,229,.8)] sm:p-8"
        data-testid="dashboard-hero"
      >
        <div className="absolute -right-20 -top-24 size-64 rounded-full border-[28px] border-white/10" />
        <div className="absolute -bottom-32 right-24 size-64 rounded-full border-[18px] border-teal-300/15" />
        <div className="relative max-w-2xl">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-white/15 text-indigo-50 hover:bg-white/20">
              <Sparkles className="mr-1 size-3" /> Semester Aktif
            </Badge>
            <span className="text-xs font-medium text-indigo-100">{user.major}</span>
          </div>
          <h2
            className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl"
            data-testid="dashboard-greeting"
          >
            Halo, {user.name}{" "}
            <span className="inline-block origin-bottom animate-[wave_2s_ease-in-out_infinite]">
              👋
            </span>
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-indigo-100">
            Satu langkah kecil hari ini bikin target semester kamu terasa lebih ringan. Yuk, cek prioritasmu.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              onClick={onOpenKanban}
              className="h-10 rounded-xl bg-white px-4 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
              data-testid="hero-open-kanban-button"
            >
              Lihat papan tugas <ArrowUpRight className="ml-2 size-4" />
            </Button>
            <span className="flex items-center gap-2 text-xs font-medium text-indigo-100">
              <Clock3 className="size-4" /> 2 jam fokus tersisa
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="dashboard-stat-grid">
        <StatCard
          label="Indeks prestasi"
          value="3.74"
          note="▲ +0.08 dari semester lalu"
          icon={TrendingUp}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Tugas aktif"
          value={`${tasks.length - doneCount}`}
          note={`${progressCount} sedang dikerjakan`}
          icon={ListChecks}
          accent="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label="SKS lulus"
          value={`${completedCredits}`}
          note="dari 144 SKS total"
          icon={BookOpen}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Target IPK"
          value="3.80"
          note="0.06 lagi, kamu bisa!"
          icon={Target}
          accent="bg-rose-50 text-rose-600"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_.9fr]">
        <section
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_14px_30px_-25px_rgba(15,23,42,.5)] dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          data-testid="upcoming-deadlines-panel"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Jangan sampai terlewat
              </p>
              <h3 className="mt-1 font-heading text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Deadline terdekat
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenKanban}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              data-testid="upcoming-view-all-button"
            >
              Lihat semua
            </button>
          </div>
          <div className="mt-5 space-y-2">
            {upcoming.map((task) => (
              <MiniTask key={task.id} task={task} onEdit={onEditTask} />
            ))}
          </div>
        </section>

        <section
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_14px_30px_-25px_rgba(15,23,42,.5)] dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          data-testid="semester-progress-panel"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Semester aktif
              </p>
              <h3 className="mt-1 font-heading text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Progress akademik
              </h3>
            </div>
            <div className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950">
              <GraduationCap className="size-5" />
            </div>
          </div>
          <div className="mt-6 flex items-center gap-5">
            <div
              className="relative grid size-28 shrink-0 place-items-center rounded-full"
              style={{ background: `conic-gradient(#4f46e5 ${semesterProgress}%, #e0e7ff 0)` }}
            >
              <div className="grid size-[88px] place-items-center rounded-full bg-white dark:bg-slate-900">
                <span className="font-heading text-2xl font-extrabold text-slate-900 dark:text-white">
                  {semesterProgress}%
                </span>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Makin dekat ke garis akhir
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  Konsisten sedikit lagi, jangan lupa istirahat di sela fokus.
                </p>
              </div>
              <div className="flex gap-4 text-[11px]">
                <span className="font-bold text-indigo-600">{completedSubtasks} selesai</span>
                <span className="text-slate-400">{totalSubtasks - completedSubtasks} tersisa</span>
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            <Zap className="size-3.5" /> Tip: kerjakan tugas 25 menit, lalu ambil jeda 5 menit.
          </div>
        </section>
      </div>

      <section
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_14px_30px_-25px_rgba(15,23,42,.5)] dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        data-testid="quick-actions-panel"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Atur ritme belajarmu
            </p>
            <h3 className="mt-1 font-heading text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Aksi cepat
            </h3>
          </div>
          <MoreHorizontal className="size-5 text-slate-300" />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={onAddTask}
            className="group flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/30"
            data-testid="quick-add-task-button"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-indigo-600 text-white">
              <Plus className="size-4" />
            </span>
            <span>
              <span className="block text-xs font-bold text-indigo-900 dark:text-indigo-200">
                Tambah tugas
              </span>
              <span className="text-[10px] text-indigo-600/80">Catat yang baru masuk</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenKanban}
            className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-white text-slate-600 shadow-sm dark:bg-slate-900">
              <Columns3 className="size-4" />
            </span>
            <span>
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Kelola papan
              </span>
              <span className="text-[10px] text-slate-500">Rapikan alur tugas</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => toast.info("Sesi fokus 25 menit dimulai! Matikan distraksi sejenak.")}
            className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950"
            data-testid="quick-focus-button"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-white text-amber-500 shadow-sm dark:bg-slate-900">
              <Clock3 className="size-4" />
            </span>
            <span>
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Mulai fokus
              </span>
              <span className="text-[10px] text-slate-500">Sesi 25 menit</span>
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}

function RoadmapModal({
  open,
  onOpenChange,
  semester,
  onSave,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semester?: SemesterItem;
  onSave: (item: SemesterItem) => void;
  onDelete?: (id: string) => void;
}) {
  const [label, setLabel] = useState(semester?.label ?? "");
  const [credits, setCredits] = useState(semester?.credits ?? 20);
  const [status, setStatus] = useState<SemesterStatus>(semester?.status ?? "Rencana");
  const [progress, setProgress] = useState(semester?.progress ?? 0);
  const [courses, setCourses] = useState<string[]>(semester?.courses ?? []);
  const [courseInput, setCourseInput] = useState("");

  useEffect(() => {
    setLabel(semester?.label ?? "");
    setCredits(semester?.credits ?? 20);
    setStatus(semester?.status ?? "Rencana");
    setProgress(semester?.progress ?? 0);
    setCourses(semester?.courses ?? []);
    setCourseInput("");
  }, [semester, open]);

  const addCourse = () => {
    const trimmed = courseInput.trim();
    if (!trimmed) return;
    setCourses((prev) => [...prev, trimmed]);
    setCourseInput("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const computedProgress = status === "Lulus" ? 100 : status === "Rencana" ? 0 : progress;
    onSave({
      id: semester?.id ?? `sem-${Date.now()}`,
      label: label.trim(),
      credits: Number(credits) || 0,
      meta: `${Number(credits) || 0} SKS`,
      status,
      progress: Math.min(100, Math.max(0, Number(computedProgress) || 0)),
      courses,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl border-slate-200 p-0 sm:max-w-lg dark:border-slate-800">
        <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-5 dark:border-slate-800 dark:bg-slate-950">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-extrabold">
              {semester ? "Edit Semester Roadmap" : "Tambah Semester Baru"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs">
              Sesuaikan daftar mata kuliah, SKS, dan status semestermu.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6" data-testid="roadmap-modal-form">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Nama semester
              </label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Contoh: Semester 7"
                className="h-10 rounded-xl"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Jumlah SKS
              </label>
              <Input
                type="number"
                min={1}
                max={24}
                value={credits}
                onChange={(e) => setCredits(Number(e.target.value))}
                className="h-10 rounded-xl"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SemesterStatus)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="Lulus">Lulus</option>
                <option value="Sedang berjalan">Sedang berjalan</option>
                <option value="Rencana">Rencana</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Progress (%)
              </label>
              <Input
                type="number"
                min={0}
                max={100}
                disabled={status !== "Sedang berjalan"}
                value={status === "Lulus" ? 100 : status === "Rencana" ? 0 : progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Mata kuliah ({courses.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {courses.map((course, idx) => (
                <span
                  key={`${course}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
                >
                  {course}
                  <button
                    type="button"
                    onClick={() => setCourses((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-indigo-400 hover:text-indigo-700"
                    aria-label={`Hapus ${course}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                value={courseInput}
                onChange={(e) => setCourseInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCourse();
                  }
                }}
                placeholder="Tambah mata kuliah..."
                className="h-10 rounded-xl text-xs"
              />
              <Button type="button" variant="outline" onClick={addCourse} className="h-10 rounded-xl px-3">
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          <DialogFooter className="flex-row items-center justify-between gap-2 pt-2">
            {semester && onDelete ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => onDelete(semester.id)}
                className="gap-1.5 text-xs text-red-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="size-3.5" /> Hapus
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-indigo-600 text-xs text-white hover:bg-indigo-700"
              >
                <Check className="size-3.5" /> Simpan Roadmap
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Roadmap({
  semesters,
  tasks,
  onEditTask,
  onAddSemester,
  onEditSemester,
  completedCredits,
}: {
  semesters: SemesterItem[];
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onAddSemester: () => void;
  onEditSemester: (semester: SemesterItem) => void;
  completedCredits: number;
}) {
  return (
    <div className="space-y-6" data-testid="roadmap-view">
      <section
        className="rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_14px_30px_-25px_rgba(15,23,42,.5)] sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        data-testid="roadmap-intro"
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Badge className="border-0 bg-indigo-50 text-indigo-700 hover:bg-indigo-100">
              <GraduationCap className="mr-1 size-3" /> Perjalanan akademik
            </Badge>
            <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Roadmap Semester
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              Lihat mata kuliah yang sudah kamu lewati, fokus minggu ini, dan edit rencana semester sesuai targetmu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-6 rounded-2xl bg-slate-50 px-5 py-4 dark:bg-slate-950">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  SKS selesai
                </p>
                <p className="mt-1 font-heading text-xl font-extrabold text-slate-900 dark:text-white">
                  {completedCredits}{" "}
                  <span className="text-xs font-medium text-slate-400">/ 144</span>
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  IPK saat ini
                </p>
                <p className="mt-1 font-heading text-xl font-extrabold text-indigo-600">3.74</p>
              </div>
            </div>
            <Button
              onClick={onAddSemester}
              className="h-11 gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700"
              data-testid="add-semester-button"
            >
              <Plus className="size-4" /> Tambah Semester
            </Button>
          </div>
        </div>
      </section>

      <div className="relative space-y-4" data-testid="semester-roadmap-list">
        <div className="absolute bottom-8 left-[25px] top-8 hidden w-px bg-slate-200 md:block dark:bg-slate-800" />
        {semesters.map((semester, index) => {
          const current = semester.status === "Sedang berjalan";
          return (
            <section
              key={semester.id}
              className={`relative rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-6 ${
                current
                  ? "border-indigo-200 bg-white shadow-[0_18px_45px_-30px_rgba(79,70,229,.8)] dark:border-indigo-800 dark:bg-slate-900"
                  : "border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-slate-900/80"
              }`}
              data-testid={`semester-card-${index + 1}`}
            >
              <div className="flex flex-col gap-5 md:flex-row md:items-start">
                <div
                  className={`relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl ${
                    current
                      ? "bg-indigo-600 text-white"
                      : semester.status === "Lulus"
                        ? "bg-emerald-100 text-emerald-600"
                        : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {semester.status === "Lulus" ? (
                    <Check className="size-5" />
                  ) : current ? (
                    <Sparkles className="size-5" />
                  ) : (
                    <Circle className="size-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-lg font-extrabold text-slate-900 dark:text-white">
                        {semester.label}
                      </h3>
                      <Badge
                        variant="outline"
                        className={`border-0 text-[10px] ${
                          current
                            ? "bg-indigo-50 text-indigo-700"
                            : semester.status === "Lulus"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {semester.status}
                      </Badge>
                      <span className="text-xs font-semibold text-slate-400">{semester.meta}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditSemester(semester)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-300"
                      data-testid={`edit-semester-${semester.id}`}
                    >
                      <Pencil className="size-3" /> Edit
                    </button>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {semester.courses.map((course) => {
                      const matching = tasks.find((task) =>
                        task.title.toLowerCase().includes(course.toLowerCase().split(" ")[0]),
                      );
                      return (
                        <button
                          type="button"
                          onClick={() => matching && onEditTask(matching)}
                          key={course}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-indigo-800"
                          data-testid={`course-pill-${course.toLowerCase().replaceAll(" ", "-")}`}
                        >
                          <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            <BookOpen className="size-3 text-slate-400" />
                            {course}
                          </span>
                          <ChevronRight className="size-3 text-slate-300" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="hidden shrink-0 text-right md:block">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Progress
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    {semester.progress}%
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskCard({
  task,
  onEditTask,
  onToggleSubtask,
  onCycleStatus,
}: {
  task: Task;
  onEditTask: (task: Task) => void;
  onToggleSubtask: (task: Task, subtask: TaskSubtask) => void;
  onCycleStatus: (task: Task) => void;
}) {
  const progress = taskProgress(task);
  const priority = PRIORITY_META[task.priority];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onEditTask(task)}
      onKeyDown={(event) => {
        if (event.key === "Enter") onEditTask(task);
      }}
      className="group rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_12px_24px_-24px_rgba(15,23,42,.7)] transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
      data-testid={`task-card-${task.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <Badge
          className="border-0 px-2 py-1 text-[10px] font-bold"
          style={{
            backgroundColor: `${COURSE_COLORS[task.course_color] ?? COURSE_COLORS.indigo}15`,
            color: COURSE_COLORS[task.course_color] ?? COURSE_COLORS.indigo,
          }}
        >
          {task.course.split(" • ")[0]}
        </Badge>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onEditTask(task);
          }}
          className="grid size-7 place-items-center rounded-lg text-slate-300 opacity-0 transition-all hover:bg-slate-100 hover:text-indigo-600 group-hover:opacity-100 dark:hover:bg-slate-800"
          data-testid={`edit-task-${task.id}`}
          aria-label={`Edit ${task.title}`}
        >
          <Pencil className="size-3.5" />
        </button>
      </div>
      <h4 className="mt-3 font-heading text-sm font-extrabold leading-snug text-slate-900 dark:text-white">
        {task.title}
      </h4>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
        {task.description}
      </p>
      <div className="mt-4 flex items-center justify-between text-[10px] font-semibold text-slate-400">
        <span className={`rounded-md px-2 py-1 ${priority.className}`}>{priority.label}</span>
        <span className="flex items-center gap-1">
          <CalendarDays className="size-3" /> {formatDue(task.due_date)}
        </span>
      </div>
      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-slate-400">
          <span>Checklist</span>
          <span className="text-slate-500">
            {task.subtasks.filter((subtask) => subtask.completed).length}/{task.subtasks.length || 0}
          </span>
        </div>
        {task.subtasks.slice(0, 2).map((subtask) => (
          <label
            key={subtask.id}
            className="mb-2 flex cursor-pointer items-center gap-2 text-[11px] text-slate-500 last:mb-0 dark:text-slate-400"
            onClick={(event) => event.stopPropagation()}
            data-testid={`checklist-item-${task.id}-${subtask.id}`}
          >
            <Checkbox
              checked={subtask.completed}
              onCheckedChange={() => onToggleSubtask(task, subtask)}
            />
            <span className={subtask.completed ? "text-slate-400 line-through" : ""}>
              {subtask.title}
            </span>
          </label>
        ))}
        {task.subtasks.length > 2 && (
          <p className="mt-2 text-[10px] font-bold text-indigo-600">
            +{task.subtasks.length - 2} item lainnya
          </p>
        )}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-[10px] font-bold text-slate-400">{progress}%</span>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onCycleStatus(task);
          }}
          className="ml-1 grid size-7 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:hover:border-indigo-800 dark:hover:bg-indigo-950"
          data-testid={`advance-task-${task.id}`}
          aria-label="Pindahkan status"
        >
          <ArrowUpRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function Kanban({
  tasks,
  onAddToColumn,
  onEditTask,
  onToggleSubtask,
  onCycleStatus,
}: {
  tasks: Task[];
  onAddToColumn: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onToggleSubtask: (task: Task, subtask: TaskSubtask) => void;
  onCycleStatus: (task: Task) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | TaskPriority>("all");
  const visibleTasks = tasks.filter(
    (task) =>
      (filter === "all" || task.priority === filter) &&
      `${task.title} ${task.course}`.toLowerCase().includes(search.toLowerCase()),
  );
  const columns: { id: TaskStatus; label: string; dot: string }[] = [
    { id: "todo", label: "Belum selesai", dot: "bg-slate-400" },
    { id: "progress", label: "Sedang dikerjakan", dot: "bg-indigo-500" },
    { id: "review", label: "Review / revisi", dot: "bg-amber-500" },
    { id: "done", label: "Selesai", dot: "bg-emerald-500" },
  ];
  return (
    <div className="space-y-6" data-testid="kanban-view">
      <section
        className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_14px_30px_-25px_rgba(15,23,42,.5)] sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        data-testid="kanban-toolbar"
      >
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <Badge className="border-0 bg-indigo-50 text-indigo-700 hover:bg-indigo-100">
              <Columns3 className="mr-1 size-3" /> Focus board
            </Badge>
            <h2 className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Papan Kanban
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Pindahkan tugas sesuai ritmemu, satu kartu dalam satu waktu.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari tugas atau mata kuliah..."
                className="h-10 w-full rounded-xl border-slate-200 pl-9 text-xs sm:w-64 dark:border-slate-700"
                data-testid="task-search-input"
              />
            </label>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-950">
              <SlidersHorizontal className="ml-2 size-3.5 text-slate-400" />
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value as "all" | TaskPriority)}
                className="h-8 bg-transparent px-2 text-xs font-bold text-slate-600 outline-none dark:text-slate-300"
                data-testid="task-priority-filter"
              >
                <option value="all">Semua prioritas</option>
                <option value="urgent">Mendesak</option>
                <option value="high">Tinggi</option>
                <option value="medium">Sedang</option>
                <option value="low">Rendah</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <div className="flex gap-3 overflow-x-auto pb-4 xl:grid xl:grid-cols-4" data-testid="kanban-board">
        {columns.map((column) => {
          const columnTasks = visibleTasks.filter((task) => task.status === column.id);
          return (
            <section
              key={column.id}
              className="min-w-[286px] rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950"
              data-testid={`kanban-col-${column.id}`}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h3 className="flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  <span className={`size-2 rounded-full ${column.dot}`} />
                  {column.label}
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-slate-400 shadow-sm dark:bg-slate-900">
                    {columnTasks.length}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => onAddToColumn(column.id)}
                  className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-slate-700 dark:hover:bg-slate-900"
                  data-testid={`kanban-column-menu-${column.id}`}
                  aria-label={`Tambah ke ${column.label}`}
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <div className="space-y-3">
                {columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEditTask={onEditTask}
                    onToggleSubtask={onToggleSubtask}
                    onCycleStatus={onCycleStatus}
                  />
                ))}
                {!columnTasks.length && (
                  <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400 dark:border-slate-700">
                    Belum ada tugas di sini
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onAddToColumn(column.id)}
                className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-slate-200 py-2 text-[11px] font-bold text-slate-400 transition-colors hover:border-indigo-200 hover:bg-white hover:text-indigo-600 dark:border-slate-700 dark:hover:bg-slate-900"
                data-testid={`add-task-to-${column.id}`}
              >
                <Plus className="size-3" /> Tambah ke sini
              </button>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskModal({
  open,
  onOpenChange,
  task,
  defaultStatus,
  onSave,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task;
  defaultStatus?: TaskStatus;
  onSave: (input: TaskInput, taskId?: string) => void;
  onDelete?: (task: Task) => void;
}) {
  const [draft, setDraft] = useState<TaskInput>(taskToInput(task, defaultStatus));
  const [subtaskTitle, setSubtaskTitle] = useState("");
  useEffect(() => {
    setDraft(taskToInput(task, defaultStatus));
    setSubtaskTitle("");
  }, [task, defaultStatus, open]);
  const setField = <K extends keyof TaskInput>(key: K, value: TaskInput[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const addSubtask = () => {
    const title = subtaskTitle.trim();
    if (!title) return;
    setField("subtasks", [
      ...draft.subtasks,
      { id: `sub-${Date.now()}`, title, completed: false },
    ]);
    setSubtaskTitle("");
  };
  const toggleSubtask = (id: string) =>
    setField(
      "subtasks",
      draft.subtasks.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl border-slate-200 p-0 sm:max-w-xl dark:border-slate-800">
        <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-5 sm:px-6 dark:border-slate-800 dark:bg-slate-950">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950">
                <Pencil className="size-4" />
              </div>
              <div>
                <DialogTitle className="font-heading text-lg font-extrabold">
                  {task ? "Edit tugas" : "Tambah tugas baru"}
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs">
                  Simpan detail tugas supaya langkah berikutnya terasa jelas.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!draft.title.trim()) return;
            onSave(draft, task?.id);
          }}
          data-testid="task-modal-form"
        >
          <div className="space-y-5 px-5 py-5 sm:px-6">
            <div>
              <label
                htmlFor="task-title"
                className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Nama tugas
              </label>
              <Input
                id="task-title"
                value={draft.title}
                onChange={(event) => setField("title", event.target.value)}
                placeholder="Contoh: Review bab 2"
                className="h-11 rounded-xl"
                data-testid="task-title-input"
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="task-course"
                  className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Mata kuliah
                </label>
                <Input
                  id="task-course"
                  value={draft.course}
                  onChange={(event) => setField("course", event.target.value)}
                  className="h-11 rounded-xl"
                  data-testid="task-course-input"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="task-due"
                  className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Tenggat waktu
                </label>
                <Input
                  id="task-due"
                  type="date"
                  value={draft.due_date}
                  onChange={(event) => setField("due_date", event.target.value)}
                  className="h-11 rounded-xl"
                  data-testid="task-due-date-input"
                  required
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="task-priority"
                  className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Prioritas
                </label>
                <select
                  id="task-priority"
                  value={draft.priority}
                  onChange={(event) => setField("priority", event.target.value as TaskPriority)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
                  data-testid="task-priority-select"
                >
                  <option value="urgent">Mendesak</option>
                  <option value="high">Tinggi</option>
                  <option value="medium">Sedang</option>
                  <option value="low">Rendah</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="task-status"
                  className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Status
                </label>
                <select
                  id="task-status"
                  value={draft.status}
                  onChange={(event) => setField("status", event.target.value as TaskStatus)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
                  data-testid="task-status-select"
                >
                  <option value="todo">Belum dimulai</option>
                  <option value="progress">Sedang dikerjakan</option>
                  <option value="review">Review / revisi</option>
                  <option value="done">Selesai</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="task-hours"
                  className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Estimasi (jam)
                </label>
                <Input
                  id="task-hours"
                  type="number"
                  min="1"
                  value={draft.estimated_hours}
                  onChange={(event) => setField("estimated_hours", Number(event.target.value))}
                  className="h-11 rounded-xl"
                  data-testid="task-estimated-hours-input"
                  required
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="task-description"
                className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Catatan singkat
              </label>
              <Textarea
                id="task-description"
                value={draft.description}
                onChange={(event) => setField("description", event.target.value)}
                placeholder="Apa hasil akhir yang ingin kamu capai?"
                className="min-h-20 resize-none rounded-xl"
                data-testid="task-description-input"
              />
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Checklist kecil
                </label>
                <span className="text-[10px] font-bold text-slate-400">
                  {draft.subtasks.filter((item) => item.completed).length}/{draft.subtasks.length}
                </span>
              </div>
              <div className="space-y-2">
                {draft.subtasks.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-2 rounded-xl border border-slate-100 px-3 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300"
                    data-testid={`modal-checklist-item-${item.id}`}
                  >
                    <Checkbox
                      checked={item.completed}
                      onCheckedChange={() => toggleSubtask(item.id)}
                    />
                    <span className={item.completed ? "line-through opacity-50" : ""}>
                      {item.title}
                    </span>
                  </label>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <Input
                  value={subtaskTitle}
                  onChange={(event) => setSubtaskTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSubtask();
                    }
                  }}
                  placeholder="Tambah langkah kecil..."
                  className="h-10 rounded-xl text-xs"
                  data-testid="subtask-input"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addSubtask}
                  className="h-10 rounded-xl px-3 text-xs"
                  data-testid="add-subtask-button"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-row items-center justify-between gap-2 px-5 py-4 sm:px-6">
            {task && onDelete ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => onDelete(task)}
                className="gap-2 text-xs text-red-500 hover:bg-red-50 hover:text-red-600"
                data-testid="delete-task-button"
              >
                <Trash2 className="size-3.5" /> Hapus
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl text-xs"
                data-testid="cancel-task-button"
              >
                Batal
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                data-testid="save-task-button"
              >
                <Check className="size-3.5" /> Simpan tugas
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MobileNav({
  view,
  onViewChange,
}: {
  view: ViewName;
  onViewChange: (view: ViewName) => void;
}) {
  return (
    <nav
      className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl border border-slate-200/80 bg-white/90 p-2 shadow-[0_16px_40px_-18px_rgba(15,23,42,.55)] backdrop-blur-xl lg:hidden dark:border-slate-700 dark:bg-slate-900/90"
      data-testid="mobile-navigation-bar"
    >
      {(Object.keys(VIEW_META) as ViewName[]).map((item) => {
        const Icon = VIEW_META[item].icon;
        const active = item === view;
        return (
          <button
            type="button"
            key={item}
            onClick={() => onViewChange(item)}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-bold transition-colors ${
              active
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                : "text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
            data-testid={`mobile-nav-${item}-button`}
          >
            <Icon className="size-4" />
            <span className="truncate">
              {item === "dashboard" ? "Beranda" : item === "roadmap" ? "Semester" : "Tugas"}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent("taskmate:add-task"))}
        className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-md hover:bg-indigo-700"
        data-testid="mobile-add-task-button"
        aria-label="Tambah tugas"
      >
        <Plus className="size-5" />
      </button>
    </nav>
  );
}

export default function Home() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(() =>
    readStorage<UserProfile | null>(AUTH_CURRENT_KEY, null),
  );
  const [view, setView] = useState<ViewName>("dashboard");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>("todo");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const roadmapStorageKey = user ? `taskmate-roadmap-${user.email}` : "taskmate-roadmap-guest";
  const notifStorageKey = user ? `taskmate-notifs-${user.email}` : "taskmate-notifs-guest";

  const [semesters, setSemesters] = useState<SemesterItem[]>(() =>
    readStorage<SemesterItem[]>(roadmapStorageKey, DEFAULT_SEMESTERS),
  );
  const [roadmapModalOpen, setRoadmapModalOpen] = useState(false);
  const [editingSemester, setEditingSemester] = useState<SemesterItem | undefined>();

  const [activityNotifs, setActivityNotifs] = useState<AppNotification[]>(() =>
    readStorage<AppNotification[]>(notifStorageKey, []),
  );
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() =>
    readStorage<string[]>(`${notifStorageKey}-read`, []),
  );
  const [browserNotifEnabled, setBrowserNotifEnabled] = useState(
    () => typeof Notification !== "undefined" && Notification.permission === "granted",
  );
  const [soundEnabled, setSoundEnabled] = useState(() =>
    readStorage<boolean>("taskmate-notif-sound", true),
  );
  const [remindedSession, setRemindedSession] = useState(false);

  useEffect(() => {
    setSemesters(readStorage<SemesterItem[]>(roadmapStorageKey, DEFAULT_SEMESTERS));
    setActivityNotifs(readStorage<AppNotification[]>(notifStorageKey, []));
    setReadNotifIds(readStorage<string[]>(`${notifStorageKey}-read`, []));
  }, [roadmapStorageKey, notifStorageKey]);

  const tasksQuery = useQuery({ queryKey: ["tasks"], queryFn: fetchTasks, retry: false });
  const tasks = tasksQuery.data ?? FALLBACK_TASKS;

  const pushNotification = (
    title: string,
    message: string,
    kind: AppNotification["kind"] = "activity",
  ) => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title,
      message,
      time: "Baru saja",
      read: false,
      kind,
    };
    setActivityNotifs((prev) => {
      const next = [newNotif, ...prev].slice(0, 20);
      writeStorage(notifStorageKey, next);
      return next;
    });
    if (soundEnabled) {
      playNotifChime();
    }
    if (browserNotifEnabled && typeof Notification !== "undefined") {
      new Notification(title, { body: message });
    }
  };

  const deadlineNotifs = useMemo<AppNotification[]>(() => {
    return tasks
      .filter((t) => t.status !== "done")
      .map((t) => {
        const diff = daysUntilDue(t.due_date);
        if (diff < 0) {
          return {
            id: `due-${t.id}`,
            title: `Deadline terlewat: ${t.title}`,
            message: `Seharusnya selesai ${formatDue(t.due_date)} (${t.course.split(" • ")[0]}).`,
            time: "Pengingat otomatis",
            read: readNotifIds.includes(`due-${t.id}`),
            kind: "deadline" as const,
          };
        }
        if (diff <= 3) {
          return {
            id: `due-${t.id}`,
            title: diff === 0 ? `Deadline hari ini: ${t.title}` : `Deadline ${diff} hari lagi: ${t.title}`,
            message: `Tenggat ${formatDue(t.due_date)} • ${t.course.split(" • ")[0]}`,
            time: "Pengingat otomatis",
            read: readNotifIds.includes(`due-${t.id}`),
            kind: "deadline" as const,
          };
        }
        return null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [tasks, readNotifIds]);

  const allNotifications = useMemo(() => {
    const merged = [
      ...deadlineNotifs,
      ...activityNotifs.map((n) => ({ ...n, read: n.read || readNotifIds.includes(n.id) })),
    ];
    return merged;
  }, [deadlineNotifs, activityNotifs, readNotifIds]);

  const unreadCount = useMemo(
    () => allNotifications.filter((n) => !n.read).length,
    [allNotifications],
  );

  const saveMutation = useMutation({
    mutationFn: ({ taskId, input }: { taskId?: string; input: TaskInput }) =>
      saveTask(taskId, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setModalOpen(false);
      const msg = variables.taskId ? "Tugas berhasil diperbarui" : "Tugas baru sudah ditambahkan";
      toast.success(msg);
      pushNotification(msg, variables.input.title, "activity");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ task, changes }: { task: Task; changes: Partial<Task> }) =>
      updateTask(task, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (task: Task) => {
      try {
        await apiDelete<void>(`/tasks/${task.id}`);
      } catch {
        removeLocalTask(task.id);
      }
      return task;
    },
    onSuccess: (task) => {
      removeLocalTask(task.id);
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setModalOpen(false);
      toast.success("Tugas dihapus dari papan");
      pushNotification("Tugas dihapus", task.title, "activity");
    },
  });

  const openAdd = (status: TaskStatus = "todo") => {
    setEditingTask(undefined);
    setDefaultStatus(status);
    setModalOpen(true);
  };
  const openEdit = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleToggleSubtask = (task: Task, subtask: TaskSubtask) => {
    updateMutation.mutate({
      task,
      changes: {
        subtasks: task.subtasks.map((item) =>
          item.id === subtask.id ? { ...item, completed: !item.completed } : item,
        ),
      },
    });
    toast.success(subtask.completed ? "Checklist dibuka lagi" : "Checklist selesai");
  };

  const handleCycleStatus = (task: Task) => {
    const order: TaskStatus[] = ["todo", "progress", "review", "done"];
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    updateMutation.mutate({ task, changes: { status: next } });
    toast.success(`Status dipindahkan ke ${STATUS_META[next].label}`);
    pushNotification(`Status berubah: ${task.title}`, `Dipindahkan ke ${STATUS_META[next].label}`, "activity");
  };

  const handleSaveSemester = (item: SemesterItem) => {
    setSemesters((prev) => {
      const exists = prev.some((s) => s.id === item.id);
      const next = exists ? prev.map((s) => (s.id === item.id ? item : s)) : [...prev, item];
      writeStorage(roadmapStorageKey, next);
      return next;
    });
    setRoadmapModalOpen(false);
    toast.success("Roadmap berhasil disimpan");
    pushNotification("Roadmap diperbarui", `${item.label} (${item.status})`, "roadmap");
  };

  const handleDeleteSemester = (id: string) => {
    setSemesters((prev) => {
      const next = prev.filter((s) => s.id !== id);
      writeStorage(roadmapStorageKey, next);
      return next;
    });
    setRoadmapModalOpen(false);
    toast.success("Semester dihapus dari roadmap");
  };

  const handleEnableBrowserNotif = async () => {
    if (typeof Notification === "undefined") {
      toast.error("Browser tidak mendukung notifikasi desktop.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setBrowserNotifEnabled(true);
      toast.success("Notifikasi browser diaktifkan!");
      new Notification("TaskMate", {
        body: "Notifikasi pengingat deadline dan aktivitas sekarang aktif.",
      });
    } else {
      toast.error("Izin notifikasi ditolak oleh browser.");
    }
  };

  const handleMarkAllRead = () => {
    const ids = allNotifications.map((n) => n.id);
    setReadNotifIds(ids);
    writeStorage(`${notifStorageKey}-read`, ids);
    setActivityNotifs((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeStorage(notifStorageKey, next);
      return next;
    });
  };

  const handleMarkOneRead = (id: string) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeStorage(`${notifStorageKey}-read`, next);
      return next;
    });
    setActivityNotifs((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      writeStorage(notifStorageKey, next);
      return next;
    });
  };

  useEffect(() => {
    if (!user || remindedSession || !deadlineNotifs.length) return;
    setRemindedSession(true);
    const urgentCount = deadlineNotifs.filter((n) => !n.read).length;
    if (urgentCount > 0) {
      toast.warning(`Ada ${urgentCount} pengingat deadline tugas yang perlu dicek!`, {
        duration: 5000,
      });
      if (browserNotifEnabled && typeof Notification !== "undefined") {
        new Notification("Pengingat Deadline TaskMate", {
          body: `Ada ${urgentCount} tugas mendekati atau melewati tenggat waktu.`,
        });
      }
    }
  }, [user, remindedSession, deadlineNotifs, browserNotifEnabled]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      writeStorage("taskmate-notif-sound", next);
      toast.success(next ? "Bunyi notifikasi aktif" : "Bunyi notifikasi dimatikan");
      return next;
    });
  };

  const handleTestNotif = () => {
    toast.success("Tes notifikasi berhasil! Sistem pengingat aktif.");
    pushNotification(
      "Tes Notifikasi TaskMate",
      "Pengingat tugas, roadmap, dan browser notification berjalan normal.",
      "activity",
    );
  };

  const handleClearNotifs = () => {
    setActivityNotifs([]);
    writeStorage(notifStorageKey, []);
    const dueIds = deadlineNotifs.map((n) => n.id);
    setReadNotifIds(dueIds);
    writeStorage(`${notifStorageKey}-read`, dueIds);
    toast.info("Riwayat aktivitas notifikasi dibersihkan.");
  };

  const handleLogout = () => {
    try {
      window.localStorage.removeItem(AUTH_CURRENT_KEY);
    } catch {
      // Ignore
    }
    setUser(null);
    toast.info("Kamu telah keluar dari akun.");
  };

  const activeTasks = useMemo(() => tasks.filter((task) => task.status !== "done"), [tasks]);
  const completedCredits = useMemo(
    () =>
      semesters
        .filter((s) => s.status === "Lulus")
        .reduce((sum, s) => sum + s.credits, 0),
    [semesters],
  );
  const currentSemester = useMemo(
    () => semesters.find((s) => s.status === "Sedang berjalan") ?? semesters[0],
    [semesters],
  );

  useEffect(() => {
    const handleAdd = () => openAdd("todo");
    window.addEventListener("taskmate:add-task", handleAdd);
    return () => window.removeEventListener("taskmate:add-task", handleAdd);
  }, []);

  if (!user) {
    return (
      <div className={theme === "dark" ? "dark" : ""}>
        <AuthPage onLogin={setUser} />
        <Toaster richColors position="bottom-right" />
      </div>
    );
  }

  return (
    <div className={theme === "dark" ? "dark" : ""}>
      <div
        className="min-h-svh bg-[#f8fafc] font-sans text-slate-900 dark:bg-[#0f172a] dark:text-slate-100"
        data-testid="taskmate-app-shell"
      >
        <div className="flex min-h-svh">
          <Sidebar
            view={view}
            onViewChange={(next) => {
              setView(next);
              setMobileMenuOpen(false);
            }}
            onAddTask={() => openAdd("todo")}
            activeCount={activeTasks.length}
            currentSemester={currentSemester}
          />
          <div className="min-w-0 flex-1">
            <Header
              view={view}
              user={user}
              onAddTask={() => openAdd("todo")}
              theme={theme}
              onToggleTheme={() =>
                setTheme((current) => (current === "light" ? "dark" : "light"))
              }
              onMobileMenu={() => setMobileMenuOpen((current) => !current)}
              notifications={allNotifications}
              unreadCount={unreadCount}
              onMarkAllRead={handleMarkAllRead}
              onMarkOneRead={handleMarkOneRead}
              browserNotifEnabled={browserNotifEnabled}
              onEnableBrowserNotif={handleEnableBrowserNotif}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onTestNotif={handleTestNotif}
              onClearNotifs={handleClearNotifs}
              onLogout={handleLogout}
            />
            {mobileMenuOpen && (
              <div
                className="absolute inset-x-3 top-[76px] z-30 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl lg:hidden dark:border-slate-800 dark:bg-slate-900"
                data-testid="mobile-menu-panel"
              >
                {(Object.keys(VIEW_META) as ViewName[]).map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => {
                      setView(item);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold ${
                      item === view
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-500 hover:bg-slate-50"
                    }`}
                    data-testid={`mobile-menu-${item}-link`}
                  >
                    {(() => {
                      const Icon = VIEW_META[item].icon;
                      return <Icon className="size-4" />;
                    })()}
                    {VIEW_META[item].label}
                  </button>
                ))}
                <a
                  href={WHATSAPP_HELP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex w-full items-center gap-3 rounded-xl bg-emerald-50 px-3 py-3 text-left text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  data-testid="mobile-whatsapp-help"
                >
                  <MessageCircle className="size-4" /> Bantuan WhatsApp
                </a>
              </div>
            )}
            <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-6 sm:px-8 lg:px-10 lg:pb-10 lg:pt-8">
              {tasksQuery.isPending ? (
                <div
                  className="grid min-h-[60vh] place-items-center"
                  data-testid="tasks-loading-state"
                >
                  <div className="text-center">
                    <div className="mx-auto size-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
                    <p className="mt-4 text-sm font-semibold text-slate-500">
                      Menyiapkan workspace kamu...
                    </p>
                  </div>
                </div>
              ) : view === "dashboard" ? (
                <Dashboard
                  user={user}
                  tasks={tasks}
                  onAddTask={() => openAdd("todo")}
                  onEditTask={openEdit}
                  onOpenKanban={() => setView("kanban")}
                  completedCredits={completedCredits}
                />
              ) : view === "roadmap" ? (
                <Roadmap
                  semesters={semesters}
                  tasks={tasks}
                  onEditTask={openEdit}
                  onAddSemester={() => {
                    setEditingSemester(undefined);
                    setRoadmapModalOpen(true);
                  }}
                  onEditSemester={(sem) => {
                    setEditingSemester(sem);
                    setRoadmapModalOpen(true);
                  }}
                  completedCredits={completedCredits}
                />
              ) : (
                <Kanban
                  tasks={activeTasks.concat(tasks.filter((task) => task.status === "done"))}
                  onAddToColumn={(status) => openAdd(status)}
                  onEditTask={openEdit}
                  onToggleSubtask={handleToggleSubtask}
                  onCycleStatus={handleCycleStatus}
                />
              )}
            </main>
          </div>
        </div>
        <MobileNav view={view} onViewChange={setView} />
        <TaskModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          task={editingTask}
          defaultStatus={defaultStatus}
          onSave={(input, taskId) => saveMutation.mutate({ input, taskId })}
          onDelete={(task) => deleteMutation.mutate(task)}
        />
        <RoadmapModal
          open={roadmapModalOpen}
          onOpenChange={setRoadmapModalOpen}
          semester={editingSemester}
          onSave={handleSaveSemester}
          onDelete={handleDeleteSemester}
        />
        <Toaster richColors position="bottom-right" />
      </div>
    </div>
  );
}
