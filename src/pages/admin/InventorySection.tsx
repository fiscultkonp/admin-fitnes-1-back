import { useEffect, useState } from "react";
import { Pencil, Trash2, Boxes, Award, AlertTriangle, Wrench, Plus, Tags, Hash, MapPin, CalendarDays, Wallet, Info } from "lucide-react";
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
import { inventoryService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { InventoryItem, InventoryCategory, InventoryStatus } from "@/types/entities";
import { INVENTORY_CATEGORY_LABELS, INVENTORY_STATUS_LABELS } from "@/types/entities";

const schema = z.object({
  name: z.string().min(3, "Минимум 3 символа"),
  category: z.enum(["machines", "mats", "dumbbells", "accessories"]),
  serialNumber: z.string(),
  quantity: z.coerce.number().min(0),
  minStock: z.coerce.number().min(0),
  price: z.coerce.number().min(0),
  status: z.enum(["in_stock", "in_use", "repair", "retired"]),
  location: z.string(),
  notes: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { name: "", category: "machines", serialNumber: "", quantity: 0, minStock: 1, price: 0, status: "in_stock", location: "", notes: "" };

const CATEGORY_BADGE: Record<InventoryCategory, string> = {
  machines: "bg-sky-600", mats: "bg-emerald-600", dumbbells: "bg-amber-500", accessories: "bg-slate-500",
};
const STATUS_BADGE: Record<InventoryStatus, string> = {
  in_stock: "bg-emerald-600", in_use: "bg-sky-600", repair: "bg-red-500", retired: "bg-slate-500",
};

export default function InventorySection() {
  const { toast } = useToast();
  const [items, setItems] = useState<InventoryItem[] | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => inventoryService.subscribe(setItems), []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (i: InventoryItem) => {
    setEditing(i); setFormOpen(true);
    form.reset({ name: i.name, category: i.category, serialNumber: i.serialNumber, quantity: i.quantity, minStock: i.minStock, price: i.price, status: i.status, location: i.location, notes: i.notes });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await inventoryService.update(editing.id, v);
      toast({ title: "Позиция обновлена", description: v.name });
    } else {
      await inventoryService.create({ ...v, purchaseDate: new Date().toISOString().slice(0, 10) });
      toast({ title: "Позиция добавлена", description: v.name });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await inventoryService.remove(deleteTarget.id);
    toast({ title: "Позиция удалена", description: deleteTarget.name });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const totalUnits = list.reduce((s, i) => s + i.quantity, 0);
  const lowStock = list.filter((i) => i.quantity < i.minStock);
  const inRepair = list.filter((i) => i.status === "repair");
  const newThisMonth = list.filter((i) => i.purchaseDate.startsWith("2026-11"));
  const top = [...list].sort((a, b) => b.quantity * b.price - a.quantity * a.price).slice(0, 10);

  const byCategory = Object.entries(
    list.reduce<Record<string, number>>((acc, i) => {
      acc[i.category] = (acc[i.category] ?? 0) + i.quantity;
      return acc;
    }, {})
  ).map(([cat, qty]) => ({ name: INVENTORY_CATEGORY_LABELS[cat as InventoryCategory] ?? cat, qty }));

  return (
    <EntitySectionShell<InventoryItem>
      title="Инвентарь"
      description="Тренажёры, коврики, гантели и аксессуары клуба"
      icon={Boxes}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по названию или серийному номеру..."
      onAdd={openCreate}
      addLabel="Добавить позицию"
      renderDetails={(i) => (
        <div className="space-y-4">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Boxes className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{i.name}</p>
              <p className="text-xs text-muted-foreground font-mono">{i.serialNumber || "Без серийного номера"}</p>
            </div>
            <div className="flex gap-1.5">
              <Badge className={CATEGORY_BADGE[i.category]}>{INVENTORY_CATEGORY_LABELS[i.category]}</Badge>
              <Badge className={STATUS_BADGE[i.status]}>{INVENTORY_STATUS_LABELS[i.status]}</Badge>
            </div>
          </div>
          {i.quantity < i.minStock && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/60 dark:bg-red-500/10 dark:border-red-500/30 p-3 text-sm text-red-600 dark:text-red-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Остаток ниже минимума: {i.quantity} из {i.minStock}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Учёт">
              <DetailField icon={Hash} label="Серийный номер" value={i.serialNumber || "—"} />
              <DetailField icon={MapPin} label="Расположение" value={i.location || "—"} />
              <DetailField icon={CalendarDays} label="Дата покупки" value={i.purchaseDate} />
            </DetailSection>
            <DetailSection title="Запасы и стоимость">
              <DetailField icon={Boxes} label="Остаток" value={`${i.quantity} ед. · мин. ${i.minStock}`} />
              <DetailField icon={Wallet} label="Стоимость единицы" value={`${i.price.toLocaleString("ru-RU")} ₽`} />
              <DetailField icon={Info} label="Общая стоимость" value={`${(i.quantity * i.price).toLocaleString("ru-RU")} ₽`} />
            </DetailSection>
          </div>
          {i.notes && (
            <DetailSection title="Заметки">
              <p className="text-sm text-slate-700 dark:text-slate-300">{i.notes}</p>
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование позиции" : "Новая позиция инвентаря"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Название" error={form.formState.errors.name?.message} className="sm:col-span-2">
              <Input {...form.register("name")} placeholder="Беговая дорожка Tunturi T50" />
            </Field>
            <Field label="Категория">
              <Select onValueChange={(v) => form.setValue("category", v as FormValues["category"])} defaultValue={form.getValues("category")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(INVENTORY_CATEGORY_LABELS) as InventoryCategory[]).map((k) => (
                    <SelectItem key={k} value={k}>{INVENTORY_CATEGORY_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Статус">
              <Select onValueChange={(v) => form.setValue("status", v as FormValues["status"])} defaultValue={form.getValues("status")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(INVENTORY_STATUS_LABELS) as InventoryStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{INVENTORY_STATUS_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Серийный номер"><Input {...form.register("serialNumber")} /></Field>
            <Field label="Расположение"><Input {...form.register("location")} placeholder="Тренажёрный зал" /></Field>
            <Field label="Количество"><Input type="number" {...form.register("quantity")} /></Field>
            <Field label="Минимальный остаток"><Input type="number" {...form.register("minStock")} /></Field>
            <Field label="Стоимость единицы, ₽"><Input type="number" {...form.register("price")} /></Field>
            <Field label="Заметки" className="sm:col-span-2"><Input {...form.register("notes")} /></Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Всего единиц" value={totalUnits} icon={Boxes} tone="info" />
          <StatWidget title="Топ-10 позиций" value={top.length} icon={Award} tone="success" hint="По стоимости" />
          <StatWidget title="Низкий остаток" value={lowStock.length} icon={AlertTriangle} tone="danger" hint="Ниже минимума" />
          <StatWidget title="В ремонте" value={inRepair.length} icon={Wrench} tone="warning" />
          <StatWidget title="Новые за месяц" value={newThisMonth.length} icon={Plus} tone="success" />
          <StatWidget title="Категорий" value={byCategory.length} icon={Tags} tone="default" />
        </div>
      }
      columns={[
        {
          header: "Позиция", render: (i) => (
            <div>
              <p className="font-medium">{i.name}</p>
              <p className="text-xs text-muted-foreground font-mono">{i.serialNumber}</p>
            </div>
          )
        },
        { header: "Категория", render: (i) => <Badge className={CATEGORY_BADGE[i.category]}>{INVENTORY_CATEGORY_LABELS[i.category]}</Badge> },
        {
          header: "Остаток", render: (i) => (
            <span className={i.quantity < i.minStock ? "font-semibold text-red-500" : "font-medium"}>
              {i.quantity} <span className="text-xs text-muted-foreground font-normal">/ мин. {i.minStock}</span>
            </span>
          )
        },
        { header: "Стоимость", render: (i) => <span>{i.price.toLocaleString("ru-RU")} ₽</span> },
        { header: "Расположение", render: (i) => <span className="text-sm text-muted-foreground">{i.location}</span> },
        { header: "Статус", render: (i) => <Badge className={STATUS_BADGE[i.status]}>{INVENTORY_STATUS_LABELS[i.status]}</Badge> },
      ]}
      renderActions={(i) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(i)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(i)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(i) => `Позиция: ${i.name}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Количество по категориям" icon={<Tags className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3">
              {byCategory.map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">{c.name}</span>
                  <Badge variant="secondary">{c.qty} ед.</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Требуют внимания" icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} description="Низкий остаток и ремонт">
            <div className="space-y-3">
              {[...lowStock, ...inRepair.filter((r) => !lowStock.includes(r))].map((i) => (
                <div key={i.id} className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-500/10 dark:border-amber-500/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{i.name}</p>
                    <Badge variant={i.status === "repair" ? "destructive" : "secondary"}>
                      {i.status === "repair" ? "В ремонте" : `${i.quantity}/${i.minStock}`}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{i.location}{i.notes ? ` · ${i.notes}` : ""}</p>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Новые за месяц" icon={<Plus className="h-4 w-4 text-sky-500" />} description="Недавно закупленные позиции">
            {newThisMonth.length === 0 ? (
              <p className="text-sm text-muted-foreground">Новых позиций в этом месяце нет</p>
            ) : (
              <div className="space-y-3">
                {newThisMonth.slice(0, 5).map((i) => (
                  <div key={i.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{i.name}</p>
                      <p className="text-xs text-muted-foreground">{i.purchaseDate} · {i.quantity} ед.</p>
                    </div>
                    <Badge className="bg-emerald-600">{(i.quantity * i.price).toLocaleString("ru-RU")} ₽</Badge>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Топ по стоимости запасов" icon={<Wallet className="h-4 w-4 text-emerald-500" />} description="Количество × цена">
            <div className="space-y-3">
              {top.slice(0, 5).map((i, idx) => (
                <div key={i.id} className="flex items-center gap-3">
                  <span className="w-5 text-sm font-bold text-muted-foreground">{idx + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{i.name}</p>
                    <Badge variant="secondary" className="mt-0.5 text-[10px]">{INVENTORY_CATEGORY_LABELS[i.category]}</Badge>
                  </div>
                  <Badge className="bg-emerald-600">{(i.quantity * i.price).toLocaleString("ru-RU")} ₽</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
