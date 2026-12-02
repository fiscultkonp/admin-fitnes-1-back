import type {
  User, Client, Service, Subscription, Trainer, ScheduleLesson, LessonBooking,
  Visit, Payment, InventoryItem, StockOperation, TrainingProgram, Review, Shift, AuditEntry,
} from "@/types/entities";

export const CLUB_NAME = "Фитнес-Профи";

export const mockUsers: User[] = [
  { id: "u1", name: "Соколов Андрей Викторович", email: "admin@fit.ru", password: "admin", role: "admin", position: "Директор клуба", phone: "+7 (912) 100-10-01", isActive: true, lastLogin: "2026-11-28 09:12" },
  { id: "u2", name: "Морозова Елена Сергеевна", email: "manager@fit.ru", password: "manager", role: "manager", position: "Управляющий", phone: "+7 (912) 100-10-02", isActive: true, lastLogin: "2026-11-28 10:40" },
  { id: "u3", name: "Кузьмина Ольга Ивановна", email: "reception@fit.ru", password: "reception", role: "reception", position: "Администратор ресепшн", phone: "+7 (912) 100-10-03", isActive: true, lastLogin: "2026-11-28 08:05" },
  { id: "u4", name: "Волков Игорь Петрович", email: "trainer@fit.ru", password: "trainer", role: "trainer", position: "Тренер", phone: "+7 (912) 100-10-04", isActive: true, lastLogin: "2026-11-27 16:22" },
  { id: "u5", name: "Гаврилов Пётр Иванович", email: "sklad@fit.ru", password: "sklad", role: "storekeeper", position: "Кладовщик", phone: "+7 (912) 100-10-05", isActive: true, lastLogin: "2026-11-27 18:05" },
];

export const mockClients: Client[] = [
  { id: "c1", fullName: "Иванов Сергей Петрович", phone: "+7 (921) 555-12-34", email: "ivanov@mail.ru", birthDate: "1988-04-12", gender: "male", membershipId: "s1", status: "active", joinedAt: "2025-03-14", totalSpent: 184000, visitsCount: 142, debt: 0, isBlocked: false, notes: "Постоянный клиент, тренируется по утрам" },
  { id: "c2", fullName: "Кузнецова Анна Дмитриевна", phone: "+7 (921) 555-23-45", email: "kuznecova@mail.ru", birthDate: "1995-09-25", gender: "female", membershipId: "s2", status: "expiring", joinedAt: "2026-06-02", totalSpent: 42000, visitsCount: 38, debt: 0, isBlocked: false, notes: "Занимается йогой и танцами" },
  { id: "c3", fullName: "Смирнов Виктор Олегович", phone: "+7 (921) 555-34-56", email: "smirnov@mail.ru", birthDate: "1992-01-08", gender: "male", membershipId: "s3", status: "active", joinedAt: "2026-01-18", totalSpent: 96000, visitsCount: 64, debt: 3500, isBlocked: false, notes: "Задолженность за персональные тренировки" },
  { id: "c4", fullName: "Дмитриева Мария Александровна", phone: "+7 (921) 555-45-67", email: "dmitrieva@mail.ru", birthDate: "1999-11-30", gender: "female", membershipId: "s4", status: "active", joinedAt: "2026-11-05", totalSpent: 12900, visitsCount: 6, debt: 0, isBlocked: false, notes: "Новый клиент, фитнес-марафон" },
  { id: "c5", fullName: "Фёдоров Артём Николаевич", phone: "+7 (921) 555-56-78", email: "fedorov@mail.ru", birthDate: "1985-06-17", gender: "male", membershipId: "s5", status: "expired", joinedAt: "2024-11-20", totalSpent: 132000, visitsCount: 118, debt: 0, isBlocked: true, notes: "Абонемент истёк, приглашён на продление" },
];

export const mockServices: Service[] = [
  { id: "sv1", name: "Хатха-йога", category: "yoga", description: "Классическая йога для всех уровней подготовки", price: 900, durationMin: 60, status: "active", revenue: 286000, createdAt: "2024-09-01" },
  { id: "sv2", name: "Тренажёрный зал (безлимит)", category: "gym", description: "Самостоятельные тренировки в зале", price: 2400, durationMin: 90, status: "active", revenue: 512000, createdAt: "2024-09-01" },
  { id: "sv3", name: "Бокс", category: "martial", description: "Групповые тренировки по боксу, работа на мешках", price: 1100, durationMin: 75, status: "active", revenue: 198000, createdAt: "2024-10-15" },
  { id: "sv4", name: "Латина соло", category: "dance", description: "Сальса, бачата, реггетон", price: 850, durationMin: 60, status: "active", revenue: 132000, createdAt: "2025-01-10" },
  { id: "sv5", name: "Фитнес-марафон «Стройность»", category: "gym", description: "Интенсив снижения веса, 8 недель", price: 5900, durationMin: 60, status: "new", revenue: 74000, createdAt: "2026-11-01" },
  { id: "sv6", name: "Стретчинг", category: "yoga", description: "Растяжка и мобильность суставов", price: 800, durationMin: 55, status: "active", revenue: 96000, createdAt: "2025-03-20" },
];

