export interface UserProfile {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  cip?: string;
  role: 'patient' | 'admin' | 'doctor';
  specialization?: string;
}

export interface AppointmentData {
  id: string;
  patientCip: string;
  patientSurname: string;
  patientName?: string;
  doctorId: string;
  appointmentDate: Date;
  type: 'general' | 'followup' | 'urgent';
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  queuePosition?: number;
  estimatedDuration: number;
  actualStartTime?: Date;
  actualEndTime?: Date;
  doctor: {
    id: string;
    name: string;
    specialization: string;
  };
}

export interface QueueData {
  id: string;
  patientName?: string;
  patientCip: string;
  appointmentTime: Date;
  type: string;
  position: number;
  estimatedWaitTime: number;
  status: string;
}

export interface NotificationData {
  id: string;
  appointmentId: string;
  message: string;
  type: 'info' | 'warning' | 'urgent';
  isRead: boolean;
  createdAt: Date;
}

export interface DoctorData {
  id: string;
  userId: string;
  name: string;
  specialization: string;
  isActive: boolean;
}
