import { useEffect, useState } from "react";
import { Pencil, Trash2, ClipboardList, UserCheck, CalendarRange, Wallet, Star, TrendingUp, Phone, Mail, Award, Percent, Activity } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Cell,
} from "recharts";
import { trainerService, scheduleService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { Trainer, ScheduleLesson, ServiceCategory } from "@/types/entities";
import { SERVICE_CATEGORY_LABELS } from "@/types/entities";

const schema = z.object({
  fullName: z.string().min(3, "Минимум 3 символа"),
  phone: z.string().min(6, "Укажите телефон"),
  email: z.string().email("Некорректный e-mail"),
  specialization: z.string().min(2, "Укажите специализацию"),
  experienceYears: z.coerce.number().min(0).max(60),
  hourlyRate: z.coerce.number().min(0),
  sessionPrice: z.coerce.number().min(0),
  isActive: z.boolean(),
  bio: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { fullName: "", phone: "", email: "", specialization: "", experienceYears: 0, hourlyRate: 0, sessionPrice: 0, isActive: true, bio: "" };

export default function TrainersSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Trainer[] | null>(null);
  const [lessons, setLessons] = useState<ScheduleLesson[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Trainer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trainer | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = trainerService.subscribe(setItems);
    const u2 = scheduleService.subscribe(setLessons);
    return () => { u1(); u2(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (t: Trainer) => {
    setEditing(t); setFormOpen(true);
    form.reset({ fullName: t.fullName, phone: t.phone, email: t.email, specialization: t.specialization, experienceYears: t.experienceYears, hourlyRate: t.hourlyRate, sessionPrice: t.sessionPrice, isActive: t.isActive, bio: t.bio });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await trainerService.update(editing.id, v);
      toast({ title: "Тренер обновлён", description: v.fullName });
    } else {
      await trainerService.create({ ...v, categories: [], sessionsPerMonth: 0, loadPercent: 0, rating: 5 });
      toast({ title: "Тренер добавлен", description: v.fullName });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await trainerService.remove(deleteTarget.id);
    toast({ title: "Тренер удалён", description: deleteTarget.fullName });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const active = list.filter((t) => t.isActive).length;
  const avgLoad = list.length ? Math.round(list.reduce((s, t) => s + t.loadPercent, 0) / list.length) : 0;
  const sessionsMonth = list.reduce((s, t) => s + t.sessionsPerMonth, 0);
  const avgPrice = list.length ? Math.round(list.reduce((s, t) => s + t.sessionPrice, 0) / list.length) : 0;
  const avgRating = list.length ? (list.reduce((s, t) => s + t.rating, 0) / list.length).toFixed(1) : "—";
  const shortName = (n: string) => `${n.split(" ")[0]} ${n.split(" ")[1]?.[0] ?? ""}.`;

  const loadChartData = list.map((t) => ({ name: shortName(t.fullName), load: t.loadPercent }));

  return (
    <EntitySectionShell<Trainer>
      title="Тренеры"
      description="Штат тренеров, специализация, загрузка и рейтинги"
      icon={ClipboardList}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по имени или специализации..."
      onAdd={openCreate}
      addLabel="Добавить тренера"
      renderDetails={(t) => (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 border-2 border-emerald-500/30">
              <AvatarFallback className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-lg font-bold">
                {t.fullName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{t.fullName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.specialization}</p>
            </div>
            <Badge className={t.isActive ? "bg-emerald-600" : "bg-slate-500"}>{t.isActive ? "Работает" : "Не активен"}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Контакты">
              <DetailField icon={Phone} label="Телефон" value={t.phone} />
              <DetailField icon={Mail} label="E-mail" value={t.email} />
              <DetailField icon={Award} label="Опыт" value={`${t.experienceYears} лет`} />
            </DetailSection>
            <DetailSection title="Финансы">
              <DetailField icon={Wallet} label="Ставка в час" value={`${t.hourlyRate.toLocaleString("ru-RU")} ₽`} />
              <DetailField icon={Wallet} label="Стоимость тренировки" value={`${t.sessionPrice.toLocaleString("ru-RU")} ₽`} />
            </DetailSection>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Загрузка">
              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-700 dark:text-slate-300">Заполнение слотов</span>
                  <span className="font-medium">{t.loadPercent}%</span>
                </div>
                <Progress value={t.loadPercent} className="h-2" />
              </div>
              <DetailField icon={CalendarRange} label="Занятий за месяц" value={t.sessionsPerMonth} />
            </DetailSection>
            <DetailSection title="Показатели">
              <DetailField icon={Star} label="Рейтинг" value={t.rating.toFixed(1)} />
              <DetailField icon={Percent} label="Направления" value={
                <div className="flex flex-wrap gap-1 mt-0.5">
                  {t.categories.length === 0 && <span className="text-muted-foreground">—</span>}
                  {t.categories.map((c) => <Badge key={c} variant="secondary" className="text-[10px]">{SERVICE_CATEGORY_LABELS[c]}</Badge>)}
                </div>
              } />
              <DetailField icon={Activity} label="Статус" value={t.isActive ? "Работает" : "Не активен"} />
            </DetailSection>
          </div>
          {t.bio && (
            <DetailSection title="О тренере">
              <p className="text-sm text-slate-700 dark:text-slate-300">{t.bio}</p>
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование тренера" : "Новый тренер"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ФИО" error={form.formState.errors.fullName?.message} className="sm:col-span-2">
              <Input {...form.register("fullName")} />
            </Field>
            <Field label="Телефон" error={form.formState.errors.phone?.message}>
              <Input {...form.register("phone")} />
            </Field>
            <Field label="E-mail" error={form.formState.errors.email?.message}>
              <Input {...form.register("email")} />
            </Field>
            <Field label="Специализация" error={form.formState.errors.specialization?.message}>
              <Input {...form.register("specialization")} placeholder="Йога, стретчинг" />
            </Field>
            <Field label="Опыт, лет"><Input type="number" {...form.register("experienceYears")} /></Field>
            <Field label="Ставка в час, ₽"><Input type="number" {...form.register("hourlyRate")} /></Field>
            <Field label="Стоимость тренировки, ₽"><Input type="number" {...form.register("sessionPrice")} /></Field>
            <Field label="О себе" className="sm:col-span-2">
              <Textarea rows={2} {...form.register("bio")} />
            </Field>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Активен</p>
                <p className="text-xs text-muted-foreground">Работает в клубе и ведёт занятия</p>
              </div>
              <Switch checked={form.watch("isActive")} onCheckedChange={(v) => form.setValue("isActive", v)} />
            </div>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Всего тренеров" value={list.length} icon={ClipboardList} tone="info" />
          <StatWidget title="Активные" value={active} icon={UserCheck} tone="success" />
          <StatWidget title="Средняя загрузка" value={`${avgLoad}%`} icon={TrendingUp} tone="warning" />
          <StatWidget title="Занятий за месяц" value={sessionsMonth} icon={CalendarRange} tone="default" />
          <StatWidget title="Средняя стоимость" value={`${avgPrice.toLocaleString("ru-RU")} ₽`} icon={Wallet} tone="info" />
          <StatWidget title="Средний рейтинг" value={avgRating} icon={Star} tone="success" />
        </div>
      }
      columns={[
        {
          header: "Тренер", render: (t) => (
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">{t.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{t.fullName}</p>
                <p className="text-xs text-muted-foreground">{t.specialization}</p>
              </div>
            </div>
          )
        },
        {
          header: "Направления", render: (t) => (
            <div className="flex flex-wrap gap-1">
              {t.categories.map((c) => (
                <Badge key={c} variant="secondary" className="text-[10px]">{SERVICE_CATEGORY_LABELS[c as ServiceCategory] ?? c}</Badge>
              ))}
            </div>
          )
        },
        { header: "Опыт", render: (t) => <span>{t.experienceYears} лет</span> },
        {
          header: "Загрузка", render: (t) => (
            <div className="w-24">
              <div className="text-xs mb-1">{t.loadPercent}%</div>
              <Progress value={t.loadPercent} className="h-1.5" />
            </div>
          )
        },
        { header: "Занятий/мес", render: (t) => <span className="font-medium">{t.sessionsPerMonth}</span> },
        { header: "Цена", render: (t) => <span>{t.sessionPrice.toLocaleString("ru-RU")} ₽</span> },
        {
          header: "Рейтинг", render: (t) => (
            <div className="flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="text-sm">{t.rating.toFixed(1)}</span>
            </div>
          )
        },
        { header: "Статус", render: (t) => <Badge className={t.isActive ? "bg-emerald-600" : "bg-slate-500"}>{t.isActive ? "Работает" : "Не активен"}</Badge> },
      ]}
      renderActions={(t) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(t)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(t) => `Тренер: ${t.fullName}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Топ по рейтингу" icon={<Star className="h-4 w-4 text-amber-500" />} description="Лучшие тренеры клуба">
            <div className="space-y-3">
              {[...list].sort((a, b) => b.rating - a.rating).slice(0, 5).map((t, i) => (
                <div key={t.id} className="flex items-center gap-3">
                  <span className="w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-emerald-100 text-emerald-700 text-[10px] font-semibold">{t.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">{t.fullName}</p>
                  <Badge className="bg-amber-500"><Star className="mr-1 h-3 w-3 fill-white" />{t.rating.toFixed(1)}</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Загрузка тренеров" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} description="Заполнение слотов, %">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={loadChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={30} domain={[0, 100]} />
                <ChartTooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="load" radius={[4, 4, 0, 0]}>
                  {loadChartData.map((_, i) => <Cell key={i} fill={["#10b981", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6"][i % 5]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Занятия по тренерам" icon={<CalendarRange className="h-4 w-4 text-emerald-500" />} description="Проведено и запланировано">
            <div className="space-y-3">
              {list.map((t) => {
                const count = lessons.filter((l) => l.trainerId === t.id).length;
                return (
                  <div key={t.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">{t.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.fullName}</p>
                      <p className="text-xs text-muted-foreground">{t.specialization}</p>
                    </div>
                    <Badge variant="secondary">{count} в расписании</Badge>
                    <Badge className="bg-emerald-600">{t.rating.toFixed(1)}</Badge>
                  </div>
                );
              })}
            </div>
          </WidgetCard>
          <WidgetCard title="Стоимость тренировок" icon={<Wallet className="h-4 w-4 text-sky-500" />} description="Цены и ставки">
            <div className="space-y-3">
              {[...list].sort((a, b) => b.sessionPrice - a.sessionPrice).slice(0, 5).map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.fullName}</p>
                    <p className="text-xs text-muted-foreground">Ставка: {t.hourlyRate.toLocaleString("ru-RU")} ₽/час</p>
                  </div>
                  <Badge className="bg-emerald-600">{t.sessionPrice.toLocaleString("ru-RU")} ₽</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
