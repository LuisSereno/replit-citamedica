import { db } from "./db";
import { appointments, delayAnalytics, doctors } from "@shared/schema";
import { eq, and, gte, lte, desc, avg } from "drizzle-orm";
import type { DelayPrediction, Appointment } from "@shared/schema";

export class DelayCalculationService {
  /**
   * Calculate current delay for an appointment
   */
  async calculateCurrentDelay(appointmentId: string): Promise<number> {
    const appointment = await db.select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!appointment[0]) return 0;

    const now = new Date();
    const scheduledTime = new Date(appointment[0].appointmentDate);
    
    // If appointment is in progress, calculate delay from actual start vs scheduled
    if (appointment[0].actualStartTime && appointment[0].status === 'in_progress') {
      const actualStart = new Date(appointment[0].actualStartTime);
      const delayMinutes = Math.max(0, Math.floor((actualStart.getTime() - scheduledTime.getTime()) / (1000 * 60)));
      return delayMinutes;
    }
    
    // If appointment is scheduled and past due, calculate current delay
    if (appointment[0].status === 'scheduled' && now > scheduledTime) {
      const delayMinutes = Math.floor((now.getTime() - scheduledTime.getTime()) / (1000 * 60));
      return Math.max(0, delayMinutes);
    }

    return 0;
  }

  /**
   * Predict delay for an appointment based on historical data and current conditions
   */
  async predictDelay(appointmentId: string): Promise<DelayPrediction> {
    const appointment = await db.select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!appointment[0]) {
      return {
        appointmentId,
        currentDelay: 0,
        predictedDelay: 0,
        estimatedStartTime: new Date(),
        confidenceLevel: 0,
        factors: ['No appointment found']
      };
    }

    const appt = appointment[0];
    const scheduledDate = new Date(appt.appointmentDate);
    const dayOfWeek = scheduledDate.getDay();
    const hourOfDay = scheduledDate.getHours();

    // Get historical delay data for this doctor, appointment type, and time pattern
    const historicalData = await db.select({
      avgDelay: avg(delayAnalytics.delayMinutes),
      avgDuration: avg(delayAnalytics.actualDuration)
    })
    .from(delayAnalytics)
    .where(
      and(
        eq(delayAnalytics.doctorId, appt.doctorId),
        eq(delayAnalytics.appointmentType, appt.type),
        eq(delayAnalytics.dayOfWeek, dayOfWeek),
        gte(delayAnalytics.hourOfDay, hourOfDay - 1),
        lte(delayAnalytics.hourOfDay, hourOfDay + 1)
      )
    );

    // Get current queue status
    const queueAhead = await this.getQueueAhead(appointmentId);
    const currentDelay = await this.calculateCurrentDelay(appointmentId);

    // Base prediction factors
    let predictedDelay = currentDelay;
    const factors: string[] = [];
    let confidenceLevel = 50;

    // Historical data factor
    const historicalAvgDelay = Number(historicalData[0]?.avgDelay) || 0;
    if (historicalAvgDelay > 0) {
      predictedDelay += Math.floor(historicalAvgDelay * 0.7); // Weight historical data at 70%
      factors.push(`Patrón histórico: +${Math.floor(historicalAvgDelay)}min`);
      confidenceLevel += 20;
    }

    // Queue congestion factor
    if (queueAhead.length > 0) {
      const queueDelay = this.calculateQueueDelay(queueAhead);
      predictedDelay += queueDelay;
      factors.push(`Cola actual: +${queueDelay}min`);
      confidenceLevel += 15;
    }

    // Time of day factor
    const timeFactors = this.getTimeOfDayFactors(hourOfDay, dayOfWeek);
    predictedDelay += timeFactors.delayAdjustment;
    if (timeFactors.delayAdjustment !== 0) {
      factors.push(timeFactors.reason);
      confidenceLevel += 10;
    }

    // Emergency/urgency factor
    const emergencyFactor = await this.getEmergencyFactor(appt.doctorId);
    predictedDelay += emergencyFactor.delayMinutes;
    if (emergencyFactor.delayMinutes > 0) {
      factors.push(emergencyFactor.reason);
      confidenceLevel += emergencyFactor.confidence;
    }

    // Calculate estimated start time
    const estimatedStartTime = new Date(scheduledDate.getTime() + predictedDelay * 60000);

    return {
      appointmentId,
      currentDelay,
      predictedDelay: Math.max(0, predictedDelay),
      estimatedStartTime,
      confidenceLevel: Math.min(100, confidenceLevel),
      factors
    };
  }

  /**
   * Get appointments ahead in queue
   */
  private async getQueueAhead(appointmentId: string): Promise<Appointment[]> {
    const appointment = await db.select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!appointment[0]) return [];

    const appt = appointment[0];
    
    return await db.select()
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, appt.doctorId),
          eq(appointments.status, 'scheduled'),
          lte(appointments.appointmentDate, appt.appointmentDate)
        )
      )
      .orderBy(appointments.appointmentDate);
  }

  /**
   * Calculate delay based on queue ahead
   */
  private calculateQueueDelay(queueAhead: Appointment[]): number {
    let totalDelay = 0;
    
    for (const appt of queueAhead) {
      // Add estimated duration for each appointment ahead
      totalDelay += appt.estimatedDuration || 30;
      
      // Add buffer time between appointments
      totalDelay += 5;
    }

    return Math.floor(totalDelay * 0.8); // Apply 80% factor for optimization
  }

  /**
   * Get time-based delay factors
   */
  private getTimeOfDayFactors(hour: number, dayOfWeek: number): { delayAdjustment: number, reason: string } {
    // Monday morning rush
    if (dayOfWeek === 1 && hour >= 8 && hour <= 10) {
      return { delayAdjustment: 15, reason: 'Lunes en la mañana: +15min' };
    }

    // Lunch time congestion
    if (hour >= 13 && hour <= 15) {
      return { delayAdjustment: 10, reason: 'Hora de almuerzo: +10min' };
    }

    // Friday afternoon optimization
    if (dayOfWeek === 5 && hour >= 15) {
      return { delayAdjustment: -5, reason: 'Viernes tarde: -5min' };
    }

    // Early morning efficiency
    if (hour >= 7 && hour <= 9) {
      return { delayAdjustment: -10, reason: 'Primera hora: -10min' };
    }

    return { delayAdjustment: 0, reason: '' };
  }

  /**
   * Check for emergency or urgent cases affecting schedule
   */
  private async getEmergencyFactor(doctorId: string): Promise<{ delayMinutes: number, reason: string, confidence: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // Check for urgent appointments today
    const urgentCount = await db.select()
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          eq(appointments.type, 'urgent'),
          gte(appointments.appointmentDate, today),
          lte(appointments.appointmentDate, tomorrow),
          eq(appointments.status, 'scheduled')
        )
      );

    if (urgentCount.length > 0) {
      const delayMinutes = urgentCount.length * 20; // 20 min delay per urgent case
      return {
        delayMinutes,
        reason: `${urgentCount.length} caso(s) urgente(s): +${delayMinutes}min`,
        confidence: 25
      };
    }

    return { delayMinutes: 0, reason: '', confidence: 0 };
  }

  /**
   * Update delay analytics after appointment completion
   */
  async recordDelayAnalytics(appointmentId: string): Promise<void> {
    const appointment = await db.select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!appointment[0] || !appointment[0].actualStartTime || !appointment[0].actualEndTime) {
      return;
    }

    const appt = appointment[0];
    const scheduledTime = new Date(appt.appointmentDate);
    const actualStart = new Date(appt.actualStartTime!);
    const actualEnd = new Date(appt.actualEndTime!);

    const delayMinutes = Math.max(0, Math.floor((actualStart.getTime() - scheduledTime.getTime()) / (1000 * 60)));
    const actualDuration = Math.floor((actualEnd.getTime() - actualStart.getTime()) / (1000 * 60));

    await db.insert(delayAnalytics).values({
      doctorId: appt.doctorId,
      appointmentType: appt.type,
      dayOfWeek: scheduledTime.getDay(),
      hourOfDay: scheduledTime.getHours(),
      scheduledDuration: appt.estimatedDuration || 30,
      actualDuration,
      delayMinutes,
      delayReason: appt.delayReason || null
    });
  }

  /**
   * Update real-time delays for all scheduled appointments
   */
  async updateRealTimeDelays(): Promise<void> {
    const scheduledAppointments = await db.select()
      .from(appointments)
      .where(eq(appointments.status, 'scheduled'));

    for (const appointment of scheduledAppointments) {
      const currentDelay = await this.calculateCurrentDelay(appointment.id);
      const prediction = await this.predictDelay(appointment.id);

      await db.update(appointments)
        .set({
          currentDelay,
          predictedDelay: prediction.predictedDelay,
          updatedAt: new Date()
        })
        .where(eq(appointments.id, appointment.id));
    }
  }

  /**
   * Get delay statistics for a doctor
   */
  async getDoctorDelayStats(doctorId: string, days: number = 30): Promise<{
    averageDelay: number;
    totalAppointments: number;
    onTimePercentage: number;
    commonDelayReasons: Array<{ reason: string; count: number }>;
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const stats = await db.select({
      avgDelay: avg(delayAnalytics.delayMinutes),
      count: delayAnalytics.patientCount
    })
    .from(delayAnalytics)
    .where(
      and(
        eq(delayAnalytics.doctorId, doctorId),
        gte(delayAnalytics.createdAt, cutoffDate)
      )
    );

    const delayReasons = await db.select({
      reason: delayAnalytics.delayReason,
      count: delayAnalytics.patientCount
    })
    .from(delayAnalytics)
    .where(
      and(
        eq(delayAnalytics.doctorId, doctorId),
        gte(delayAnalytics.createdAt, cutoffDate)
      )
    )
    .orderBy(desc(delayAnalytics.patientCount));

    const totalAppointments = stats.reduce((sum, stat) => sum + (Number(stat.count) || 0), 0);
    const averageDelay = Number(stats[0]?.avgDelay) || 0;
    const onTimeAppointments = await db.select()
      .from(delayAnalytics)
      .where(
        and(
          eq(delayAnalytics.doctorId, doctorId),
          gte(delayAnalytics.createdAt, cutoffDate),
          lte(delayAnalytics.delayMinutes, 5) // Consider <=5 min as "on time"
        )
      );

    const onTimePercentage = totalAppointments > 0 
      ? Math.round((onTimeAppointments.length / totalAppointments) * 100)
      : 100;

    const commonDelayReasons = delayReasons
      .filter(r => r.reason)
      .map(r => ({ reason: r.reason!, count: Number(r.count) || 0 }))
      .slice(0, 5);

    return {
      averageDelay,
      totalAppointments,
      onTimePercentage,
      commonDelayReasons
    };
  }
}

export const delayService = new DelayCalculationService();