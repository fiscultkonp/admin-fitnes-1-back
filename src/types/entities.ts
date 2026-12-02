export type Role = "admin" | "manager" | "reception" | "trainer" | "storekeeper";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Администратор",
  manager: "Управляющий",
  reception: "Администратор ресепшн",
  trainer: "Тренер",
  storekeeper: "Кладовщик",
};

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  position: string;
  phone: string;
  isActive: boolean;
  lastLogin: string;
}

export type MembershipStatus = "active" | "expiring" | "expired" | "frozen";

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  active: "Активен",
  expiring: "Истекает",
  expired: "Истёк",
  frozen: "Заморожен",
};

export interface Client {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  birthDate: string;
  gender: "male" | "female";
  membershipId: string;
  status: MembershipStatus;
  joinedAt: string;
  totalSpent: number;
  visitsCount: number;
  debt: number;
  isBlocked: boolean;
  notes: string;
}

export type ServiceCategory = "yoga" | "martial" | "dance" | "gym";

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  yoga: "Йога",
  martial: "Единоборства",
  dance: "Танцы",
  gym: "Тренажёрный зал",
};

export type ServiceStatus = "active" | "new" | "archived";

export const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  active: "Активна",
  new: "Новая",
  archived: "В архиве",
};

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  price: number;
  durationMin: number;
  status: ServiceStatus;
  revenue: number;
  createdAt: string;
}

export type SubscriptionType = "single" | "month" | "quarter" | "halfyear" | "year";

export const SUBSCRIPTION_TYPE_LABELS: Record<SubscriptionType, string> = {
  single: "Разовое",
  month: "1 месяц",
  quarter: "3 месяца",
  halfyear: "6 месяцев",
  year: "12 месяцев",
};

export interface Subscription {
  id: string;
  number: string;
  clientId: string;
  serviceId: string;
  type: SubscriptionType;
  startDate: string;
  endDate: string;
  visitsLimit: number;
  visitsUsed: number;
  price: number;
  status: MembershipStatus;
}

export interface Trainer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  specialization: string;
  categories: ServiceCategory[];
  experienceYears: number;
  hourlyRate: number;
  sessionPrice: number;
  sessionsPerMonth: number;
  loadPercent: number;
  rating: number;
  isActive: boolean;
  bio: string;
}

export type LessonStatus = "planned" | "ongoing" | "completed" | "cancelled" | "moved";

export const LESSON_STATUS_LABELS: Record<LessonStatus, string> = {
  planned: "Запланировано",
  ongoing: "Идёт",
  completed: "Проведено",
  cancelled: "Отменено",
  moved: "Перенесено",
};

export interface ScheduleLesson {
  id: string;
  serviceId: string;
  trainerId: string;
  hall: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  booked: number;
  status: LessonStatus;
  note: string;
}

export type BookingStatus = "new" | "confirmed" | "completed" | "cancelled" | "noshow";

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  new: "Новая",
  confirmed: "Подтверждена",
  completed: "Выполнена",
  cancelled: "Отменена",
  noshow: "Неявка",
};

export interface LessonBooking {
  id: string;
  number: string;
  clientId: string;
  lessonId: string;
  status: BookingStatus;
  createdAt: string;
  note: string;
}

export interface Visit {
  id: string;
  clientId: string;
  lessonId: string;
  date: string;
  time: string;
  group: string;
  checkedIn: boolean;
}

export type PaymentType = "subscription" | "service" | "personal" | "refund" | "penalty";
export type PaymentMethod = "cash" | "card" | "transfer" | "online";

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  subscription: "Абонемент",
  service: "Услуга",
  personal: "Персональная тренировка",
  refund: "Возврат",
  penalty: "Пеня",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Наличные",
  card: "Карта",
  transfer: "Перевод",
  online: "Онлайн",
};

export const PAYMENT_STATUS_LABELS: Record<"paid" | "pending" | "refunded", string> = {
  paid: "Оплачено",
  pending: "Ожидает",
  refunded: "Возвращено",
};

export interface Payment {
  id: string;
  number: string;
  clientId: string;
  subscriptionId: string;
  type: PaymentType;
  amount: number;
  method: PaymentMethod;
  status: "paid" | "pending" | "refunded";
  createdAt: string;
  note: string;
}

export type InventoryCategory = "machines" | "mats" | "dumbbells" | "accessories";

export const INVENTORY_CATEGORY_LABELS: Record<InventoryCategory, string> = {
  machines: "Тренажёры",
  mats: "Коврики",
  dumbbells: "Гантели",
  accessories: "Аксессуары",
};

export type InventoryStatus = "in_stock" | "in_use" | "repair" | "retired";

export const INVENTORY_STATUS_LABELS: Record<InventoryStatus, string> = {
  in_stock: "В наличии",
  in_use: "В использовании",
  repair: "В ремонте",
  retired: "Списан",
};

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  serialNumber: string;
  quantity: number;
  minStock: number;
  price: number;
  status: InventoryStatus;
  location: string;
  purchaseDate: string;
  notes: string;
}

export type StockOpType = "in" | "out" | "reserve";

export const STOCK_OP_TYPE_LABELS: Record<StockOpType, string> = {
  in: "Приход",
  out: "Расход",
  reserve: "Резерв",
};

export interface StockOperation {
  id: string;
  itemId: string;
  type: StockOpType;
  quantity: number;
  date: string;
  employee: string;
  comment: string;
}

export type ProgramGoal = "slim" | "mass" | "fitness" | "rehab";

export const PROGRAM_GOAL_LABELS: Record<ProgramGoal, string> = {
  slim: "Похудение",
  mass: "Набор массы",
  fitness: "Фитнес",
  rehab: "Реабилитация",
};

export interface TrainingProgram {
  id: string;
  name: string;
  trainerId: string;
  category: ServiceCategory;
  goal: ProgramGoal;
  durationWeeks: number;
  sessionsPerWeek: number;
  clientsCount: number;
  isActive: boolean;
  createdAt: string;
  description: string;
}

export interface Review {
  id: string;
  clientId: string;
  trainerId: string;
  serviceId: string;
  rating: number;
  text: string;
  createdAt: string;
  isPublished: boolean;
}

export type ShiftStatus = "open" | "closed" | "planned";

export const SHIFT_STATUS_LABELS: Record<ShiftStatus, string> = {
  open: "Открыта",
  closed: "Закрыта",
  planned: "Запланирована",
};

export interface Shift {
  id: string;
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  notes: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  userName: string;
  role: Role;
  action: "create" | "update" | "delete" | "login" | "logout";
  entity: string;
  entityId: string;
  details: string;
}
