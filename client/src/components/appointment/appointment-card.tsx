import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Users, Clock, CheckCircle, User, Stethoscope, CalendarPlus } from "lucide-react";
import type { AppointmentData } from "@/lib/types";

interface AppointmentCardProps {
  appointment: AppointmentData;
}

export default function AppointmentCard({ appointment }: AppointmentCardProps) {
  const appointmentDate = new Date(appointment.appointmentDate);
  const isToday = appointmentDate.toDateString() === new Date().toDateString();
  
  // Format date in Spanish format like SACYL
  const formatDate = (date: Date) => {
    const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 
                    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    
    const dayName = days[date.getDay()];
    const day = date.getDate().toString().padStart(2, '0');
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${dayName.charAt(0).toUpperCase() + dayName.slice(1)}, ${day} de ${month} de ${year}`;
  };
  
  return (
    <div className="space-y-4" data-testid="card-current-appointment">
      {/* Header with patient name and icon */}
      <div className="bg-blue-100 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 uppercase tracking-wide">
            {appointment.patientSurname}, {appointment.patientName || 'PACIENTE'}
          </h3>
          <div className="p-2 bg-blue-200 dark:bg-blue-800 rounded-full">
            <User className="h-5 w-5 text-blue-700 dark:text-blue-200" />
          </div>
        </div>
      </div>
      
      {/* Main appointment card with SACYL style */}
      <Card className="border-blue-200 dark:border-blue-800 shadow-lg" data-testid="appointment-details">
        <CardContent className="p-0">
          {/* Blue header with "CITA A DEMANDA" */}
          <div className="bg-blue-600 dark:bg-blue-700 text-white px-6 py-3 rounded-t-lg">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold uppercase tracking-wide">
                CITA A DEMANDA
              </h2>
              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                {appointment.status === 'scheduled' ? 'CONFIRMADA' :
                 appointment.status === 'in_progress' ? 'EN CURSO' :
                 appointment.status === 'completed' ? 'COMPLETADA' : 'CANCELADA'}
              </Badge>
            </div>
          </div>

          {/* Appointment details in white background */}
          <div className="bg-white dark:bg-gray-800 p-6 space-y-4">
            {/* Date and time */}
            <div className="flex items-center space-x-3">
              <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-gray-800 dark:text-gray-200" data-testid="text-appointment-time">
                {formatDate(appointmentDate)}
              </span>
            </div>
            
            {/* Time */}
            <div className="flex items-center space-x-3">
              <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {appointmentDate.toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
            
            {/* Consultation type */}
            <div className="flex items-center space-x-3">
              <Stethoscope className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {appointment.type === 'general' ? 'CONSULTA PRESENCIAL' : 
                 appointment.type === 'followup' ? 'CONSULTA SEGUIMIENTO' : 'CONSULTA URGENTE'}
              </span>
            </div>
            
            {/* Doctor info */}
            <div className="flex items-center space-x-3">
              <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <div>
                <span className="font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                  {appointment.doctor.name}
                </span>
                <div className="text-sm text-blue-500 dark:text-blue-300 uppercase">
                  {appointment.doctor.specialization}
                </div>
              </div>
            </div>
            
            {/* Queue position if available */}
            {appointment.queuePosition && (
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                      Posición en cola: <span className="font-bold text-lg" data-testid="text-queue-position">{appointment.queuePosition}º</span>
                    </span>
                  </div>
                  <div className="text-sm text-blue-600 dark:text-blue-400" data-testid="text-estimated-wait">
                    ~{(appointment.queuePosition || 1) * 15} min de espera
                  </div>
                </div>
              </div>
            )}
          </div>

        </CardContent>
      </Card>
      
      {/* Action button like SACYL */}
      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 text-lg uppercase tracking-wide" data-testid="button-add-calendar">
        <CalendarPlus className="h-5 w-5 mr-2" />
        AÑADIR CALENDARIO
      </Button>
      
      {appointment.notes && (
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <p className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">Notas adicionales:</p>
          <p className="text-sm text-blue-700 dark:text-blue-300">{appointment.notes}</p>
        </div>
      )}
    </div>
  );
}
