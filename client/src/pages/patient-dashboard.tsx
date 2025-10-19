import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import AppointmentCard from "@/components/appointment/appointment-card";
import AppointmentDetails from "@/components/appointment/appointment-details";
import QueueDisplay from "@/components/appointment/queue-display";
import DelayIndicator from "@/components/delay/delay-indicator";
import { useDelayUpdates } from "@/hooks/useDelayUpdates";
import { CalendarCheck, Clock, Users, Calendar, X } from "lucide-react";
import type { AppointmentData, QueueData, NotificationData } from "@/lib/types";
import type { AppointmentWithDoctor, DelayPrediction } from "@shared/schema";

export default function PatientDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, isLoading, toast]);

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch patient's appointments
  const { data: appointments = [], isLoading: appointmentsLoading, error: appointmentsError } = useQuery<AppointmentWithDoctor[]>({
    queryKey: ["/api/appointments/patient", user?.cip],
    enabled: !!user?.cip,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Get next scheduled appointment
  const nextAppointment = appointments.find(
    (appointment) => appointment.status === "scheduled" || appointment.status === "in_progress"
  );

  // Fetch delay prediction for next appointment
  const { data: delayPrediction } = useQuery<DelayPrediction>({
    queryKey: ["/api/delays/prediction", nextAppointment?.id],
    enabled: !!nextAppointment?.id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Enable real-time delay updates for patient
  useDelayUpdates({
    enabled: !!nextAppointment && user?.role === 'patient',
    interval: 90000, // Update every 1.5 minutes for patients
  });

  // Handle query errors
  useEffect(() => {
    if (appointmentsError) {
      if (isUnauthorizedError(appointmentsError as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to load your appointments. Please try again.",
        variant: "destructive",
      });
    }
  }, [appointmentsError, toast]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }


  // Mock queue data (in real app would come from API)
  const queueData: QueueData[] = nextAppointment ? [
    {
      id: "1",
      patientName: "Paciente Actual",
      patientCip: "****1234",
      appointmentTime: new Date(),
      type: "general",
      position: 0,
      estimatedWaitTime: 0,
      status: "in_progress"
    },
    {
      id: "2", 
      patientName: "Siguiente paciente",
      patientCip: "****5678",
      appointmentTime: new Date(),
      type: "general", 
      position: 1,
      estimatedWaitTime: 15,
      status: "scheduled"
    },
    {
      id: "3",
      patientName: "Tu turno",
      patientCip: user.cip || "****0000",
      appointmentTime: new Date(nextAppointment.appointmentDate),
      type: nextAppointment.type,
      position: nextAppointment.queuePosition || 2,
      estimatedWaitTime: (nextAppointment.queuePosition || 2) * 15,
      status: "scheduled"
    }
  ] : [];

  // Mock notifications
  const notifications: NotificationData[] = [
    {
      id: "1",
      appointmentId: nextAppointment?.id || "",
      message: "Tu posición ha cambiado. Ahora eres el 3º en cola.",
      type: "info",
      isRead: false,
      createdAt: new Date(Date.now() - 2 * 60 * 1000)
    },
    {
      id: "2",
      appointmentId: nextAppointment?.id || "",
      message: "Se detecta un retraso de 15 minutos en la consulta.",
      type: "warning",
      isRead: false,
      createdAt: new Date(Date.now() - 8 * 60 * 1000)
    }
  ];

  return (
    <SidebarProvider>
      <div className="min-h-screen flex bg-background">
        <Sidebar currentRole="patient" />
        
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar 
            title="Panel de Paciente"
            subtitle="Consulta el estado de tu cita médica"
            currentTime={currentTime}
            notificationCount={notifications.filter(n => !n.isRead).length}
          />

        <main className="flex-1 p-4 lg:p-6 bg-gray-50 dark:bg-gray-900">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left column - Appointment Details */}
            <div className="space-y-6">
              {nextAppointment ? (
                <>
                  <AppointmentCard appointment={nextAppointment as AppointmentData} />
                  <AppointmentDetails 
                    appointment={nextAppointment as AppointmentData}
                    patientName={user.firstName || 'MARCOS'}
                  />
                  
                  {/* Delay Prediction Display */}
                  {delayPrediction && (
                    <Card className="border-border" data-testid="card-delay-prediction">
                      <CardContent className="p-6">
                        <div className="flex items-center space-x-3 mb-4">
                          <Clock className="h-6 w-6 text-primary" />
                          <h3 className="text-lg font-semibold text-foreground">Predicción de Retrasos</h3>
                        </div>
                        <DelayIndicator
                          currentDelay={delayPrediction.currentDelay}
                          predictedDelay={delayPrediction.predictedDelay}
                          delayReason={delayPrediction.factors?.join(', ')}
                          estimatedStartTime={delayPrediction.estimatedStartTime}
                          confidenceLevel={delayPrediction.confidenceLevel}
                          factors={delayPrediction.factors}
                        />
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <Card className="border-border" data-testid="card-no-appointments">
                  <CardContent className="p-6 text-center">
                    <CalendarCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      No tienes citas programadas
                    </h3>
                    <p className="text-muted-foreground">
                      Contacta con la administración para programar una nueva cita.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
            
            {/* Right column - Queue and Notifications */}
            <div className="space-y-6">

              {/* Queue Display */}
              {nextAppointment && (
                <QueueDisplay 
                  queueItems={queueData}
                  userCip={user.cip || ""}
                />
              )}

              {/* Notifications Panel */}
              <Card className="border-blue-200 dark:border-blue-800" data-testid="card-notifications">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
                    Notificaciones Recientes
                  </h3>
                  
                  <div className="space-y-3">
                    {notifications.length > 0 ? (
                      notifications.map((notification) => (
                        <div 
                          key={notification.id}
                          className={`flex items-start space-x-3 p-3 rounded-lg border ${
                            notification.type === 'info' 
                              ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800' 
                              : notification.type === 'warning'
                              ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800'
                              : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
                          }`}
                          data-testid={`notification-${notification.id}`}
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            notification.type === 'info'
                              ? 'bg-blue-500'
                              : notification.type === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                          }`}>
                            {notification.type === 'info' && (
                              <i className="fas fa-info text-white text-sm"></i>
                            )}
                            {notification.type === 'warning' && (
                              <i className="fas fa-exclamation-triangle text-white text-sm"></i>
                            )}
                            {notification.type === 'urgent' && (
                              <i className="fas fa-exclamation text-white text-sm"></i>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className={`text-sm font-medium ${
                              notification.type === 'info'
                                ? 'text-blue-900 dark:text-blue-100'
                                : notification.type === 'warning'
                                ? 'text-amber-900 dark:text-amber-100'
                                : 'text-red-900 dark:text-red-100'
                            }`}>
                              {notification.message}
                            </p>
                            <span className={`text-xs mt-1 block ${
                              notification.type === 'info'
                                ? 'text-blue-600 dark:text-blue-400'
                                : notification.type === 'warning'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}>
                              Hace {Math.floor((Date.now() - notification.createdAt.getTime()) / (60 * 1000))} minutos
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center py-4">
                        No hay notificaciones recientes
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
