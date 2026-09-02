import { pgTable, serial, varchar, integer, date, boolean, timestamp, text, numeric } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workers = pgTable("workers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: varchar("name", { length: 100 }).notNull(),
  gender: varchar("gender", { length: 10 }).notNull(), // 'male' or 'female'
  phone: varchar("phone", { length: 20 }),
  wageRate: numeric("wage_rate", { precision: 10, scale: 2 }).notNull(), // customizable per worker (default 500 male / 350 female)
  joinedDate: date("joined_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull().references(() => workers.id),
  date: date("date").notNull(),
  status: varchar("status", { length: 20 }).notNull(), // 'present' or 'absent'
  hoursWorked: numeric("hours_worked", { precision: 5, scale: 2 }), // hours worked (null/0 for absent, 8 = full day)
  foodProvided: boolean("food_provided").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const wagePayments = pgTable("wage_payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  workerId: integer("worker_id").notNull().references(() => workers.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  paymentDate: date("payment_date").notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const loans = pgTable("loans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  workerId: integer("worker_id").notNull().references(() => workers.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  interestRate: numeric("interest_rate", { precision: 5, scale: 2 }), // optional percentage (e.g., 2 = 2%)
  interestType: varchar("interest_type", { length: 20 }), // 'monthly' or 'flat' or null
  dateIssued: date("date_issued").notNull(),
  dueDate: date("due_date"),
  status: varchar("status", { length: 20 }).notNull().default("active"), // 'active' or 'settled'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const loanRepayments = pgTable("loan_repayments", {
  id: serial("id").primaryKey(),
  loanId: integer("loan_id").notNull().references(() => loans.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  repaymentDate: date("repayment_date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Worker = typeof workers.$inferSelect;
export type NewWorker = typeof workers.$inferInsert;
export type Attendance = typeof attendance.$inferSelect;
export type NewAttendance = typeof attendance.$inferInsert;
export type WagePayment = typeof wagePayments.$inferSelect;
export type NewWagePayment = typeof wagePayments.$inferInsert;
export type Loan = typeof loans.$inferSelect;
export type NewLoan = typeof loans.$inferInsert;
export type LoanRepayment = typeof loanRepayments.$inferSelect;
export type NewLoanRepayment = typeof loanRepayments.$inferInsert;
