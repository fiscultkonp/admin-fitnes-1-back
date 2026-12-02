import { useEffect, useState } from "react";
import { Pencil, Trash2, Dumbbell, TrendingUp, Plus, Award, Tags, Wallet, Clock, CalendarDays, Info, AlignLeft, Sparkles } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
} from "recharts";
import { serviceService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { Service, ServiceCategory, ServiceStatus } from "@/types/entities";
import { SERVICE_CATEGORY_LABELS, SERVICE_STATUS_LABELS } from "@/types/entities";

const schema = z.object({
  name: z.string().min(3, "Минимум 3 символа"),
  category: z.enum(["yoga", "martial", "dance", "gym"]),
  description: z.string(),
  price: z.coerce.number().min(0),
  durationMin: z.coerce.number().min(10),
  status: z.enum(["active", "new", "archived"]),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { name: "", category: "yoga", description: "", price: 0, durationMin: 60, status: "active" };

const CATEGORY_COLORS: Record<ServiceCategory, string> = {
  yoga: "bg-emerald-600", gym: "bg-sky-600", martial: "bg-red-500", dance: "bg-amber-500",
};
const STATUS_BADGE: Record<ServiceStatus, string> = {
  active: "bg-emerald-600", new: "bg-sky-600", archived: "bg-slate-500",
};

export default function ServicesSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Service[] | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Service | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => serviceService.subscribe(setItems), []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (s: Service) => {
    setEditing(s); setFormOpen(true);
    form.reset({ name: s.name, category: s.category, description: s.description, price: s.price, durationMin: s.durationMin, status: s.status });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await serviceService.update(editing.id, v);
      toast({ title: "Услуга обновлена", description: v.name });
    } else {
      await serviceService.create({ ...v, revenue: 0, createdAt: new Date().toISOString().slice(0, 10) });
      toast({ title: "Услуга добавлена", description: v.name });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await serviceService.remove(deleteTarget.id);
    toast({ title: "Услуга удалена", description: deleteTarget.name });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const avgPrice = list.length ? Math.round(list.reduce((s, x) => s + x.price, 0) / list.length) : 0;
  const newCount = list.filter((s) => s.status === "new").length;
  const topRevenue = [...list].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  const totalRevenue = list.reduce((s, x) => s + x.revenue, 0);
  const newest = list.filter((s) => s.status === "new");
  const avgByCategory = (Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]).map((cat) => {
    const inCat = list.filter((s) => s.category === cat);
    return { cat, count: inCat.length, avg: inCat.length ? Math.round(inCat.reduce((s, x) => s + x.price, 0) / inCat.length) : 0 };
  });
  const maxAvg = Math.max(...avgByCategory.map((c) => c.avg), 1);

  const categoryData = Object.entries(
    list.reduce<Record<string, number>>((acc, s) => {
      acc[s.category] = (acc[s.category] ?? 0) + s.revenue;
      return acc;
    }, {})
  ).map(([cat, revenue]) => ({
    name: SERVICE_CATEGORY_LABELS[cat as ServiceCategory] ?? cat,
    revenue,
  }));

  return (
    <EntitySectionShell<Service>
      title="Услуги и направления"
      description="Каталог услуг клуба: йога, единоборства, танцы, тренажёрный зал"
      icon={Dumbbell}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по названию услуги..."
      onAdd={openCreate}
      addLabel="Добавить услугу"
      renderDetails={(s) => (
        <div className="space-y-4">
          {/* <div className="flex items-start justify-between gap-3">           
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">{s.name}</p>
              <Badge className={`${CATEGORY_COLORS[s.category]} mt-1`}>{SERVICE_CATEGORY_LABELS[s.category]}</Badge>
            </div>
            <Badge className={STATUS_BADGE[s.status]}>{SERVICE_STATUS_LABELS[s.status]}</Badge>
          </div> */}

          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Dumbbell className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{s.name}</p>
              <Badge className={`${CATEGORY_COLORS[s.category]} mt-1`}>{SERVICE_CATEGORY_LABELS[s.category]}</Badge>
            </div>
            <Badge className={STATUS_BADGE[s.status]}>{SERVICE_STATUS_LABELS[s.status]}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Параметры">
              <DetailField icon={Wallet} label="Цена за посещение" value={`${s.price.toLocaleString("ru-RU")} ₽`} />
              <DetailField icon={Clock} label="Длительность" value={`${s.durationMin} мин`} />
              <DetailField icon={Tags} label="Категория" value={SERVICE_CATEGORY_LABELS[s.category]} />
            </DetailSection>
            <DetailSection title="Статистика">
              <DetailField icon={TrendingUp} label="Выручка" value={`${s.revenue.toLocaleString("ru-RU")} ₽`} />
              <DetailField icon={CalendarDays} label="Создана" value={s.createdAt} />
              <DetailField icon={Info} label="Статус" value={SERVICE_STATUS_LABELS[s.status]} />
            </DetailSection>
          </div>
          {s.description && (
            <DetailSection title="Описание">
              <DetailField icon={AlignLeft} label="Описание" value={s.description} />
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование услуги" : "Новая услуга"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Название" error={form.formState.errors.name?.message} className="sm:col-span-2">
              <Input {...form.register("name")} placeholder="Хатха-йога" />
            </Field>
            <Field label="Категория">
              <Select onValueChange={(v) => form.setValue("category", v as FormValues["category"])} defaultValue={form.getValues("category")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]).map((k) => (
                    <SelectItem key={k} value={k}>{SERVICE_CATEGORY_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Статус">
              <Select onValueChange={(v) => form.setValue("status", v as FormValues["status"])} defaultValue={form.getValues("status")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(SERVICE_STATUS_LABELS) as ServiceStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{SERVICE_STATUS_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Цена за посещение, ₽"><Input type="number" {...form.register("price")} /></Field>
            <Field label="Длительность, мин"><Input type="number" {...form.register("durationMin")} /></Field>
            <Field label="Описание" className="sm:col-span-2">
              <Textarea rows={2} {...form.register("description")} />
            </Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Всего услуг" value={list.length} icon={Dumbbell} tone="info" />
          <StatWidget title="Топ-10 по выручке" value={topRevenue.length} icon={Award} tone="success" />
          <StatWidget title="Средняя цена" value={`${avgPrice.toLocaleString("ru-RU")} ₽`} icon={Wallet} tone="warning" />
          <StatWidget title="Выручка всего" value={`${(totalRevenue / 1000).toFixed(0)} тыс ₽`} icon={TrendingUp} tone="success" />
          <StatWidget title="Новые" value={newCount} icon={Plus} tone="info" />
          <StatWidget title="Категорий" value={4} icon={Tags} tone="default" hint="Йога, единоборства, танцы, зал" />
        </div>
      }
      columns={[
        {
          header: "Услуга", render: (s) => (
            <div>
              <p className="font-medium">{s.name}</p>
              <p className="text-xs text-muted-foreground truncate max-w-[260px]">{s.description}</p>
            </div>
          )
        },
        { header: "Категория", render: (s) => <Badge className={CATEGORY_COLORS[s.category]}>{SERVICE_CATEGORY_LABELS[s.category]}</Badge> },
        { header: "Цена", render: (s) => <span className="font-medium">{s.price.toLocaleString("ru-RU")} ₽</span> },
        { header: "Длительность", render: (s) => <span className="text-sm">{s.durationMin} мин</span> },
        { header: "Выручка", render: (s) => <span className="font-medium">{s.revenue.toLocaleString("ru-RU")} ₽</span> },
        { header: "Статус", render: (s) => <Badge className={STATUS_BADGE[s.status]}>{SERVICE_STATUS_LABELS[s.status]}</Badge> },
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
      deleteLabel={(s) => `Услуга: ${s.name}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Выручка по категориям" icon={<Tags className="h-4 w-4 text-emerald-500" />}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={categoryData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis type="number" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={130} fontSize={11} tickLine={false} axisLine={false} />
                <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
                <Bar dataKey="revenue" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Топ-10 услуг по выручке" icon={<Award className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3">
              {topRevenue.map((s, i) => (
                <div key={s.id} className="flex items-center gap-3">
                  <span className="w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <Badge variant="secondary" className="mt-0.5">{SERVICE_CATEGORY_LABELS[s.category]}</Badge>
                  </div>
                  <Badge className="bg-emerald-600">{s.revenue.toLocaleString("ru-RU")} ₽</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Новые услуги" icon={<Sparkles className="h-4 w-4 text-sky-500" />} description="Недавно добавленные направления">
            {newest.length === 0 ? (
              <p className="text-sm text-muted-foreground">Новых услуг нет</p>
            ) : (
              <div className="space-y-3">
                {newest.slice(0, 5).map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{SERVICE_CATEGORY_LABELS[s.category]} · с {s.createdAt}</p>
                    </div>
                    <Badge className={STATUS_BADGE[s.status]}>{SERVICE_STATUS_LABELS[s.status]}</Badge>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Средняя цена по категориям" icon={<Wallet className="h-4 w-4 text-amber-500" />} description="Средняя стоимость посещения">
            <div className="space-y-3">
              {avgByCategory.map((c) => (
                <div key={c.cat}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{SERVICE_CATEGORY_LABELS[c.cat]} <span className="text-xs text-muted-foreground">· {c.count} усл.</span></span>
                    <span className="font-medium">{c.avg.toLocaleString("ru-RU")} ₽</span>
                  </div>
                  <Progress value={(c.avg / maxAvg) * 100} className="h-1.5" />
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
