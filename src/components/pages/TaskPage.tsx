import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Circle, Info, Loader2, RefreshCw } from 'lucide-react';
import { extractFriendlyErrorMessage } from '../../lib/firebase';
import {
  completeChecklistTask,
  fetchActiveTasks,
  fetchUserTaskCompletions,
} from '../../lib/firestoreService';
import {
  AppRoute,
  formatShortDate,
  type PlatformTask,
  type TaskCompletion,
  type UserProfile,
} from '../../lib/types';

interface TaskPageProps {
  profile: UserProfile;
  isAdmin: boolean;
  onNavigate: (route: AppRoute) => void;
  onNotify: (message: string) => void;
}

export function TaskPage({ profile, isAdmin, onNavigate, onNotify }: TaskPageProps) {
  const [tasks, setTasks] = useState<PlatformTask[]>([]);
  const [completions, setCompletions] = useState<Record<string, TaskCompletion>>({});
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [taskList, doneList] = await Promise.all([
        fetchActiveTasks(false),
        fetchUserTaskCompletions(profile.uid),
      ]);
      setTasks(taskList);
      const map: Record<string, TaskCompletion> = {};
      for (const item of doneList) {
        map[item.taskId] = item;
      }
      setCompletions(map);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [profile.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const completedCount = tasks.filter((t) => Boolean(completions[t.id])).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleComplete = async (task: PlatformTask) => {
    if (completions[task.id]) return;
    setErrorMsg(null);
    setBusyTaskId(task.id);
    try {
      await completeChecklistTask({
        uid: profile.uid,
        username: profile.username,
        task,
      });
      await loadData();
      onNotify(`Completed "${task.title}" (logged in DEMO ledger).`);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setBusyTaskId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#52655d]">
            Onboarding &amp; Compliance · Non-Monetary Checklist
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">Checklist Tasks</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#d6cbb3] bg-[#fcfaf4] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.ADMIN)}
              className="min-h-[40px] px-4 rounded-xl bg-[#0f3d2e] text-white text-xs font-semibold hover:bg-[#15523e] cursor-pointer"
            >
              Manage Tasks
            </button>
          )}
        </div>
      </div>

      {/* Progress Summary */}
      <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-sm font-bold text-[#0d2b20]">Completion Progress</p>
          <p className="text-sm font-bold text-[#0f3d2e] tabular-nums-mono">
            {completedCount} / {tasks.length} ({pct}%)
          </p>
        </div>
        <div className="mt-3 h-2.5 w-full rounded-full bg-[#e8dfc9] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0f3d2e] transition-transform origin-left duration-200"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
        <p className="mt-3 text-xs text-[#617069] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 text-[#0f3d2e]" />
          Completing checklist steps logs a PKR 0.00 DEMO activity entry. No cash rewards are accrued.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Task List */}
      <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] overflow-hidden">
        {loading ? (
          <div className="divide-y divide-[#ebe3d1]">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-56 rounded bg-[#ebe3d1]" />
                  <div className="h-3 w-80 max-w-full rounded bg-[#f1ebdc]" />
                </div>
                <div className="h-10 w-24 rounded-xl bg-[#ebe3d1]" />
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#182c24]">No active tasks published yet</p>
            <p className="mt-1 text-xs text-[#617069] max-w-sm mx-auto">
              Administrators can create onboarding, security, and compliance checklist items from
              the Admin Console.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.ADMIN)}
                className="mt-4 min-h-[42px] px-4 rounded-xl bg-[#0f3d2e] text-white text-xs font-semibold hover:bg-[#15523e] cursor-pointer"
              >
                Open Admin Task Manager
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#ebe3d1]">
            {tasks.map((task) => {
              const done = completions[task.id];
              return (
                <li
                  key={task.id}
                  className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#9ca6a0] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold ${
                          done ? 'text-[#55655e] line-through' : 'text-[#14241d]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-1 text-xs text-[#54635c] leading-relaxed">
                        {task.description}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#6d7873] capitalize">
                        {task.category} · {task.pointsLabel}
                        {done ? ` · Completed ${formatShortDate(done.completedAt)}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="sm:shrink-0 pl-8 sm:pl-0">
                    {done ? (
                      <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                        Completed
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyTaskId !== null}
                        onClick={() => void handleComplete(task)}
                        className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 cursor-pointer"
                      >
                        {busyTaskId === task.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Mark Complete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