export const mockSubscriptions: Subscription[] = [
  { id: "s1", number: "АБ-2026-0101", clientId: "c1", serviceId: "sv2", type: "year", startDate: "2026-01-10", endDate: "2027-01-09", visitsLimit: 0, visitsUsed: 142, price: 36000, status: "active" },
  { id: "s2", number: "АБ-2026-0102", clientId: "c2", serviceId: "sv1", type: "month", startDate: "2026-11-01", endDate: "2026-12-01", visitsLimit: 12, visitsUsed: 9, price: 8900, status: "expiring" },
  { id: "s3", number: "АБ-2026-0103", clientId: "c3", serviceId: "sv3", type: "quarter", startDate: "2026-10-01", endDate: "2027-01-01", visitsLimit: 36, visitsUsed: 22, price: 24000, status: "active" },
  { id: "s4", number: "АБ-2026-0104", clientId: "c4", serviceId: "sv5", type: "quarter", startDate: "2026-11-05", endDate: "2027-02-05", visitsLimit: 24, visitsUsed: 6, price: 12900, status: "active" },
  { id: "s5", number: "АБ-2025-0087", clientId: "c5", serviceId: "sv2", type: "halfyear", startDate: "2026-05-01", endDate: "2026-11-01", visitsLimit: 0, visitsUsed: 118, price: 18000, status: "expired" },
];

export const mockTrainers: Trainer[] = [
  { id: "t1", fullName: "Волков Игорь Петрович", phone: "+7 (921) 600-11-01", email: "volkov@fit.ru", specialization: "Единоборства, ОФП", categories: ["martial", "gym"], experienceYears: 9, hourlyRate: 1200, sessionPrice: 2500, sessionsPerMonth: 62, loadPercent: 86, rating: 4.9, isActive: true, bio: "МС по боксу, тренерский стаж 9 лет" },
  { id: "t2", fullName: "Лебедева Дарья Максимовна", phone: "+7 (921) 600-11-02", email: "lebedeva@fit.ru", specialization: "Йога, стретчинг", categories: ["yoga"], experienceYears: 6, hourlyRate: 1000, sessionPrice: 2000, sessionsPerMonth: 48, loadPercent: 72, rating: 4.8, isActive: true, bio: "Сертификат RYT-200, хатха и виньяса" },
  { id: "t3", fullName: "Орлов Максим Андреевич", phone: "+7 (921) 600-11-03", email: "orlov@fit.ru", specialization: "Тренажёрный зал, кроссфит", categories: ["gym"], experienceYears: 4, hourlyRate: 900, sessionPrice: 1800, sessionsPerMonth: 55, loadPercent: 64, rating: 4.6, isActive: true, bio: "Специалист по силовой подготовке" },
  { id: "t4", fullName: "Киселёва Нина Сергеевна", phone: "+7 (921) 600-11-04", email: "kiseleva@fit.ru", specialization: "Танцы (латина, бачата)", categories: ["dance"], experienceYears: 7, hourlyRate: 950, sessionPrice: 1700, sessionsPerMonth: 40, loadPercent: 58, rating: 4.7, isActive: true, bio: "Хореограф, призёр российских конкурсов" },
  { id: "t5", fullName: "Ефимов Денис Олегович", phone: "+7 (921) 600-11-05", email: "efimov@fit.ru", specialization: "Реабилитация, ЛФК", categories: ["gym", "yoga"], experienceYears: 11, hourlyRate: 1500, sessionPrice: 3200, sessionsPerMonth: 18, loadPercent: 30, rating: 4.9, isActive: false, bio: "Врач ЛФК, работа с восстановлением" },
];

