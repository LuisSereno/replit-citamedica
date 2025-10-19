import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import CreateAppointmentForm from "@/components/appointment/create-appointment-form";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarPlus, List, Users, BarChart3, Edit, Calendar, Clock } from "lucide-react";
import type { AppointmentData } from "@/lib/types";
import type { AppointmentWithDoctor } from "@shared/schema";

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();

  // Redirect if not admin
  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) {
      toast({
        title: "Unauthorized",
        description: "Access denied. Admin privileges required.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [user, isLoading, toast]);

  // Fetch today's appointments
  const { data: todayAppointments = [], isLoading: appointmentsLoading, error: appointmentsError } = useQuery<AppointmentWithDoctor[]>({
    queryKey: ["/api/appointments/today"],
    enabled: !!user && user.role === 'admin',
    refetchInterval: 30000,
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
        description: "Failed to load appointments. Please try again.",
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="status-completed">Completada</Badge>;
      case 'in_progress':
        return <Badge className="status-in-progress">En curso</Badge>;
      case 'scheduled':
        return <Badge className="status-scheduled">Programada</Badge>;
      case 'cancelled':
        return <Badge className="status-cancelled">Cancelada</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex bg-background">
        <Sidebar currentRole="admin" />
        
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar 
            title="Panel de Administración"
            subtitle="Gestiona citas médicas y pacientes"
            currentTime={new Date()}
            notificationCount={0}
          />

        <main className="flex-1 p-4 lg:p-6 bg-muted/30">
          <div className="space-y-6">
            {/* Create Appointment Form */}
            <Card className="border-border" data-testid="card-create-appointment">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <CalendarPlus className="h-6 w-6 text-primary" />
                  <h3 className="text-lg font-semibold text-foreground">Crear Nueva Cita</h3>
                </div>
                <CreateAppointmentForm />
              </CardContent>
            </Card>

            {/* Today's Appointments */}
            <Card className="border-border" data-testid="card-todays-appointments">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <List className="h-6 w-6 text-primary" />
                    <h3 className="text-lg font-semibold text-foreground">Citas de Hoy</h3>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {new Date().toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>

                {appointmentsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : todayAppointments.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No hay citas programadas para hoy</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Hora</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Paciente</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Médico</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Estado</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {todayAppointments.map((appointment) => (
                          <tr key={appointment.id} className="border-b border-border" data-testid={`row-appointment-${appointment.id}`}>
                            <td className="py-3 px-2 text-sm text-foreground font-medium">
                              {new Date(appointment.appointmentDate).toLocaleTimeString('es-ES', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </td>
                            <td className="py-3 px-2 text-sm text-foreground">
                              {appointment.patientName || appointment.patientSurname} (****{appointment.patientCip.slice(-4)})
                            </td>
                            <td className="py-3 px-2 text-sm text-foreground">
                              {appointment.doctor.name}
                            </td>
                            <td className="py-3 px-2">
                              {getStatusBadge(appointment.status)}
                            </td>
                            <td className="py-3 px-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-muted-foreground hover:text-foreground"
                                data-testid={`button-edit-${appointment.id}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <CalendarPlus className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Citas Hoy</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-appointments-today">
                        {todayAppointments.length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Clock className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Pendientes</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-pending-appointments">
                        {todayAppointments.filter((appt) => appt.status === 'scheduled').length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                      <Users className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Completadas</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-completed-appointments">
                        {todayAppointments.filter((appt) => appt.status === 'completed').length}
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
