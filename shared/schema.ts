import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  cip: varchar("cip").unique(), // CIP/CIPA number for medical system
  role: varchar("role").notNull().default("patient"), // patient, admin, doctor
  specialization: varchar("specialization"), // for doctors
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const doctors = pgTable("doctors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  specialization: varchar("specialization").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientCip: varchar("patient_cip").notNull(),
  patientSurname: varchar("patient_surname").notNull(),
  patientName: varchar("patient_name"),
  doctorId: varchar("doctor_id").notNull().references(() => doctors.id),
  appointmentDate: timestamp("appointment_date").notNull(),
  type: varchar("type").notNull(), // general, followup, urgent
  status: varchar("status").notNull().default("scheduled"), // scheduled, in_progress, completed, cancelled
  notes: text("notes"),
  queuePosition: integer("queue_position"),
  estimatedDuration: integer("estimated_duration").default(30), // in minutes
  actualStartTime: timestamp("actual_start_time"),
  actualEndTime: timestamp("actual_end_time"),
  // Delay tracking fields
  scheduledStartTime: timestamp("scheduled_start_time"),
  currentDelay: integer("current_delay").default(0), // in minutes
  predictedDelay: integer("predicted_delay").default(0), // in minutes
  delayReason: varchar("delay_reason"), // doctor_late, emergency, equipment_issue, patient_late
  averageConsultationTime: integer("average_consultation_time").default(30), // historical average for this doctor/type
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  appointmentId: varchar("appointment_id").notNull().references(() => appointments.id),
  message: text("message").notNull(),
  type: varchar("type").notNull(), // info, warning, urgent
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const delayAnalytics = pgTable("delay_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  doctorId: varchar("doctor_id").notNull().references(() => doctors.id),
  appointmentType: varchar("appointment_type").notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 0-6 (Sunday-Saturday)
  hourOfDay: integer("hour_of_day").notNull(), // 0-23
  scheduledDuration: integer("scheduled_duration").notNull(),
  actualDuration: integer("actual_duration").notNull(),
  delayMinutes: integer("delay_minutes").notNull(),
  delayReason: varchar("delay_reason"),
  patientCount: integer("patient_count").default(1), // for aggregated data
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  doctorProfile: many(doctors),
}));

export const doctorsRelations = relations(doctors, ({ one, many }) => ({
  user: one(users, {
    fields: [doctors.userId],
    references: [users.id],
  }),
  appointments: many(appointments),
  delayAnalytics: many(delayAnalytics),
}));

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
  doctor: one(doctors, {
    fields: [appointments.doctorId],
    references: [doctors.id],
  }),
  notifications: many(notifications),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  appointment: one(appointments, {
    fields: [notifications.appointmentId],
    references: [appointments.id],
  }),
}));

export const delayAnalyticsRelations = relations(delayAnalytics, ({ one }) => ({
  doctor: one(doctors, {
    fields: [delayAnalytics.doctorId],
    references: [doctors.id],
  }),
}));

// Schemas for validation
export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
  cip: true,
  role: true,
  specialization: true,
});

export const insertDoctorSchema = createInsertSchema(doctors).omit({
  id: true,
  createdAt: true,
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  queuePosition: true,
  actualStartTime: true,
  actualEndTime: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  isRead: true,
  createdAt: true,
});

export const insertDelayAnalyticsSchema = createInsertSchema(delayAnalytics).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertDoctor = z.infer<typeof insertDoctorSchema>;
export type Doctor = typeof doctors.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertDelayAnalytics = z.infer<typeof insertDelayAnalyticsSchema>;
export type DelayAnalytics = typeof delayAnalytics.$inferSelect;

// Extended types for frontend
export type AppointmentWithDoctor = Appointment & { doctor: Doctor };
export type QueueItem = {
  id: string;
  patientName?: string;
  patientCip: string;
  appointmentTime: Date;
  type: string;
  position: number;
  estimatedWaitTime: number;
  status: string;
  currentDelay: number;
  predictedDelay: number;
  delayReason?: string;
  scheduledStartTime?: Date;
};

export type DelayPrediction = {
  appointmentId: string;
  currentDelay: number;
  predictedDelay: number;
  estimatedStartTime: Date;
  confidenceLevel: number; // 0-100
  factors: string[];
};
