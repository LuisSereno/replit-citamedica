import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import QueueWithDelays from "@/components/delay/queue-with-delays";
import { useDelayUpdates } from "@/hooks/useDelayUpdates";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, Calendar, UserX, Check, Pause, RefreshCw, Clock, Users, BarChart3, Bell } from "lucide-react";
import type { AppointmentData, QueueData } from "@/lib/types";
import type { AppointmentWithDoctor } from "@shared/schema";

export default function DoctorDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [currentPatientElapsed, setCurrentPatientElapsed] = useState("00:00");

  // Redirect if not doctor
  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'doctor')) {
      toast({
        title: "Unauthorized", 
        description: "Access denied. Doctor privileges required.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [user, isLoading, toast]);

  // Fetch next patient
  const { data: nextPatient, isLoading: nextPatientLoading, error: nextPatientError } = useQuery<AppointmentWithDoctor>({
    queryKey: ["/api/doctor/next-patient"],
    enabled: !!user && user.role === 'doctor',
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch doctor's appointments for today
  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery<AppointmentWithDoctor[]>({
    queryKey: ["/api/appointments/today"],
    enabled: !!user && user.role === 'doctor',
    refetchInterval: 30000,
  });

  // Fetch all doctors to get current doctor's info
  const { data: doctors = [] } = useQuery({
    queryKey: ["/api/doctors"],
    enabled: !!user && user.role === 'doctor',
  });

  // Get current doctor
  const doctor = doctors.find((d: any) => d.userId === user?.id);

  // Enable real-time delay updates for doctor dashboard
  const { isUpdating, refreshDelays } = useDelayUpdates({
    enabled: !!doctor && user?.role === 'doctor',
    interval: 60000, // Update every minute
    doctorId: doctor?.id
  });

  // Complete consultation mutation
  const completeConsultationMutation = useMutation({
    mutationFn: async (appointmentId: string) => {
      await apiRequest("POST", `/api/appointments/${appointmentId}/advance`, {
        status: "completed"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctor/next-patient"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/today"] });
      toast({
        title: "Consulta finalizada",
        description: "La consulta ha sido completada exitosamente.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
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
        description: "Failed to complete consultation. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Start consultation mutation
  const startConsultationMutation = useMutation({
    mutationFn: async (appointmentId: string) => {
      await apiRequest("POST", `/api/appointments/${appointmentId}/advance`, {
        status: "in_progress"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctor/next-patient"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/today"] });
      toast({
        title: "Consulta iniciada",
        description: "La consulta ha sido iniciada.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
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
        description: "Failed to start consultation. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle query errors
  useEffect(() => {
    if (nextPatientError) {
      if (isUnauthorizedError(nextPatientError as Error)) {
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
    }
  }, [nextPatientError, toast]);

  // Update elapsed time for current patient
  useEffect(() => {
    if (nextPatient?.actualStartTime) {
      const timer = setInterval(() => {
        const elapsed = Date.now() - new Date(nextPatient.actualStartTime!).getTime();
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        setCurrentPatientElapsed(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [nextPatient]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Calculate stats
  const completedToday = appointments.filter((appt) => appt.status === 'completed').length;
  const waitingCount = appointments.filter((appt) => appt.status === 'scheduled').length;
  const avgTime = completedToday > 0 ? Math.round(
    appointments
      .filter((appt) => appt.status === 'completed' && appt.actualStartTime && appt.actualEndTime)
      .reduce((acc: number, appt) => {
        const duration = new Date(appt.actualEndTime!).getTime() - new Date(appt.actualStartTime!).getTime();
        return acc + duration;
      }, 0) / completedToday / 60000
  ) : 0;

  // Mock waiting queue (in real app would come from queue API)
  const waitingQueue: QueueData[] = appointments
    .filter((appt) => appt.status === 'scheduled')
    .slice(0, 3)
    .map((appt, index: number) => ({
      id: appt.id,
      patientName: appt.patientName || `${appt.patientSurname}, ****`,
      patientCip: appt.patientCip,
      appointmentTime: new Date(appt.appointmentDate),
      type: appt.type,
      position: index + 1,
      estimatedWaitTime: index * 20,
      status: appt.status
    }));

  return (
    <SidebarProvider>
      <div className="min-h-screen flex bg-background">
        <Sidebar currentRole="doctor" />
        
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar 
            title="Panel Médico"
            subtitle="Gestiona tu cola de pacientes y consultas"
            currentTime={new Date()}
            notificationCount={0}
          />

        <main className="flex-1 p-4 lg:p-6 bg-muted/30">
          <div className="space-y-6">
            {/* Current Patient */}
            <Card className="border-border" data-testid="card-current-patient">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <ClipboardList className="h-6 w-6 text-primary" />
                    <h3 className="text-lg font-semibold text-foreground">Paciente Actual</h3>
                  </div>
                  <div className="flex items-center space-x-3">
                    {nextPatient?.actualStartTime && (
                      <span className="text-sm text-muted-foreground">
                        Consulta iniciada: {new Date(nextPatient.actualStartTime).toLocaleTimeString('es-ES', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={refreshDelays}
                      disabled={isUpdating}
                      className="flex items-center space-x-2"
                      data-testid="button-refresh-delays"
                    >
                      <RefreshCw className={`h-4 w-4 ${isUpdating ? 'animate-spin' : ''}`} />
                      <span>Actualizar Retrasos</span>
                    </Button>
                  </div>
                </div>

                {nextPatient ? (
                  <>
                    <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-foreground" data-testid="text-current-patient-name">
                            {nextPatient.patientName || nextPatient.patientSurname}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            CIP: ****{nextPatient.patientCip.slice(-4)} | Hora programada: {new Date(nextPatient.appointmentDate).toLocaleTimeString('es-ES', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Tipo: {nextPatient.type === 'general' ? 'Consulta General' : 
                                   nextPatient.type === 'followup' ? 'Seguimiento' : 'Urgente'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-foreground">
                            {nextPatient.status === 'in_progress' ? 'Tiempo transcurrido' : 'En espera'}
                          </p>
                          <p className="text-2xl font-bold text-primary" data-testid="text-elapsed-time">
                            {nextPatient.status === 'in_progress' ? currentPatientElapsed : '--:--'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex space-x-3">
                      {nextPatient.status === 'scheduled' ? (
                        <Button
                          className="flex-1 bg-green-600 text-white hover:bg-green-700"
                          onClick={() => startConsultationMutation.mutate(nextPatient.id)}
                          disabled={startConsultationMutation.isPending}
                          data-testid="button-start-consultation"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Iniciar Consulta
                        </Button>
                      ) : (
                        <Button
                          className="flex-1 bg-green-600 text-white hover:bg-green-700"
                          onClick={() => completeConsultationMutation.mutate(nextPatient.id)}
                          disabled={completeConsultationMutation.isPending}
                          data-testid="button-complete-consultation"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Finalizar Consulta
                        </Button>
                      )}
                      
                      <Button
                        variant="outline"
                        className="bg-amber-600 text-white border-amber-600 hover:bg-amber-700"
                        disabled
                        data-testid="button-pause-consultation"
                      >
                        <Pause className="h-4 w-4 mr-2" />
                        Pausar
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <UserX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No hay pacientes en cola</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Enhanced Queue Management with Delay Predictions */}
            {doctor && (
              <QueueWithDelays
                doctorId={doctor.id}
                showActions={true}
                onStartConsultation={(appointmentId) => startConsultationMutation.mutate(appointmentId)}
                onCompleteConsultation={(appointmentId) => completeConsultationMutation.mutate(appointmentId)}
              />
            )}

            {/* Daily Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Check className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Atendidos hoy</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-completed-today">
                        {completedToday}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                      <Clock className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">En espera</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-waiting-count">
                        {waitingCount}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <BarChart3 className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Tiempo promedio</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-average-time">
                        {avgTime > 0 ? `${avgTime}min` : '--'}
                      </p>
                    </div>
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
