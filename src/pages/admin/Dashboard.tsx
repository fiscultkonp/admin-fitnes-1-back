import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users, CreditCard, CalendarDays, Wallet, ClipboardList, Star, TrendingUp,
  Activity, Boxes, CalendarCheck, ArrowRight, LayoutDashboard, Percent, UserCheck,
} from "lucide-react";import {
  ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
  PieChart, Pie, Cell, AreaChart, Area, Legend, BarChart, Bar,
} from "recharts";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  clientService, subscriptionService, scheduleService, trainerService,
  paymentService, serviceService, inventoryService,
} from "@/services/dataService";
import { getAudit } from "@/services/authService";
import type {
  Client, Subscription, ScheduleLesson, Trainer, Payment, Service, InventoryItem, AuditEntry,
} from "@/types/entities";
import {
  LESSON_STATUS_LABELS, PAYMENT_TYPE_LABELS,
  SERVICE_CATEGORY_LABELS, INVENTORY_CATEGORY_LABELS,
} from "@/types/entities";

const PIE_COLORS = ["#10b981", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6", "#64748b"];

export default function Dashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [lessons, setLessons] = useState<ScheduleLesson[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  useEffect(() => {
    const unsubs = [
      clientService.subscribe(setClients),
      subscriptionService.subscribe(setSubs),
      scheduleService.subscribe(setLessons),
      trainerService.subscribe(setTrainers),
      paymentService.subscribe(setPayments),
      serviceService.subscribe(setServices),
      inventoryService.subscribe(setInventory),
    ];
    setAudit(getAudit().slice(0, 6));
    return () => unsubs.forEach((u) => u());
  }, []);

  const revenue = payments
    .filter((p) => p.status === "paid" && p.type !== "refund")
    .reduce((s, p) => s + p.amount, 0);
  const activeSubs = subs.filter((s) => s.status === "active" || s.status === "expiring").length;
  const todayLessons = lessons.filter((l) => l.date === "2026-11-30");
  const avgLoad = lessons.length
    ? Math.round(lessons.reduce((s, l) => s + (l.capacity ? (l.booked / l.capacity) * 100 : 0), 0) / lessons.length)
    : 0;

  const statusData = [
    { name: "Активны", value: subs.filter((s) => s.status === "active").length },
    { name: "Истекают", value: subs.filter((s) => s.status === "expiring").length },
    { name: "Истекли", value: subs.filter((s) => s.status === "expired").length },
    { name: "Заморожены", value: subs.filter((s) => s.status === "frozen").length },
  ].filter((d) => d.value > 0);

  const revenueData = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => ({
    month: `${m} мес`,
    revenue: 320000 + m * 28000,
    visits: 480 + m * 35,
  }));

  const paymentTypeData = Object.entries(
    payments
      .filter((p) => p.status === "paid")
      .reduce<Record<string, number>>((acc, p) => {
        acc[p.type] = (acc[p.type] ?? 0) + p.amount;
        return acc;
      }, {})
  ).map(([type, amount]) => ({
    name: PAYMENT_TYPE_LABELS[type as keyof typeof PAYMENT_TYPE_LABELS] || type,
    value: amount,
  }));

  const categoryLoadData = Object.entries(
    services.reduce<Record<string, { revenue: number }>>((acc, s) => {
      if (!acc[s.category]) acc[s.category] = { revenue: 0 };
      acc[s.category].revenue += s.revenue;
      return acc;
    }, {})
  ).map(([cat, v]) => ({
    name: SERVICE_CATEGORY_LABELS[cat as keyof typeof SERVICE_CATEGORY_LABELS] || cat,
    revenue: v.revenue,
  }));

  const trainerLoadData = trainers.map((t) => ({
    name: t.fullName.split(" ")[0] + " " + t.fullName.split(" ")[1]?.[0] + ".",
    load: t.loadPercent,
  }));

  const upcoming = lessons
    .filter((l) => l.status === "planned" || l.status === "moved")
    .slice(0, 4);

  const topClients = [...clients].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-500/30">
          <LayoutDashboard className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Дашборд</h1>
          <p className="text-sm text-muted-foreground dark:text-slate-400">Обзор показателей клуба на 30.11.2026</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatWidget title="Выручка (год)" value={`${revenue.toLocaleString("ru-RU")} ₽`} icon={TrendingUp} tone="success" hint="Оплаченные платежи" />
        <StatWidget title="Активные абонементы" value={activeSubs} icon={CreditCard} tone="info" hint={`Клиентов: ${clients.length}`} />
        <StatWidget title="Занятий сегодня" value={todayLessons.length} icon={CalendarDays} tone="warning" hint={`Средняя загрузка: ${avgLoad}%`} />
        <StatWidget title="Средняя загрузка" value={`${avgLoad}%`} icon={Percent} tone="default" hint="По расписанию недели" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <WidgetCard title="Выручка и посещения по месяцам" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
              <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} width={60} />
              <ChartTooltip formatter={(v: number, name: string) => [name === "revenue" ? `${v.toLocaleString("ru-RU")} ₽` : v, name === "revenue" ? "Выручка" : "Визиты"]} />
              <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="url(#rev)" strokeWidth={2} />
              <Area type="monotone" dataKey="visits" stroke="#0ea5e9" fill="transparent" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </WidgetCard>

        <WidgetCard title="Состояние абонементов" icon={<Activity className="h-4 w-4 text-emerald-500" />}>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                {statusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <ChartTooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </WidgetCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <WidgetCard title="Структура выручки" icon={<Wallet className="h-4 w-4 text-emerald-500" />} description="По типам платежей (оплаченные)">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={paymentTypeData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                {paymentTypeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </WidgetCard>

        <WidgetCard title="Выручка по направлениям" icon={<Activity className="h-4 w-4 text-emerald-500" />} description="Йога, единоборства, танцы, тренажёрный зал">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={categoryLoadData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
              <XAxis type="number" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={130} fontSize={11} tickLine={false} axisLine={false} />
              <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
              <Bar dataKey="revenue" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </WidgetCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <WidgetCard title="Загрузка тренеров" icon={<ClipboardList className="h-4 w-4 text-emerald-500" />} description="Заполнение слотов, %">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={trainerLoadData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
              <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} width={35} domain={[0, 100]} />
              <ChartTooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="load" radius={[4, 4, 0, 0]}>
                {trainerLoadData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </WidgetCard>

        <WidgetCard title="Ближайшие занятия" icon={<CalendarCheck className="h-4 w-4 text-emerald-500" />} description="Запланированные и перенесённые">
          <div className="space-y-3">
            {upcoming.map((l) => {
              const svc = services.find((s) => s.id === l.serviceId);
              return (
                <div key={l.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3 transition-colors hover:bg-accent/50 dark:hover:bg-slate-800/50">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                      {l.startTime}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium dark:text-slate-200">{svc?.name ?? "Занятие"}</p>
                    <p className="truncate text-xs text-muted-foreground dark:text-slate-400">{l.hall} · {l.date} {l.startTime}–{l.endTime}</p>
                  </div>
                  <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">
                    {l.booked}/{l.capacity}
                  </Badge>
                  <Badge variant={l.status === "moved" ? "destructive" : "default"} className={l.status === "planned" ? "bg-emerald-600" : ""}>
                    {LESSON_STATUS_LABELS[l.status]}
                  </Badge>
                </div>
              );
            })}
            <Button variant="ghost" size="sm" asChild className="w-full text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300">
              <Link to="/admin/schedule">Всё расписание <ArrowRight className="h-4 w-4 ml-1" /></Link>
            </Button>
          </div>
        </WidgetCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <WidgetCard title="Топ клиентов по выручке" icon={<Users className="h-4 w-4 text-emerald-500" />}>
          <div className="space-y-4">
            {topClients.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400 text-xs font-semibold">{c.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium dark:text-slate-200">{c.fullName}</p>
                  <Progress value={Math.min(100, (c.totalSpent / 200000) * 100)} className="h-1.5 mt-1" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground dark:text-slate-400">{Math.round(c.totalSpent / 1000)} тыс ₽</span>
              </div>
            ))}
          </div>
        </WidgetCard>

        <WidgetCard title="Требует внимания" icon={<Star className="h-4 w-4 text-amber-500" />}>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-slate-400">Абонементы истекают</span>
              <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">{subs.filter((s) => s.status === "expiring").length}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-slate-400">Клиенты с задолженностью</span>
              <Badge variant="destructive">{clients.filter((c) => c.debt > 0).length}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-slate-400">Инвентарь в ремонте</span>
              <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">{inventory.filter((i) => i.status === "repair").length}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-slate-400">Инвентаря ниже минимума</span>
              <Badge variant="destructive">{inventory.filter((i) => i.quantity < i.minStock).length}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-slate-400">Отмены за неделю</span>
              <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">{lessons.filter((l) => l.status === "cancelled").length}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-slate-400">Неоплаченные платежи</span>
              <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">{payments.filter((p) => p.status === "pending").length}</Badge>
            </div>
          </div>
        </WidgetCard>

        <WidgetCard title="Последние операции" icon={<UserCheck className="h-4 w-4 text-emerald-500" />} description="Журнал действий сотрудников">
          <ScrollArea className="h-[290px] pr-3">
            <div className="space-y-4">
              {audit.map((a) => (
                <div key={a.id} className="flex gap-3">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                  <div className="min-w-0">
                    <p className="text-sm leading-snug dark:text-slate-200">{a.details}</p>
                    <p className="text-xs text-muted-foreground dark:text-slate-400">{a.userName} · {a.at}</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </WidgetCard>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatWidget title="Инвентаря в залах" value={inventory.reduce((s, i) => s + i.quantity, 0)} icon={Boxes} tone="info" hint={Object.keys(INVENTORY_CATEGORY_LABELS).length + " категории"} />
        <StatWidget title="Тренеров в штате" value={trainers.filter((t) => t.isActive).length + " из " + trainers.length} icon={ClipboardList} tone="warning" />
        <StatWidget title="Средний чек" value={`${Math.round(revenue / (payments.filter((p) => p.status === "paid").length || 1)).toLocaleString("ru-RU")} ₽`} icon={Wallet} tone="success" />
        <StatWidget title="Услуг в каталоге" value={services.filter((s) => s.status !== "archived").length} icon={Star} tone="default" />
      </div>
    </div>
  );
}
