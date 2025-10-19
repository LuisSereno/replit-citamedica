import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertAppointmentSchema, insertDoctorSchema } from "@shared/schema";
import { delayService } from "./delay-service";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User profile setup (for CIP registration)
  app.post('/api/auth/setup-profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { cip, surname, role, specialization } = req.body;

      // Check if CIP is already taken
      const existingUser = await storage.getUserByCip(cip);
      if (existingUser && existingUser.id !== userId) {
        return res.status(400).json({ message: "CIP number already registered" });
      }

      const updatedUser = await storage.upsertUser({
        id: userId,
        email: req.user.claims.email,
        firstName: req.user.claims.first_name,
        lastName: surname || req.user.claims.last_name, // Use provided surname as first name
        profileImageUrl: req.user.claims.profile_image_url,
        cip,
        role,
        specialization,
      });

      // If user is a doctor, create doctor profile
      if (role === 'doctor') {
        await storage.createDoctor({
          userId,
          name: `${updatedUser.firstName} ${updatedUser.lastName}`,
          specialization: specialization || 'General Medicine',
        });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error setting up profile:", error);
      res.status(500).json({ message: "Failed to setup profile" });
    }
  });

  // Doctor routes
  app.get('/api/doctors', isAuthenticated, async (req, res) => {
    try {
      const doctors = await storage.getAllDoctors();
      res.json(doctors);
    } catch (error) {
      console.error("Error fetching doctors:", error);
      res.status(500).json({ message: "Failed to fetch doctors" });
    }
  });

  // Appointment routes
  app.post('/api/appointments', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can create appointments" });
      }

      const validatedData = insertAppointmentSchema.parse(req.body);
      const appointment = await storage.createAppointment(validatedData);
      
      // Create notification
      await storage.createNotification({
        appointmentId: appointment.id,
        message: `Nueva cita programada para ${new Date(appointment.appointmentDate).toLocaleDateString('es-ES')}`,
        type: 'info',
      });

      res.json(appointment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid appointment data", errors: error.errors });
      }
      console.error("Error creating appointment:", error);
      res.status(500).json({ message: "Failed to create appointment" });
    }
  });

  app.get('/api/appointments/today', isAuthenticated, async (req, res) => {
    try {
      const today = new Date();
      const appointments = await storage.getAppointmentsByDate(today);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching today's appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.get('/api/appointments/patient/:cip', isAuthenticated, async (req, res) => {
    try {
      const { cip } = req.params;
      const appointments = await storage.getAppointmentsByPatientCip(cip);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching patient appointments:", error);
      res.status(500).json({ message: "Failed to fetch patient appointments" });
    }
  });

  app.get('/api/appointments/doctor/:doctorId', isAuthenticated, async (req, res) => {
    try {
      const { doctorId } = req.params;
      const appointments = await storage.getAppointmentsByDoctorId(doctorId);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching doctor appointments:", error);
      res.status(500).json({ message: "Failed to fetch doctor appointments" });
    }
  });

  // Queue management routes
  app.get('/api/queue/:doctorId', isAuthenticated, async (req, res) => {
    try {
      const { doctorId } = req.params;
      const today = new Date();
      const queue = await storage.getQueueByDoctorId(doctorId, today);
      res.json(queue);
    } catch (error) {
      console.error("Error fetching queue:", error);
      res.status(500).json({ message: "Failed to fetch queue" });
    }
  });

  app.post('/api/appointments/:id/advance', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user || user.role !== 'doctor') {
        return res.status(403).json({ message: "Only doctors can advance appointments" });
      }

      const { id } = req.params;
      const { status } = req.body;
      
      const updatedAppointment = await storage.updateAppointmentStatus(
        id, 
        status, 
        new Date()
      );

      // Create notification for status change
      await storage.createNotification({
        appointmentId: id,
        message: `Estado de cita actualizado a: ${status}`,
        type: status === 'completed' ? 'info' : 'warning',
      });

      res.json(updatedAppointment);
    } catch (error) {
      console.error("Error advancing appointment:", error);
      res.status(500).json({ message: "Failed to advance appointment" });
    }
  });

  app.get('/api/doctor/next-patient', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user || user.role !== 'doctor') {
        return res.status(403).json({ message: "Only doctors can access this endpoint" });
      }

      // Find doctor profile
      const doctors = await storage.getAllDoctors();
      const doctor = doctors.find(d => d.userId === user.id);
      
      if (!doctor) {
        return res.status(404).json({ message: "Doctor profile not found" });
      }

      const nextAppointment = await storage.getNextAppointment(doctor.id);
      res.json(nextAppointment);
    } catch (error) {
      console.error("Error fetching next patient:", error);
      res.status(500).json({ message: "Failed to fetch next patient" });
    }
  });

  // Notification routes
  app.get('/api/notifications/:appointmentId', isAuthenticated, async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const notifications = await storage.getNotificationsByAppointment(appointmentId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  // Delay calculation routes
  app.get('/api/delays/prediction/:appointmentId', isAuthenticated, async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const prediction = await delayService.predictDelay(appointmentId);
      res.json(prediction);
    } catch (error) {
      console.error("Error calculating delay prediction:", error);
      res.status(500).json({ message: "Failed to calculate delay prediction" });
    }
  });

  app.get('/api/delays/current/:appointmentId', isAuthenticated, async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const currentDelay = await delayService.calculateCurrentDelay(appointmentId);
      res.json({ appointmentId, currentDelay });
    } catch (error) {
      console.error("Error calculating current delay:", error);
      res.status(500).json({ message: "Failed to calculate current delay" });
    }
  });

  app.post('/api/delays/update-real-time', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user || (user.role !== 'admin' && user.role !== 'doctor')) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }

      await delayService.updateRealTimeDelays();
      res.json({ message: "Real-time delays updated successfully" });
    } catch (error) {
      console.error("Error updating real-time delays:", error);
      res.status(500).json({ message: "Failed to update real-time delays" });
    }
  });

  app.get('/api/delays/doctor-stats/:doctorId', isAuthenticated, async (req, res) => {
    try {
      const { doctorId } = req.params;
      const { days = '30' } = req.query;
      const stats = await delayService.getDoctorDelayStats(doctorId, parseInt(days as string));
      res.json(stats);
    } catch (error) {
      console.error("Error fetching doctor delay stats:", error);
      res.status(500).json({ message: "Failed to fetch doctor delay statistics" });
    }
  });

  app.post('/api/delays/record-analytics/:appointmentId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user || user.role !== 'doctor') {
        return res.status(403).json({ message: "Only doctors can record analytics" });
      }

      const { appointmentId } = req.params;
      await delayService.recordDelayAnalytics(appointmentId);
      res.json({ message: "Delay analytics recorded successfully" });
    } catch (error) {
      console.error("Error recording delay analytics:", error);
      res.status(500).json({ message: "Failed to record delay analytics" });
    }
  });

  // Enhanced queue endpoint with delay predictions
  app.get('/api/queue/:doctorId/with-delays', isAuthenticated, async (req, res) => {
    try {
      const { doctorId } = req.params;
      const today = new Date();
      const queue = await storage.getQueueByDoctorId(doctorId, today);
      
      // Add delay predictions to each queue item
      const queueWithDelays = await Promise.all(
        queue.map(async (item) => {
          const prediction = await delayService.predictDelay(item.id);
          return {
            ...item,
            currentDelay: prediction.currentDelay,
            predictedDelay: prediction.predictedDelay,
            delayReason: prediction.factors.join(', '),
            scheduledStartTime: new Date(item.appointmentTime)
          };
        })
      );

      res.json(queueWithDelays);
    } catch (error) {
      console.error("Error fetching queue with delays:", error);
      res.status(500).json({ message: "Failed to fetch queue with delay predictions" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