export const mockLessons: ScheduleLesson[] = [
  { id: "l1", serviceId: "sv1", trainerId: "t2", hall: "Зал йоги", date: "2026-11-29", startTime: "09:00", endTime: "10:00", capacity: 14, booked: 12, status: "completed", note: "" },
  { id: "l2", serviceId: "sv2", trainerId: "t3", hall: "Тренажёрный зал", date: "2026-11-29", startTime: "10:00", endTime: "11:30", capacity: 20, booked: 17, status: "completed", note: "" },
  { id: "l3", serviceId: "sv3", trainerId: "t1", hall: "Зал единоборств", date: "2026-11-29", startTime: "18:00", endTime: "19:15", capacity: 16, booked: 16, status: "completed", note: "Группа полная" },
  { id: "l4", serviceId: "sv4", trainerId: "t4", hall: "Танцевальный зал", date: "2026-11-29", startTime: "19:30", endTime: "20:30", capacity: 12, booked: 8, status: "cancelled", note: "Болезнь тренера" },
  { id: "l5", serviceId: "sv1", trainerId: "t2", hall: "Зал йоги", date: "2026-11-30", startTime: "09:00", endTime: "10:00", capacity: 14, booked: 11, status: "planned", note: "" },
  { id: "l6", serviceId: "sv2", trainerId: "t3", hall: "Тренажёрный зал", date: "2026-11-30", startTime: "11:00", endTime: "12:30", capacity: 20, booked: 14, status: "planned", note: "" },
  { id: "l7", serviceId: "sv3", trainerId: "t1", hall: "Зал единоборств", date: "2026-11-30", startTime: "18:00", endTime: "19:15", capacity: 16, booked: 15, status: "planned", note: "" },
  { id: "l8", serviceId: "sv5", trainerId: "t3", hall: "Тренажёрный зал", date: "2026-11-30", startTime: "17:00", endTime: "18:00", capacity: 12, booked: 9, status: "moved", note: "Перенесено с 08:00 на 17:00" },
];

export const mockLessonBookings: LessonBooking[] = [
  { id: "lb1", number: "ЗП-0451", clientId: "c1", lessonId: "l7", status: "confirmed", createdAt: "2026-11-27 09:15", note: "" },
  { id: "lb2", number: "ЗП-0452", clientId: "c2", lessonId: "l5", status: "confirmed", createdAt: "2026-11-27 11:40", note: "" },
  { id: "lb3", number: "ЗП-0453", clientId: "c3", lessonId: "l7", status: "new", createdAt: "2026-11-28 08:20", note: "Ожидает подтверждения ресепшн" },
  { id: "lb4", number: "ЗП-0450", clientId: "c4", lessonId: "l6", status: "new", createdAt: "2026-11-28 10:05", note: "" },
  { id: "lb5", number: "ЗП-0447", clientId: "c1", lessonId: "l3", status: "completed", createdAt: "2026-11-26 14:05", note: "" },
  { id: "lb6", number: "ЗП-0446", clientId: "c2", lessonId: "l2", status: "noshow", createdAt: "2026-11-25 10:00", note: "Клиент не пришёл" },
  { id: "lb7", number: "ЗП-0445", clientId: "c5", lessonId: "l1", status: "cancelled", createdAt: "2026-11-24 16:30", note: "Отмена клиентом" },
];

export const mockVisits: Visit[] = [
  { id: "v1", clientId: "c1", lessonId: "l1", date: "2026-11-29", time: "09:05", group: "Хатха-йога", checkedIn: true },
  { id: "v2", clientId: "c1", lessonId: "l2", date: "2026-11-29", time: "10:02", group: "Тренажёрный зал", checkedIn: true },
  { id: "v3", clientId: "c2", lessonId: "l1", date: "2026-11-29", time: "08:58", group: "Хатха-йога", checkedIn: true },
  { id: "v4", clientId: "c3", lessonId: "l3", date: "2026-11-29", time: "17:55", group: "Бокс", checkedIn: true },
  { id: "v5", clientId: "c4", lessonId: "l2", date: "2026-11-29", time: "10:11", group: "Тренажёрный зал", checkedIn: true },
  { id: "v6", clientId: "c2", lessonId: "l2", date: "2026-11-28", time: "11:05", group: "Тренажёрный зал", checkedIn: false },
  { id: "v7", clientId: "c1", lessonId: "l1", date: "2026-11-28", time: "09:10", group: "Хатха-йога", checkedIn: true },
  { id: "v8", clientId: "c3", lessonId: "l3", date: "2026-11-28", time: "18:01", group: "Бокс", checkedIn: true },
];

