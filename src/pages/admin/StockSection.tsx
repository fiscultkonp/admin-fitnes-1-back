import { useEffect, useState } from "react";
import { Pencil, Trash2, Warehouse, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Lock, TrendingUp, Boxes, CalendarDays, User, MessageSquare } from "lucide-react";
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
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
} from "recharts";
import { stockService, inventoryService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { StockOperation, StockOpType, InventoryItem } from "@/types/entities";
import { STOCK_OP_TYPE_LABELS } from "@/types/entities";

const schema = z.object({
  itemId: z.string().min(1, "Выберите позицию"),
  type: z.enum(["in", "out", "reserve"]),
  quantity: z.coerce.number().min(1, "Минимум 1"),
  date: z.string().min(8),
  employee: z.string().min(2, "Укажите сотрудника"),
  comment: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { itemId: "", type: "in", quantity: 1, date: "", employee: "", comment: "" };

const OP_BADGE: Record<StockOpType, string> = {
  in: "bg-emerald-600", out: "bg-red-500", reserve: "bg-amber-500",
};

export default function StockSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<StockOperation[] | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<StockOperation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockOperation | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = stockService.subscribe(setItems);
    const u2 = inventoryService.subscribe(setInventory);
    return () => { u1(); u2(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (o: StockOperation) => {
    setEditing(o); setFormOpen(true);
    form.reset({ itemId: o.itemId, type: o.type, quantity: o.quantity, date: o.date, employee: o.employee, comment: o.comment });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await stockService.update(editing.id, v);
      toast({ title: "Операция обновлена" });
    } else {
      await stockService.create(v);
      toast({ title: "Операция записана" });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await stockService.remove(deleteTarget.id);
    toast({ title: "Операция удалена" });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const itemName = (id: string) => inventory.find((i) => i.id === id)?.name ?? "—";
  const totalValue = inventory.reduce((s, i) => s + i.quantity * i.price, 0);
  const inflow = list.filter((o) => o.type === "in").reduce((s, o) => s + o.quantity, 0);
  const outflow = list.filter((o) => o.type === "out").reduce((s, o) => s + o.quantity, 0);
  const reserves = list.filter((o) => o.type === "reserve").reduce((s, o) => s + o.quantity, 0);
  const belowMin = inventory.filter((i) => i.quantity < i.minStock);

  const movement = ["05.11", "10.11", "15.11", "20.11", "25.11", "30.11"].map((d, i) => ({
    date: d,
    in: list.filter((o) => o.type === "in").slice(0, i + 1).reduce((s, o) => s + o.quantity, 0) + 2 + i,
    out: list.filter((o) => o.type === "out").slice(0, i + 1).reduce((s, o) => s + o.quantity, 0) + i,
  }));

  return (
    <EntitySectionShell<StockOperation>
      title="Склад"
      description="Приход, расход и резервы инвентаря, движение за 30 дней"
      icon={Warehouse}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по позиции или сотруднику..."
      onAdd={openCreate}
      addLabel="Новая операция"
      renderDetails={(o) => (
        <div className="space-y-4">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Warehouse className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{itemName(o.itemId)}</p>
              <p className="text-xs text-muted-foreground">Операция от {o.date}</p>
            </div>
            <Badge className={OP_BADGE[o.type]}>{STOCK_OP_TYPE_LABELS[o.type]}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Операция">
              <DetailField icon={Boxes} label="Позиция" value={itemName(o.itemId)} />
              <DetailField icon={ArrowDownToLine} label="Тип" value={STOCK_OP_TYPE_LABELS[o.type]} />
              <DetailField icon={TrendingUp} label="Количество" value={`${o.quantity} ед.`} />
            </DetailSection>
            <DetailSection title="Оформление">
              <DetailField icon={User} label="Сотрудник" value={o.employee} />
              <DetailField icon={CalendarDays} label="Дата" value={o.date} />
            </DetailSection>
          </div>
          {o.comment && (
            <DetailSection title="Комментарий">
              <DetailField icon={MessageSquare} label="Комментарий" value={o.comment} />
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование операции" : "Новая складская операция"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Позиция" error={form.formState.errors.itemId?.message} className="sm:col-span-2">
              <Select value={form.watch("itemId")} onValueChange={(v) => form.setValue("itemId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите позицию" /></SelectTrigger>
                <SelectContent>
                  {inventory.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Тип операции">
              <Select value={form.watch("type")} onValueChange={(v) => form.setValue("type", v as FormValues["type"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(STOCK_OP_TYPE_LABELS) as StockOpType[]).map((k) => (
                    <SelectItem key={k} value={k}>{STOCK_OP_TYPE_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Количество" error={form.formState.errors.quantity?.message}>
              <Input type="number" {...form.register("quantity")} />
            </Field>
            <Field label="Дата"><Input type="date" {...form.register("date")} /></Field>
            <Field label="Сотрудник" error={form.formState.errors.employee?.message}>
              <Input {...form.register("employee")} placeholder="Гаврилов П.И." />
            </Field>
            <Field label="Комментарий" className="sm:col-span-2"><Input {...form.register("comment")} /></Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Стоимость склада" value={`${(totalValue / 1000).toFixed(0)} тыс ₽`} icon={Warehouse} tone="success" />
          <StatWidget title="Приход" value={inflow} icon={ArrowDownToLine} tone="info" hint="Единиц за 30 дней" />
          <StatWidget title="Расход" value={outflow} icon={ArrowUpFromLine} tone="warning" hint="Единиц за 30 дней" />
          <StatWidget title="Ниже минимума" value={belowMin.length} icon={AlertTriangle} tone="danger" hint="Позиций" />
          <StatWidget title="Резервы" value={reserves} icon={Lock} tone="default" hint="Единиц зарезервировано" />
          <StatWidget title="Операций" value={list.length} icon={TrendingUp} tone="info" />
        </div>
      }
      columns={[
        { header: "Дата", render: (o) => <span className="font-mono text-sm">{o.date}</span> },
        { header: "Позиция", render: (o) => <span className="font-medium">{itemName(o.itemId)}</span> },
        { header: "Тип", render: (o) => <Badge className={OP_BADGE[o.type]}>{STOCK_OP_TYPE_LABELS[o.type]}</Badge> },
        { header: "Кол-во", render: (o) => <span className="font-medium">{o.quantity}</span> },
        { header: "Сотрудник", render: (o) => <span className="text-sm">{o.employee}</span> },
        { header: "Комментарий", render: (o) => <span className="text-xs text-muted-foreground truncate max-w-[200px] inline-block">{o.comment || "—"}</span> },
      ]}
      renderActions={(o) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(o)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(o)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(o) => `Операция: ${STOCK_OP_TYPE_LABELS[o.type]}, ${itemName(o.itemId)}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Движение за 30 дней" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} description="Приход и расход, единиц">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={movement}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                <ChartTooltip />
                <Bar dataKey="in" name="Приход" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="out" name="Расход" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Позиции ниже минимума" icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} description="Требуется закупка">
            {belowMin.length === 0 ? (
              <p className="text-sm text-muted-foreground">Все позиции в норме</p>
            ) : (
              <div className="space-y-3">
                {belowMin.map((i) => (
                  <div key={i.id} className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-500/10 dark:border-amber-500/30 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{i.name}</p>
                      <Badge variant="destructive">{i.quantity} / мин. {i.minStock}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{i.location}</p>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Последние операции" icon={<CalendarDays className="h-4 w-4 text-sky-500" />} description="Приход, расход, резервы">
            <div className="space-y-3">
              {list.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{itemName(o.itemId)}</p>
                    <p className="text-xs text-muted-foreground">{o.date} · {o.employee}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={OP_BADGE[o.type]}>{STOCK_OP_TYPE_LABELS[o.type]}</Badge>
                    <Badge variant="secondary">{o.quantity} ед.</Badge>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Обороты по позициям" icon={<Warehouse className="h-4 w-4 text-emerald-500" />} description="Приход и расход по товарам">
            <div className="space-y-3">
              {[...new Set(list.map((o) => o.itemId))].slice(0, 5).map((id) => {
                const inQty = list.filter((o) => o.itemId === id && o.type === "in").reduce((s, o) => s + o.quantity, 0);
                const outQty = list.filter((o) => o.itemId === id && o.type === "out").reduce((s, o) => s + o.quantity, 0);
                return (
                  <div key={id} className="flex items-center justify-between rounded-lg border p-3">
                    <p className="truncate text-sm font-medium">{itemName(id)}</p>
                    <div className="flex gap-1.5">
                      <Badge className="bg-emerald-600">+{inQty}</Badge>
                      <Badge className="bg-red-500">-{outQty}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
