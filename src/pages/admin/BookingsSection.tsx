import { useEffect, useState } from "react";
import {
  Pencil, Trash2, CalendarCheck, Sparkles, CheckCircle2, Ban, UserX, ClipboardList,
  User, DoorOpen, CalendarDays, Clock, FileText, UserCheck, ListChecks
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import EntitySectionShell from "@/components/admin/EntitySectionShell";
import EntityFormDialog, { Field } from "@/components/admin/EntityFormDialog";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
} from "recharts";
import { lessonBookingService, scheduleService, clientService, trainerService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { LessonBooking, ScheduleLesson, Client, Trainer, BookingStatus } from "@/types/entities";
import { BOOKING_STATUS_LABELS } from "@/types/entities";

const schema = z.object({
  clientId: z.string().min(1, "Выберите клиента"),
  lessonId: z.string().min(1, "Выберите занятие"),
  status: z.enum(["new", "confirmed", "completed", "cancelled", "noshow"]),
  note: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { clientId: "", lessonId: "", status: "new", note: "" };

const STATUS_BADGE: Record<BookingStatus, string> = {
  new: "bg-sky-600", confirmed: "bg-emerald-600", completed: "bg-slate-500", cancelled: "bg-red-500", noshow: "bg-amber-500",
};

export default function BookingsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<LessonBooking[] | null>(null);
  const [lessons, setLessons] = useState<ScheduleLesson[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<LessonBooking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LessonBooking | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = lessonBookingService.subscribe(setItems);
    const u2 = scheduleService.subscribe(setLessons);
    const u3 = clientService.subscribe(setClients);
    const u4 = trainerService.subscribe(setTrainers);
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (b: LessonBooking) => {
    setEditing(b); setFormOpen(true);
    form.reset({ clientId: b.clientId, lessonId: b.lessonId, status: b.status, note: b.note });
  };

  const onSubmit = async (v: FormValues) => {
    const number = editing?.number ?? `ЗП-0${454 + Math.floor(Math.random() * 40)}`;
    if (editing) {
      await lessonBookingService.update(editing.id, v);
      toast({ title: "Запись обновлена", description: number });
    } else {
      await lessonBookingService.create({ ...v, number, createdAt: new Date().toLocaleString("ru-RU") });
      toast({ title: "Запись создана", description: number });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await lessonBookingService.remove(deleteTarget.id);
    toast({ title: "Запись удалена", description: deleteTarget.number });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const clientName = (id: string) => clients.find((c) => c.id === id)?.fullName ?? "—";
  const lessonObj = (id: string) => lessons.find((x) => x.id === id);
  const lessonLabel = (id: string) => {
    const l = lessonObj(id);
    if (!l) return "—";
    return `${l.date} ${l.startTime} · ${l.hall}`;
  };
  const lessonServiceName = (id: string) => {
    // serviceId у занятия — показываем как id-фолбэк; если есть сервисный стейт — замените на serviceName
    const l = lessonObj(id);
    return l ? l.hall : "—";
  };
  const lessonTrainer = (id: string) => {
    const l = lessonObj(id);
    if (!l) return "—";
    return trainers.find((t) => t.id === l.trainerId)?.fullName ?? "—";
  };

  const newCount = list.filter((b) => b.status === "new").length;
  const confirmed = list.filter((b) => b.status === "confirmed").length;
  const completed = list.filter((b) => b.status === "completed").length;
  const cancelled = list.filter((b) => b.status === "cancelled").length;
  const noshow = list.filter((b) => b.status === "noshow").length;

  const byTrainer = trainers.map((t) => ({
    name: `${t.fullName.split(" ")[0]} ${t.fullName.split(" ")[1]?.[0] ?? ""}.`,
    bookings: list.filter((b) => {
      const l = lessons.find((x) => x.id === b.lessonId);
      return l?.trainerId === t.id;
    }).length,
  }));

  const byStatus = (Object.keys(BOOKING_STATUS_LABELS) as BookingStatus[]).map((s) => ({
    status: s,
    count: list.filter((b) => b.status === s).length,
  }));

  const byLesson = lessons
    .map((l) => ({ lesson: l, count: list.filter((b) => b.lessonId === l.id).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const recent = [...list].slice(0, 4);

  return (
    <EntitySectionShell<LessonBooking>
      title="Записи на занятия"
      description="Записи клиентов на групповые и персональные занятия"
      icon={CalendarCheck}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по номеру или клиенту..."
      onAdd={openCreate}
      addLabel="Добавить запись"

      renderDetails={(b) => (
        <div className="space-y-5">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <CalendarCheck className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">Запись {b.number}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Создана {b.createdAt}</p>
            </div>
            <Badge className={STATUS_BADGE[b.status]}>{BOOKING_STATUS_LABELS[b.status]}</Badge>
          </div>

          {/* Клиент + занятие */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Клиент</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <User className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{clientName(b.clientId)}</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Занятие</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <DoorOpen className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{lessonServiceName(b.lessonId)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <CalendarDays className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{lessonLabel(b.lessonId)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <UserCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Тренер: {lessonTrainer(b.lessonId)}</span>
              </div>
            </div>
          </div>

          {/* Заметка */}
          {b.note && (
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Заметка</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">{b.note}</p>
            </div>
          )}
        </div>
      )}

      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование записи" : "Новая запись"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Клиент" error={form.formState.errors.clientId?.message} className="sm:col-span-2">
              <Select value={form.watch("clientId")} onValueChange={(v) => form.setValue("clientId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите клиента" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Занятие" error={form.formState.errors.lessonId?.message} className="sm:col-span-2">
              <Select value={form.watch("lessonId")} onValueChange={(v) => form.setValue("lessonId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите занятие" /></SelectTrigger>
                <SelectContent>
                  {lessons.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.date} {l.startTime} — {l.hall}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Статус">
              <Select value={form.watch("status")} onValueChange={(v) => form.setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(BOOKING_STATUS_LABELS) as BookingStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{BOOKING_STATUS_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Заметка" className="sm:col-span-2">
              <Input {...form.register("note")} />
            </Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Новые" value={newCount} icon={Sparkles} tone="info" />
          <StatWidget title="Подтверждённые" value={confirmed} icon={CheckCircle2} tone="success" />
          <StatWidget title="Выполненные" value={completed} icon={CalendarCheck} tone="default" />
          <StatWidget title="Отменённые" value={cancelled} icon={Ban} tone="danger" />
          <StatWidget title="Неявки" value={noshow} icon={UserX} tone="warning" />
          <StatWidget title="Всего записей" value={list.length} icon={ClipboardList} tone="info" />
        </div>
      }
      columns={[
        { header: "Номер", render: (b) => <span className="font-mono text-sm font-medium">{b.number}</span> },
        { header: "Клиент", render: (b) => <span>{clientName(b.clientId)}</span> },
        { header: "Занятие", render: (b) => <span className="text-sm text-muted-foreground">{lessonLabel(b.lessonId)}</span> },
        { header: "Создана", render: (b) => <span className="text-sm text-muted-foreground">{b.createdAt}</span> },
        { header: "Статус", render: (b) => <Badge className={STATUS_BADGE[b.status]}>{BOOKING_STATUS_LABELS[b.status]}</Badge> },
        { header: "Заметка", render: (b) => <span className="text-xs text-muted-foreground truncate max-w-[180px] inline-block">{b.note || "—"}</span> },
      ]}
      renderActions={(b) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(b)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(b) => `Запись: ${b.number}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {/* 1. Записи по тренерам (было) */}
          <WidgetCard title="Записи по тренерам" icon={<ClipboardList className="h-4 w-4 text-emerald-500" />} description="Сколько записей у каждого тренера">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byTrainer}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={25} allowDecimals={false} />
                <ChartTooltip />
                <Bar dataKey="bookings" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>

          {/* 2. Распределение по статусам (новое) */}
          <WidgetCard title="Распределение по статусам" icon={<ListChecks className="h-4 w-4 text-emerald-500" />} description="Доля записей">
            <div className="space-y-3">
              {byStatus.map((s) => {
                const pct = list.length ? Math.round((s.count / list.length) * 100) : 0;
                return (
                  <div key={s.status}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <Badge className={STATUS_BADGE[s.status]}>{BOOKING_STATUS_LABELS[s.status]}</Badge>
                      <span className="text-muted-foreground">{s.count} · {pct}%</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                );
              })}
            </div>
          </WidgetCard>

          {/* 3. Топ занятий по записям (новое) */}
          <WidgetCard title="Топ занятий" icon={<CalendarDays className="h-4 w-4 text-emerald-500" />} description="По количеству записей">
            {byLesson.length === 0 ? (
              <p className="text-sm text-muted-foreground">Нет данных</p>
            ) : (
              <div className="space-y-3">
                {byLesson.map(({ lesson, count }) => (
                  <div key={lesson.id} className="flex items-center justify-between gap-2 rounded-lg border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{lesson.date} {lesson.startTime}</p>
                      <p className="truncate text-xs text-muted-foreground">{lesson.hall}</p>
                    </div>
                    <Badge className="bg-emerald-600">{count}</Badge>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>

          {/* 4. Последние записи (новое) */}
          <WidgetCard title="Последние записи" icon={<Clock className="h-4 w-4 text-emerald-500" />} description="Недавно созданные">
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">Нет записей</p>
            ) : (
              <div className="space-y-3">
                {recent.map((b) => (
                  <div key={b.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{b.number} · {clientName(b.clientId)}</p>
                      <p className="truncate text-xs text-muted-foreground">{b.createdAt}</p>
                    </div>
                    <Badge className={STATUS_BADGE[b.status]}>{BOOKING_STATUS_LABELS[b.status]}</Badge>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
        </div>
      }
    />
  );
}