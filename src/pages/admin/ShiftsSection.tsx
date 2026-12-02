import { useEffect, useState } from "react";
import { Pencil, Trash2, Clock, CalendarDays, PlayCircle, CheckCircle2, Timer, Users, CalendarRange, User, Hash, AlignLeft, BarChart3 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import EntitySectionShell from "@/components/admin/EntitySectionShell";
import EntityFormDialog, { Field } from "@/components/admin/EntityFormDialog";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import DetailField, { DetailSection } from "@/components/admin/DetailField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { shiftService } from "@/services/dataService";
import { mockUsers } from "@/data/mockData";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import type { Shift, ShiftStatus } from "@/types/entities";
import { SHIFT_STATUS_LABELS } from "@/types/entities";

const schema = z.object({
  employeeId: z.string().min(1, "Выберите сотрудника"),
  date: z.string().min(8),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  status: z.enum(["open", "closed", "planned"]),
  notes: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { employeeId: "", date: "", startTime: "09:00", endTime: "18:00", status: "planned", notes: "" };

const STATUS_BADGE: Record<ShiftStatus, string> = {
  open: "bg-emerald-600", closed: "bg-slate-500", planned: "bg-sky-600",
};

const TODAY = "2026-11-30";

function shiftHours(s: Shift): number {
  const [sh, sm] = s.startTime.split(":").map(Number);
  const [eh, em] = s.endTime.split(":").map(Number);
  return (eh * 60 + em - (sh * 60 + sm)) / 60;
}

export default function ShiftsSection() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [items, setItems] = useState<Shift[] | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Shift | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Shift | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => shiftService.subscribe(setItems), []);

  const openCreate = () => {
    setEditing(null); setFormOpen(true);
    form.reset({ ...empty, employeeId: user?.id ?? "" });
  };
  const openEdit = (s: Shift) => {
    setEditing(s); setFormOpen(true);
    form.reset({ employeeId: s.employeeId, date: s.date, startTime: s.startTime, endTime: s.endTime, status: s.status, notes: s.notes });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await shiftService.update(editing.id, v);
      toast({ title: "Смена обновлена" });
    } else {
      await shiftService.create(v);
      toast({ title: "Смена добавлена" });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await shiftService.remove(deleteTarget.id);
    toast({ title: "Смена удалена" });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const employeeName = (id: string) => mockUsers.find((u) => u.id === id)?.name ?? "—";
  const today = list.filter((s) => s.date === TODAY);
  const week = list.filter((s) => s.date >= TODAY && s.date <= "2026-12-06");
  const open = list.filter((s) => s.status === "open").length;
  const closed = list.filter((s) => s.status === "closed").length;
  const withHours = list.filter((s) => s.status !== "planned");
  const avgDuration = withHours.length
    ? (withHours.reduce((s, x) => s + shiftHours(x), 0) / withHours.length).toFixed(1)
    : "—";

  const byEmployee = mockUsers.map((u) => ({
    name: u.name.split(" ")[0] + " " + u.name.split(" ")[1]?.[0] + ".",
    shifts: list.filter((s) => s.employeeId === u.id).length,
    hours: list.filter((s) => s.employeeId === u.id && s.status !== "planned").reduce((sum, s) => sum + shiftHours(s), 0),
  })).filter((e) => e.shifts > 0);

  const byDay = ["28.11", "29.11", "30.11", "01.12", "02.12"].map((label, i) => {
    const d = new Date("2026-11-28");
    d.setDate(d.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    return { day: label, count: list.filter((s) => s.date === ds).length };
  });

  return (
    <EntitySectionShell<Shift>
      title="Смены"
      description="График работы сотрудников клуба: ресепшн, склад, управление"
      icon={Clock}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по сотруднику..."
      onAdd={openCreate}
      addLabel="Добавить смену"
      renderDetails={(s) => (
        <div className="space-y-4">
           {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Clock className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{employeeName(s.employeeId)}</p>
              <p className="text-xs text-muted-foreground">{mockUsers.find((u) => u.id === s.employeeId)?.position}</p>
            </div>
            <Badge className={STATUS_BADGE[s.status]}>{SHIFT_STATUS_LABELS[s.status]}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Смена">
              <DetailField icon={User} label="Сотрудник" value={employeeName(s.employeeId)} />
              <DetailField icon={CalendarDays} label="Дата" value={s.date === TODAY ? `${s.date} (сегодня)` : s.date} />
              <DetailField icon={Timer} label="Длительность" value={`${shiftHours(s)} ч`} />
            </DetailSection>
            <DetailSection title="Время и статус">
              <DetailField icon={PlayCircle} label="Начало" value={s.startTime} />
              <DetailField icon={CheckCircle2} label="Окончание" value={s.endTime} />
              <DetailField icon={Hash} label="Статус" value={SHIFT_STATUS_LABELS[s.status]} />
            </DetailSection>
          </div>
          {s.notes && (
            <DetailSection title="Заметки">
              <DetailField icon={AlignLeft} label="Заметки" value={s.notes} />
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование смены" : "Новая смена"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Сотрудник" error={form.formState.errors.employeeId?.message} className="sm:col-span-2">
              <Select value={form.watch("employeeId")} onValueChange={(v) => form.setValue("employeeId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите сотрудника" /></SelectTrigger>
                <SelectContent>
                  {mockUsers.map((u) => <SelectItem key={u.id} value={u.id}>{u.name} — {u.position}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Дата"><Input type="date" {...form.register("date")} /></Field>
            <Field label="Статус">
              <Select value={form.watch("status")} onValueChange={(v) => form.setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(SHIFT_STATUS_LABELS) as ShiftStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{SHIFT_STATUS_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Начало"><Input type="time" {...form.register("startTime")} /></Field>
            <Field label="Окончание"><Input type="time" {...form.register("endTime")} /></Field>
            <Field label="Заметки" className="sm:col-span-2"><Input {...form.register("notes")} /></Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="На сегодня" value={today.length} icon={CalendarDays} tone="info" />
          <StatWidget title="На неделю" value={week.length} icon={CalendarRange} tone="default" />
          <StatWidget title="Открытых" value={open} icon={PlayCircle} tone="success" />
          <StatWidget title="Закрытых" value={closed} icon={CheckCircle2} tone="default" />
          <StatWidget title="Средняя длительность" value={`${avgDuration} ч`} icon={Timer} tone="warning" />
          <StatWidget title="Сотрудников" value={byEmployee.length} icon={Users} tone="info" />
        </div>
      }
      columns={[
        { header: "Дата", render: (s) => <span className="font-mono text-sm">{s.date === TODAY ? "Сегодня" : s.date}</span> },
        {
          header: "Сотрудник", render: (s) => (
            <div>
              <p className="font-medium text-sm">{employeeName(s.employeeId)}</p>
              <p className="text-xs text-muted-foreground">{mockUsers.find((u) => u.id === s.employeeId)?.position}</p>
            </div>
          )
        },
        { header: "Время", render: (s) => <span className="font-medium">{s.startTime}–{s.endTime}</span> },
        { header: "Длительность", render: (s) => <span>{shiftHours(s)} ч</span> },
        { header: "Статус", render: (s) => <Badge className={STATUS_BADGE[s.status]}>{SHIFT_STATUS_LABELS[s.status]}</Badge> },
        { header: "Заметки", render: (s) => <span className="text-xs text-muted-foreground truncate max-w-[180px] inline-block">{s.notes || "—"}</span> },
      ]}
      renderActions={(s) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(s)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(s) => `Смена: ${employeeName(s.employeeId)}, ${s.date}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Смены по сотрудникам" icon={<Users className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3">
              {byEmployee.map((e) => (
                <div key={e.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">{e.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{e.shifts} смен</Badge>
                    <Badge className="bg-emerald-600">{e.hours} ч</Badge>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Смены по дням" icon={<CalendarDays className="h-4 w-4 text-emerald-500" />} description="Ближайшие 5 дней">
            <div className="space-y-3">
              {byDay.map((d) => (
                <div key={d.day} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">{d.day}</span>
                  <Badge variant="secondary">{d.count} смен</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Смены на сегодня" icon={<CalendarDays className="h-4 w-4 text-sky-500" />} description="График на текущий день">
            {today.length === 0 ? (
              <p className="text-sm text-muted-foreground">На сегодня смен нет</p>
            ) : (
              <div className="space-y-3">
                {today.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{employeeName(s.employeeId)}</p>
                      <p className="text-xs text-muted-foreground">{s.startTime}–{s.endTime} · {shiftHours(s)} ч</p>
                    </div>
                    <Badge className={STATUS_BADGE[s.status]}>{SHIFT_STATUS_LABELS[s.status]}</Badge>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Сводка по статусам" icon={<BarChart3 className="h-4 w-4 text-amber-500" />} description="Все смены клуба">
            <div className="space-y-3">
              {(Object.keys(SHIFT_STATUS_LABELS) as ShiftStatus[]).map((st) => (
                <div key={st} className="flex items-center justify-between rounded-lg border p-3">
                  <Badge className={STATUS_BADGE[st]}>{SHIFT_STATUS_LABELS[st]}</Badge>
                  <Badge variant="secondary">{list.filter((s) => s.status === st).length}</Badge>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-lg border p-3">
                <span className="text-sm font-medium">Всего часов</span>
                <Badge className="bg-emerald-600">
                  {Math.round(withHours.reduce((sum, s) => sum + shiftHours(s), 0))} ч
                </Badge>
              </div>
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
