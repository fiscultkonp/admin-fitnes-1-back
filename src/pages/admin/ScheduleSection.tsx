import { useEffect, useState } from "react";
import { Pencil, Trash2, CalendarDays, CalendarClock, Armchair, Ban, ArrowLeftRight, Clock,
  DoorOpen, User, Timer, FileText, TrendingUp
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
} from "recharts";
import { scheduleService, serviceService, trainerService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { ScheduleLesson, Service, Trainer, LessonStatus } from "@/types/entities";
import { LESSON_STATUS_LABELS } from "@/types/entities";

const schema = z.object({
  serviceId: z.string().min(1, "Выберите услугу"),
  trainerId: z.string().min(1, "Выберите тренера"),
  hall: z.string().min(2, "Укажите зал"),
  date: z.string().min(8),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  capacity: z.coerce.number().min(1),
  booked: z.coerce.number().min(0),
  status: z.enum(["planned", "ongoing", "completed", "cancelled", "moved"]),
  note: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { serviceId: "", trainerId: "", hall: "", date: "", startTime: "", endTime: "", capacity: 12, booked: 0, status: "planned", note: "" };

const STATUS_BADGE: Record<LessonStatus, string> = {
  planned: "bg-emerald-600", ongoing: "bg-sky-600", completed: "bg-slate-500", cancelled: "bg-red-500", moved: "bg-amber-500",
};

const TODAY = "2026-11-30";

export default function ScheduleSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<ScheduleLesson[] | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ScheduleLesson | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleLesson | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = scheduleService.subscribe(setItems);
    const u2 = serviceService.subscribe(setServices);
    const u3 = trainerService.subscribe(setTrainers);
    return () => { u1(); u2(); u3(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (l: ScheduleLesson) => {
    setEditing(l); setFormOpen(true);
    form.reset({ serviceId: l.serviceId, trainerId: l.trainerId, hall: l.hall, date: l.date, startTime: l.startTime, endTime: l.endTime, capacity: l.capacity, booked: l.booked, status: l.status, note: l.note });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await scheduleService.update(editing.id, v);
      toast({ title: "Занятие обновлено" });
    } else {
      await scheduleService.create(v);
      toast({ title: "Занятие добавлено в расписание" });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await scheduleService.remove(deleteTarget.id);
    toast({ title: "Занятие удалено" });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? "—";
  const trainerName = (id: string) => trainers.find((t) => t.id === id)?.fullName ?? "—";
  const today = list.filter((l) => l.date === TODAY);
  const week = list.filter((l) => l.date >= TODAY && l.date <= "2026-12-06");
  const freeSeats = list.filter((l) => l.status === "planned").reduce((s, l) => s + (l.capacity - l.booked), 0);
  const cancelled = list.filter((l) => l.status === "cancelled").length;
  const moved = list.filter((l) => l.status === "moved").length;
  const avgLoad = list.length ? Math.round(list.reduce((s, l) => s + (l.capacity ? (l.booked / l.capacity) * 100 : 0), 0) / list.length) : 0;

  const hourLoad = ["09", "10", "11", "12", "17", "18", "19", "20"].map((h) => {
    const ls = list.filter((l) => l.startTime.startsWith(h) && l.capacity > 0);
    const load = ls.length ? Math.round(ls.reduce((s, l) => s + (l.booked / l.capacity) * 100, 0) / ls.length) : 0;
    return { hour: `${h}:00`, load };
  });

  const weekData = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d, i) => {
    const day = new Date("2026-11-30");
    day.setDate(day.getDate() + i);
    const ds = day.toISOString().slice(0, 10);
    return { day: d, count: list.filter((l) => l.date === ds).length };
  });

  // Загрузка по залам
  const hallLoad = Array.from(new Set(list.map((l) => l.hall))).map((hall) => {
    const ls = list.filter((l) => l.hall === hall && l.capacity > 0);
    const load = ls.length ? Math.round(ls.reduce((s, l) => s + (l.booked / l.capacity) * 100, 0) / ls.length) : 0;
    return { hall, load };
  }).sort((a, b) => b.load - a.load);

  return (
    <EntitySectionShell<ScheduleLesson>
      title="Расписание занятий"
      description="Занятия по залам и тренерам, загрузка и свободные места"
      icon={CalendarDays}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по услуге, залу, тренеру..."
      onAdd={openCreate}
      addLabel="Добавить занятие"

      renderDetails={(l) => (
        <div className="space-y-5">
          {/* Шапка */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <CalendarDays className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{serviceName(l.serviceId)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{l.date === TODAY ? "Сегодня" : l.date} · {l.startTime}–{l.endTime}</p>
            </div>
            <Badge className={STATUS_BADGE[l.status]}>{LESSON_STATUS_LABELS[l.status]}</Badge>
          </div>

          {/* Зал + тренер */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Организация</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <DoorOpen className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{l.hall}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <User className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{trainerName(l.trainerId)}</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Время</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <CalendarDays className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{l.date}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Timer className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{l.startTime}–{l.endTime}</span>
              </div>
            </div>
          </div>

          {/* Заполненность */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Заполненность</p>
              <span className="text-sm font-bold text-slate-900 dark:text-white">{l.booked}/{l.capacity}</span>
            </div>
            <Progress value={l.capacity ? (l.booked / l.capacity) * 100 : 0} className="h-2" />
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              Свободно мест: {Math.max(0, l.capacity - l.booked)}
            </p>
          </div>

          {/* Заметка */}
          {l.note && (
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Заметка</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">{l.note}</p>
            </div>
          )}
        </div>
      )}

      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование занятия" : "Новое занятие"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Услуга" error={form.formState.errors.serviceId?.message}>
              <Select value={form.watch("serviceId")} onValueChange={(v) => form.setValue("serviceId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите услугу" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Тренер" error={form.formState.errors.trainerId?.message}>
              <Select value={form.watch("trainerId")} onValueChange={(v) => form.setValue("trainerId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите тренера" /></SelectTrigger>
                <SelectContent>
                  {trainers.map((t) => <SelectItem key={t.id} value={t.id}>{t.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Зал" error={form.formState.errors.hall?.message}>
              <Input {...form.register("hall")} placeholder="Зал йоги" />
            </Field>
            <Field label="Дата"><Input type="date" {...form.register("date")} /></Field>
            <Field label="Начало"><Input type="time" {...form.register("startTime")} /></Field>
            <Field label="Окончание"><Input type="time" {...form.register("endTime")} /></Field>
            <Field label="Мест всего"><Input type="number" {...form.register("capacity")} /></Field>
            <Field label="Записано"><Input type="number" {...form.register("booked")} /></Field>
            <Field label="Статус">
              <Select value={form.watch("status")} onValueChange={(v) => form.setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(LESSON_STATUS_LABELS) as LessonStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{LESSON_STATUS_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Заметка" className="sm:col-span-2">
              <Textarea rows={2} {...form.register("note")} />
            </Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Занятий сегодня" value={today.length} icon={CalendarDays} tone="info" />
          <StatWidget title="На неделю" value={week.length} icon={CalendarClock} tone="default" />
          <StatWidget title="Свободных мест" value={freeSeats} icon={Armchair} tone="success" />
          <StatWidget title="Отменённых" value={cancelled} icon={Ban} tone="danger" />
          <StatWidget title="Переносов" value={moved} icon={ArrowLeftRight} tone="warning" />
          <StatWidget title="Средняя загрузка" value={`${avgLoad}%`} icon={Clock} tone="info" />
        </div>
      }
      columns={[
        { header: "Дата", render: (l) => <span className="font-mono text-sm">{l.date === TODAY ? "Сегодня" : l.date}</span> },
        { header: "Время", render: (l) => <span className="font-medium">{l.startTime}–{l.endTime}</span> },
        {
          header: "Занятие", render: (l) => (
            <div>
              <p className="font-medium">{serviceName(l.serviceId)}</p>
              <p className="text-xs text-muted-foreground">{l.hall}</p>
            </div>
          )
        },
        { header: "Тренер", render: (l) => <span className="text-sm">{trainerName(l.trainerId)}</span> },
        {
          header: "Запись", render: (l) => (
            <div className="w-24">
              <div className="text-xs mb-1">{l.booked}/{l.capacity}</div>
              <Progress value={(l.booked / l.capacity) * 100} className="h-1.5" />
            </div>
          )
        },
        { header: "Статус", render: (l) => <Badge className={STATUS_BADGE[l.status]}>{LESSON_STATUS_LABELS[l.status]}</Badge> },
      ]}
      renderActions={(l) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(l)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(l) => `Занятие: ${serviceName(l.serviceId)}, ${l.date} ${l.startTime}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Загрузка по часам" icon={<Clock className="h-4 w-4 text-emerald-500" />} description="Среднее заполнение, %">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={hourLoad}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="hour" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={30} domain={[0, 100]} />
                <ChartTooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="load" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Занятия по дням недели" icon={<CalendarDays className="h-4 w-4 text-emerald-500" />} description="Текущая неделя">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={weekData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={25} allowDecimals={false} />
                <ChartTooltip />
                <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Загрузка по залам" icon={<DoorOpen className="h-4 w-4 text-emerald-500" />} description="Средняя заполненность, %">
            <div className="space-y-3">
              {hallLoad.length === 0 ? (
                <p className="text-sm text-muted-foreground">Нет данных</p>
              ) : hallLoad.map((h) => (
                <div key={h.hall}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="truncate">{h.hall}</span>
                    <span className="font-mono text-xs">{h.load}%</span>
                  </div>
                  <Progress value={h.load} className="h-2" />
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Отмены и переносы" icon={<Ban className="h-4 w-4 text-red-500" />} description="Требуют внимания ресепшн">
            {list.filter((l) => l.status === "cancelled" || l.status === "moved").length === 0 ? (
              <p className="text-sm text-muted-foreground">Всё по плану</p>
            ) : (
              <div className="space-y-3">
                {list.filter((l) => l.status === "cancelled" || l.status === "moved").slice(0, 4).map((l) => (
                  <div key={l.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">{serviceName(l.serviceId)}</p>
                      <Badge className={STATUS_BADGE[l.status]}>{LESSON_STATUS_LABELS[l.status]}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{l.date} {l.startTime} · {l.hall}{l.note ? ` · ${l.note}` : ""}</p>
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