export const mockPayments: Payment[] = [
  { id: "p1", number: "ПЛ-1180", clientId: "c1", subscriptionId: "s1", type: "subscription", amount: 36000, method: "card", status: "paid", createdAt: "2026-01-10 12:30", note: "Годовой абонемент" },
  { id: "p2", number: "ПЛ-1181", clientId: "c2", subscriptionId: "s2", type: "subscription", amount: 8900, method: "online", status: "paid", createdAt: "2026-11-01 19:45", note: "Абонемент на йогу, 1 месяц" },
  { id: "p3", number: "ПЛ-1182", clientId: "c3", subscriptionId: "s3", type: "personal", amount: 7500, method: "cash", status: "pending", createdAt: "2026-11-26 18:10", note: "3 персональные тренировки по боксу" },
  { id: "p4", number: "ПЛ-1183", clientId: "c4", subscriptionId: "s4", type: "subscription", amount: 12900, method: "card", status: "paid", createdAt: "2026-11-05 15:20", note: "Фитнес-марафон, 3 месяца" },
  { id: "p5", number: "ПЛ-1184", clientId: "c5", subscriptionId: "s5", type: "refund", amount: 3200, method: "transfer", status: "refunded", createdAt: "2026-11-12 11:00", note: "Возврат за неиспользованные дни" },
];

export const mockInventory: InventoryItem[] = [
  { id: "i1", name: "Беговая дорожка Tunturi T50", category: "machines", serialNumber: "TN-T50-0021", quantity: 6, minStock: 2, price: 189000, status: "in_use", location: "Тренажёрный зал", purchaseDate: "2025-02-14", notes: "Ежемесячная смазка полотна" },
  { id: "i2", name: "Гантели разборные 2–20 кг", category: "dumbbells", serialNumber: "DB-SET-0144", quantity: 24, minStock: 10, price: 4800, status: "in_stock", location: "Стойка А", purchaseDate: "2024-11-03", notes: "" },
  { id: "i3", name: "Коврик для йоги 6 мм", category: "mats", serialNumber: "MT-006-0312", quantity: 8, minStock: 15, price: 1200, status: "in_stock", location: "Зал йоги", purchaseDate: "2025-06-20", notes: "Ниже минимума — заказаны новые" },
  { id: "i4", name: "Силовая рама Marbo MF-L004", category: "machines", serialNumber: "MB-L004-0007", quantity: 2, minStock: 1, price: 145000, status: "in_use", location: "Тренажёрный зал", purchaseDate: "2024-08-12", notes: "" },
  { id: "i5", name: "Эллипсоид NordicTrack E7.2", category: "machines", serialNumber: "NT-E72-0013", quantity: 1, minStock: 1, price: 96000, status: "repair", location: "Мастерская", purchaseDate: "2023-05-30", notes: "Замена подшипника педального узла" },
  { id: "i6", name: "Боксёрские перчатки (прокат)", category: "accessories", serialNumber: "BG-0221", quantity: 18, minStock: 10, price: 2400, status: "in_stock", location: "Зал единоборств", purchaseDate: "2025-09-01", notes: "" },
  { id: "i7", name: "Гантели неопрен 1–5 кг", category: "dumbbells", serialNumber: "ND-SET-0058", quantity: 5, minStock: 8, price: 900, status: "in_stock", location: "Зал йоги", purchaseDate: "2025-10-11", notes: "" },
];

export const mockStockOperations: StockOperation[] = [
  { id: "so1", itemId: "i3", type: "in", quantity: 20, date: "2026-11-25", employee: "Гаврилов П.И.", comment: "Закупка ковриков (заявка №37)" },
  { id: "so2", itemId: "i2", type: "out", quantity: 4, date: "2026-11-24", employee: "Гаврилов П.И.", comment: "Списание изношенных гантелей" },
  { id: "so3", itemId: "i5", type: "out", quantity: 1, date: "2026-11-20", employee: "Волков И.П.", comment: "Передан в ремонт" },
  { id: "so4", itemId: "i6", type: "reserve", quantity: 10, date: "2026-11-18", employee: "Кузьмина О.И.", comment: "Резерв на групповые занятия" },
  { id: "so5", itemId: "i1", type: "in", quantity: 2, date: "2026-11-05", employee: "Гаврилов П.И.", comment: "Приход, новые дорожки" },
];

