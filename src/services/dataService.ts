import { delay, logAudit } from "./authService";
import type {
  Client, Service, Subscription, Trainer, ScheduleLesson, LessonBooking,
  Visit, Payment, InventoryItem, StockOperation, TrainingProgram, Review, Shift,
} from "@/types/entities";
import {
  mockClients, mockServices, mockSubscriptions, mockTrainers, mockLessons,
  mockLessonBookings, mockVisits, mockPayments, mockInventory, mockStockOperations,
  mockPrograms, mockReviews, mockShifts,
} from "@/data/mockData";

let uid = 1000;
const genId = (p: string) => `${p}${++uid}`;

function makeStore<T extends { id: string }>(seed: T[], entity: string) {
  let items: T[] = [...seed];
  const listeners: Array<(v: T[]) => void> = [];
  const emit = () => listeners.forEach((l) => l([...items]));
  const label = (it: T) =>
    String((it as T & { number?: string; name?: string; fullName?: string }).number ??
      (it as T & { name?: string; fullName?: string }).name ??
      (it as T & { fullName?: string }).fullName ??
      it.id);
  return {
    getAll: async (): Promise<T[]> => { await delay(); return [...items]; },
    subscribe: (l: (v: T[]) => void) => { listeners.push(l); l([...items]); return () => { const i = listeners.indexOf(l); if (i > -1) listeners.splice(i, 1); }; },
    create: async (data: Omit<T, "id">): Promise<T> => {
      await delay();
      const item = { ...data, id: genId(entity.slice(0, 2).toLowerCase()) } as T;
      items = [item, ...items];
      logAudit("create", entity, label(item), `Создана запись «${entity}»`);
      emit();
      return item;
    },
    update: async (id: string, data: Partial<T>): Promise<T> => {
      await delay();
      let updated!: T;
      items = items.map((it) => { if (it.id === id) { updated = { ...it, ...data }; return updated; } return it; });
      if (!updated) throw new Error("Запись не найдена");
      logAudit("update", entity, label(updated), `Изменена запись «${entity}»`);
      emit();
      return updated;
    },
    remove: async (id: string): Promise<void> => {
      await delay();
      const item = items.find((it) => it.id === id);
      items = items.filter((it) => it.id !== id);
      logAudit("delete", entity, item ? label(item) : id, `Удалена запись «${entity}»`);
      emit();
    },
  };
}

export const clientService = makeStore<Client>(mockClients, "Клиенты");
export const serviceService = makeStore<Service>(mockServices, "Услуги");
export const subscriptionService = makeStore<Subscription>(mockSubscriptions, "Абонементы");
export const trainerService = makeStore<Trainer>(mockTrainers, "Тренеры");
export const scheduleService = makeStore<ScheduleLesson>(mockLessons, "Расписание");
export const lessonBookingService = makeStore<LessonBooking>(mockLessonBookings, "Записи на занятия");
export const visitService = makeStore<Visit>(mockVisits, "Посещаемость");
export const paymentService = makeStore<Payment>(mockPayments, "Платежи");
export const inventoryService = makeStore<InventoryItem>(mockInventory, "Инвентарь");
export const stockService = makeStore<StockOperation>(mockStockOperations, "Склад");
export const programService = makeStore<TrainingProgram>(mockPrograms, "Программы тренировок");
export const reviewService = makeStore<Review>(mockReviews, "Отзывы");
export const shiftService = makeStore<Shift>(mockShifts, "Смены");
