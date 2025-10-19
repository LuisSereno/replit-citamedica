import {
  users,
  doctors,
  appointments,
  notifications,
  type User,
  type UpsertUser,
  type Doctor,
  type InsertDoctor,
  type Appointment,
  type InsertAppointment,
  type AppointmentWithDoctor,
  type QueueItem,
  type Notification,
  type InsertNotification,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, gte, lte } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByCip(cip: string): Promise<User | undefined>;
  getUserByCipAndSurname(cip: string, surname: string): Promise<User | undefined>;
  
  // Doctor operations
  createDoctor(doctor: InsertDoctor): Promise<Doctor>;
  getAllDoctors(): Promise<Doctor[]>;
  getDoctor(id: string): Promise<Doctor | undefined>;
  
  // Appointment operations
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  getAppointmentsByDate(date: Date): Promise<AppointmentWithDoctor[]>;
  getAppointmentsByPatientCip(cip: string): Promise<AppointmentWithDoctor[]>;
  getAppointmentsByDoctorId(doctorId: string): Promise<AppointmentWithDoctor[]>;
  updateAppointmentStatus(id: string, status: string, actualTime?: Date): Promise<Appointment>;
  getQueueByDoctorId(doctorId: string, date: Date): Promise<QueueItem[]>;
  updateQueuePositions(doctorId: string, date: Date): Promise<void>;
  getNextAppointment(doctorId: string): Promise<AppointmentWithDoctor | undefined>;
  
  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotificationsByAppointment(appointmentId: string): Promise<Notification[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByCip(cip: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.cip, cip));
    return user;
  }

  async getUserByCipAndSurname(cip: string, surname: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      and(eq(users.cip, cip), eq(users.lastName, surname))
    );
    return user;
  }

  // Doctor operations
  async createDoctor(doctor: InsertDoctor): Promise<Doctor> {
    const [newDoctor] = await db.insert(doctors).values(doctor).returning();
    return newDoctor;
  }

  async getAllDoctors(): Promise<Doctor[]> {
    return await db.select().from(doctors).where(eq(doctors.isActive, true));
  }

  async getDoctor(id: string): Promise<Doctor | undefined> {
    const [doctor] = await db.select().from(doctors).where(eq(doctors.id, id));
    return doctor;
  }

  // Appointment operations
  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    // Calculate queue position
    const appointmentDate = new Date(appointment.appointmentDate);
    const startOfDay = new Date(appointmentDate.getFullYear(), appointmentDate.getMonth(), appointmentDate.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);
    
    const existingAppointments = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, appointment.doctorId),
          gte(appointments.appointmentDate, startOfDay),
          lte(appointments.appointmentDate, endOfDay)
        )
      )
      .orderBy(asc(appointments.appointmentDate));

    const queuePosition = existingAppointments.length + 1;

    const [newAppointment] = await db
      .insert(appointments)
      .values({
        ...appointment,
        queuePosition,
      })
      .returning();

    return newAppointment;
  }

  async getAppointmentsByDate(date: Date): Promise<AppointmentWithDoctor[]> {
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);

    const result = await db
      .select({
        id: appointments.id,
        patientCip: appointments.patientCip,
        patientSurname: appointments.patientSurname,
        patientName: appointments.patientName,
        doctorId: appointments.doctorId,
        appointmentDate: appointments.appointmentDate,
        type: appointments.type,
        status: appointments.status,
        notes: appointments.notes,
        queuePosition: appointments.queuePosition,
        estimatedDuration: appointments.estimatedDuration,
        actualStartTime: appointments.actualStartTime,
        actualEndTime: appointments.actualEndTime,
        createdAt: appointments.createdAt,
        updatedAt: appointments.updatedAt,
        doctor: doctors,
      })
      .from(appointments)
      .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
      .where(
        and(
          gte(appointments.appointmentDate, startOfDay),
          lte(appointments.appointmentDate, endOfDay)
        )
      )
      .orderBy(asc(appointments.appointmentDate));

    return result;
  }

  async getAppointmentsByPatientCip(cip: string): Promise<AppointmentWithDoctor[]> {
    const result = await db
      .select({
        id: appointments.id,
        patientCip: appointments.patientCip,
        patientSurname: appointments.patientSurname,
        patientName: appointments.patientName,
        doctorId: appointments.doctorId,
        appointmentDate: appointments.appointmentDate,
        type: appointments.type,
        status: appointments.status,
        notes: appointments.notes,
        queuePosition: appointments.queuePosition,
        estimatedDuration: appointments.estimatedDuration,
        actualStartTime: appointments.actualStartTime,
        actualEndTime: appointments.actualEndTime,
        createdAt: appointments.createdAt,
        updatedAt: appointments.updatedAt,
        doctor: doctors,
      })
      .from(appointments)
      .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
      .where(eq(appointments.patientCip, cip))
      .orderBy(desc(appointments.appointmentDate));

    return result;
  }

  async getAppointmentsByDoctorId(doctorId: string): Promise<AppointmentWithDoctor[]> {
    const result = await db
      .select({
        id: appointments.id,
        patientCip: appointments.patientCip,
        patientSurname: appointments.patientSurname,
        patientName: appointments.patientName,
        doctorId: appointments.doctorId,
        appointmentDate: appointments.appointmentDate,
        type: appointments.type,
        status: appointments.status,
        notes: appointments.notes,
        queuePosition: appointments.queuePosition,
        estimatedDuration: appointments.estimatedDuration,
        actualStartTime: appointments.actualStartTime,
        actualEndTime: appointments.actualEndTime,
        createdAt: appointments.createdAt,
        updatedAt: appointments.updatedAt,
        doctor: doctors,
      })
      .from(appointments)
      .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
      .where(eq(appointments.doctorId, doctorId))
      .orderBy(asc(appointments.appointmentDate));

    return result;
  }

  async updateAppointmentStatus(id: string, status: string, actualTime?: Date): Promise<Appointment> {
    const updateData: any = { status, updatedAt: new Date() };
    
    if (status === 'in_progress' && actualTime) {
      updateData.actualStartTime = actualTime;
    } else if (status === 'completed' && actualTime) {
      updateData.actualEndTime = actualTime;
    }

    const [updatedAppointment] = await db
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();

    // Update queue positions for the same doctor and date
    const appointment = await this.getAppointmentsByDate(new Date(updatedAppointment.appointmentDate));
    if (appointment.length > 0) {
      await this.updateQueuePositions(updatedAppointment.doctorId, new Date(updatedAppointment.appointmentDate));
    }

    return updatedAppointment;
  }

  async getQueueByDoctorId(doctorId: string, date: Date): Promise<QueueItem[]> {
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);

    const appointmentList = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.appointmentDate, startOfDay),
          lte(appointments.appointmentDate, endOfDay),
          eq(appointments.status, "scheduled")
        )
      )
      .orderBy(asc(appointments.appointmentDate));

    return appointmentList.map((appt, index) => ({
      id: appt.id,
      patientName: appt.patientName || `${appt.patientSurname}, ****`,
      patientCip: appt.patientCip,
      appointmentTime: appt.appointmentDate,
      type: appt.type,
      position: index + 1,
      estimatedWaitTime: index * (appt.estimatedDuration || 30),
      status: appt.status,
    }));
  }

  async updateQueuePositions(doctorId: string, date: Date): Promise<void> {
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);

    const scheduledAppointments = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.appointmentDate, startOfDay),
          lte(appointments.appointmentDate, endOfDay),
          eq(appointments.status, "scheduled")
        )
      )
      .orderBy(asc(appointments.appointmentDate));

    // Update queue positions
    for (let i = 0; i < scheduledAppointments.length; i++) {
      await db
        .update(appointments)
        .set({ queuePosition: i + 1 })
        .where(eq(appointments.id, scheduledAppointments[i].id));
    }
  }

  async getNextAppointment(doctorId: string): Promise<AppointmentWithDoctor | undefined> {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);

    const result = await db
      .select({
        id: appointments.id,
        patientCip: appointments.patientCip,
        patientSurname: appointments.patientSurname,
        patientName: appointments.patientName,
        doctorId: appointments.doctorId,
        appointmentDate: appointments.appointmentDate,
        type: appointments.type,
        status: appointments.status,
        notes: appointments.notes,
        queuePosition: appointments.queuePosition,
        estimatedDuration: appointments.estimatedDuration,
        actualStartTime: appointments.actualStartTime,
        actualEndTime: appointments.actualEndTime,
        createdAt: appointments.createdAt,
        updatedAt: appointments.updatedAt,
        doctor: doctors,
      })
      .from(appointments)
      .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.appointmentDate, startOfDay),
          lte(appointments.appointmentDate, endOfDay),
          eq(appointments.status, "scheduled")
        )
      )
      .orderBy(asc(appointments.queuePosition))
      .limit(1);

    return result[0];
  }

  // Notification operations
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async getNotificationsByAppointment(appointmentId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.appointmentId, appointmentId))
      .orderBy(desc(notifications.createdAt));
  }
}

export const storage = new DatabaseStorage();