export const mockPrograms: TrainingProgram[] = [
  { id: "pr1", name: "«Стройность за 8 недель»", trainerId: "t3", category: "gym", goal: "slim", durationWeeks: 8, sessionsPerWeek: 3, clientsCount: 24, isActive: true, createdAt: "2026-10-01", description: "Силовые + кардио, контроль питания" },
  { id: "pr2", name: "«Стальная спина»", trainerId: "t1", category: "gym", goal: "fitness", durationWeeks: 12, sessionsPerWeek: 2, clientsCount: 11, isActive: true, createdAt: "2026-09-15", description: "Укрепление спины и осанки" },
  { id: "pr3", name: "«Бокс для начинающих»", trainerId: "t1", category: "martial", goal: "fitness", durationWeeks: 10, sessionsPerWeek: 3, clientsCount: 16, isActive: true, createdAt: "2026-11-02", description: "Базовая техника, ОФП, работа на мешках" },
  { id: "pr4", name: "«Гибкость и баланс»", trainerId: "t2", category: "yoga", goal: "rehab", durationWeeks: 6, sessionsPerWeek: 2, clientsCount: 9, isActive: true, createdAt: "2026-11-10", description: "Мягкая растяжка, мобильность" },
  { id: "pr5", name: "«Масса: базовый цикл»", trainerId: "t3", category: "gym", goal: "mass", durationWeeks: 16, sessionsPerWeek: 4, clientsCount: 7, isActive: false, createdAt: "2026-06-20", description: "Программа набора мышечной массы" },
];

export const mockReviews: Review[] = [
  { id: "rv1", clientId: "c1", trainerId: "t1", serviceId: "sv3", rating: 5, text: "Отличный тренер, техника заметно выросла за два месяца.", createdAt: "2026-11-25", isPublished: true },
  { id: "rv2", clientId: "c2", trainerId: "t2", serviceId: "sv1", rating: 5, text: "Очень уютные занятия йогой, спокойная атмосфера.", createdAt: "2026-11-26", isPublished: true },
  { id: "rv3", clientId: "c4", trainerId: "t3", serviceId: "sv5", rating: 4, text: "Марафон нравится, но не хватает вечерних слотов.", createdAt: "2026-11-27", isPublished: false },
  { id: "rv4", clientId: "c3", trainerId: "t4", serviceId: "sv4", rating: 3, text: "Группа большая, не хватает внимания каждому.", createdAt: "2026-11-20", isPublished: true },
  { id: "rv5", clientId: "c2", trainerId: "t3", serviceId: "sv2", rating: 5, text: "Хорошая подборка тренажёров, чисто и удобно.", createdAt: "2026-11-28", isPublished: false },
];

export const mockShifts: Shift[] = [
  { id: "sh1", employeeId: "u3", date: "2026-11-29", startTime: "08:00", endTime: "16:00", status: "closed", notes: "" },
  { id: "sh2", employeeId: "u3", date: "2026-11-30", startTime: "08:00", endTime: "16:00", status: "open", notes: "" },
  { id: "sh3", employeeId: "u2", date: "2026-11-30", startTime: "10:00", endTime: "19:00", status: "open", notes: "Инвентаризация склада" },
  { id: "sh4", employeeId: "u3", date: "2026-12-01", startTime: "14:00", endTime: "22:00", status: "planned", notes: "" },
  { id: "sh5", employeeId: "u5", date: "2026-12-01", startTime: "09:00", endTime: "18:00", status: "planned", notes: "Приёмка товара" },
  { id: "sh6", employeeId: "u3", date: "2026-11-28", startTime: "14:00", endTime: "22:00", status: "closed", notes: "" },
];

export const mockAudit: AuditEntry[] = [
  { id: "al1", at: "2026-11-28 10:42", userName: "Морозова Елена Сергеевна", role: "manager", action: "update", entity: "Расписание", entityId: "l8", details: "Занятие перенесено: 08:00 → 17:00" },
  { id: "al2", at: "2026-11-28 09:15", userName: "Кузьмина Ольга Ивановна", role: "reception", action: "create", entity: "Запись на занятие", entityId: "ЗП-0453", details: "Создана запись на бокс (Смирнов В.О.)" },
  { id: "al3", at: "2026-11-27 18:07", userName: "Гаврилов Пётр Иванович", role: "storekeeper", action: "create", entity: "Склад", entityId: "so1", details: "Приход: 20 ковриков для йоги" },
  { id: "al4", at: "2026-11-27 14:03", userName: "Соколов Андрей Викторович", role: "admin", action: "update", entity: "Услуги", entityId: "sv2", details: "Цена безлимита изменена: 2200 → 2400 ₽" },
  { id: "al5", at: "2026-11-26 09:15", userName: "Волков Игорь Петрович", role: "trainer", action: "create", entity: "Программа тренировок", entityId: "pr3", details: "Создана программа «Бокс для начинающих»" },
  { id: "al6", at: "2026-11-25 17:22", userName: "Кузьмина Ольга Ивановна", role: "reception", action: "update", entity: "Клиенты", entityId: "c5", details: "Абонемент помечен истёкшим, отправлено предложение продления" },
];
