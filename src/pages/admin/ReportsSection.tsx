import { useEffect, useState } from "react";
import { BarChart3, TrendingUp, Wallet, Award, Tags, Receipt, Activity, Percent } from "lucide-react";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
  BarChart, Bar, Cell, PieChart, Pie, Legend,
} from "recharts";
import {
  paymentService, serviceService, subscriptionService, clientService, visitService,
} from "@/services/dataService";
import type { Payment, Service, Subscription, Client, Visit } from "@/types/entities";
import { PAYMENT_METHOD_LABELS, SERVICE_CATEGORY_LABELS } from "@/types/entities";
import type { PaymentMethod, ServiceCategory } from "@/types/entities";

const PIE_COLORS = ["#10b981", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6", "#64748b"];

export default function ReportsSection() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);

  useEffect(() => {
    const u1 = paymentService.subscribe(setPayments);
    const u2 = serviceService.subscribe(setServices);
    const u3 = subscriptionService.subscribe(setSubs);
    const u4 = clientService.subscribe(setClients);
    const u5 = visitService.subscribe(setVisits);
    return () => { u1(); u2(); u3(); u4(); u5(); };
  }, []);

  const revenue = payments.filter((p) => p.status === "paid" && p.type !== "refund").reduce((s, p) => s + p.amount, 0);
  const refunds = payments.filter((p) => p.type === "refund").reduce((s, p) => s + p.amount, 0);
  // Затраты клуба условно принимаем 55% от выручки (аренда, ФОТ, инвентарь)
  const profit = Math.round(revenue * 0.45);
  const paidCount = payments.filter((p) => p.status === "paid").length;
  const avgCheck = paidCount ? Math.round(revenue / paidCount) : 0;

  const topServices = [...services].sort((a, b) => b.revenue - a.revenue).slice(0, 10);

  const byCategory = Object.entries(
    services.reduce<Record<string, number>>((acc, s) => {
      acc[s.category] = (acc[s.category] ?? 0) + s.revenue;
      return acc;
    }, {})
  ).map(([cat, revenue]) => ({ name: SERVICE_CATEGORY_LABELS[cat as ServiceCategory] ?? cat, revenue }));

  const revenueData = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => ({
    month: `${m} мес`,
    revenue: 30000 + m * 24000,
    profit: 13000 + m * 11000,
  }));

  const byMethod = Object.entries(
    payments.filter((p) => p.status === "paid").reduce<Record<string, number>>((acc, p) => {
      acc[p.method] = (acc[p.method] ?? 0) + p.amount;
      return acc;
    }, {})
  ).map(([method, value]) => ({ name: PAYMENT_METHOD_LABELS[method as PaymentMethod], value }));

  const retention = clients.length
    ? Math.round((clients.filter((c) => c.visitsCount >= 50).length / clients.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-500/30">
          <BarChart3 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Отчёты</h1>
          <p className="text-sm text-muted-foreground dark:text-slate-400">Отчёты по загрузке, выручке и активности клуба</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        <StatWidget title="Выручка" value={`${revenue.toLocaleString("ru-RU")} ₽`} icon={Wallet} tone="success" hint="Оплаченные платежи" />
        <StatWidget title="Прибыль" value={`${profit.toLocaleString("ru-RU")} ₽`} icon={TrendingUp} tone="info" hint="≈45% от выручки" />
        <StatWidget title="Топ-10 направлений" value={topServices.length} icon={Award} tone="warning" />
        <StatWidget title="По категориям" value={byCategory.length} icon={Tags} tone="default" />
        <StatWidget title="Средний чек" value={`${avgCheck.toLocaleString("ru-RU")} ₽`} icon={Receipt} tone="success" />
        <StatWidget title="Возвраты" value={`${refunds.toLocaleString("ru-RU")} ₽`} icon={Activity} tone="danger" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <WidgetCard title="Выручка и прибыль по месяцам" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} className="lg:col-span-2" description="Динамика за год">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="repRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="repProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
              <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} width={60} />
              <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" name="Выручка" stroke="#10b981" fill="url(#repRev)" strokeWidth={2} />
              <Area type="monotone" dataKey="profit" name="Прибыль" stroke="#0ea5e9" fill="url(#repProfit)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </WidgetCard>

        <WidgetCard title="Оплаты по способам" icon={<Wallet className="h-4 w-4 text-emerald-500" />}>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={byMethod} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>
                {byMethod.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </WidgetCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <WidgetCard title="Выручка по категориям" icon={<Tags className="h-4 w-4 text-emerald-500" />} description="Йога, единоборства, танцы, тренажёрный зал">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={byCategory} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
              <XAxis type="number" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={130} fontSize={11} tickLine={false} axisLine={false} />
              <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
              <Bar dataKey="revenue" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </WidgetCard>

        <WidgetCard title="Топ-10 направлений по выручке" icon={<Award className="h-4 w-4 text-emerald-500" />}>
          <div className="space-y-3">
            {topServices.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3">
                <span className="w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.name}</p>
                  <Progress value={(s.revenue / (topServices[0]?.revenue || 1)) * 100} className="h-1.5 mt-1" />
                </div>
                <Badge className="bg-emerald-600">{s.revenue.toLocaleString("ru-RU")} ₽</Badge>
              </div>
            ))}
          </div>
        </WidgetCard>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4">
        <StatWidget title="Абонементов продано" value={subs.length} icon={Receipt} tone="info" hint={`${subs.reduce((s, x) => s + x.price, 0).toLocaleString("ru-RU")} ₽`} />
        <StatWidget title="Постоянных клиентов" value={`${retention}%`} icon={Percent} tone="success" hint="С 50+ визитами" />
        <StatWidget title="Визитов за месяц" value={visits.filter((v) => v.date.startsWith("2026-11")).length} icon={Activity} tone="warning" />
        <StatWidget title="Средняя загрузка" value={`${services.length ? Math.min(100, Math.round((visits.length / (services.length * 20)) * 100)) : 0}%`} icon={BarChart3} tone="default" hint="Оценка по визитам" />
      </div>
    </div>
  );
}
