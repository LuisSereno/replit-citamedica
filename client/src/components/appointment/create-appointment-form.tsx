import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { insertAppointmentSchema } from "@shared/schema";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DoctorData } from "@/lib/types";

const appointmentFormSchema = insertAppointmentSchema.extend({
  appointmentDate: z.string().min(1, "Fecha es requerida"),
  appointmentTime: z.string().min(1, "Hora es requerida"),
});

type AppointmentFormData = z.infer<typeof appointmentFormSchema>;

export default function CreateAppointmentForm() {
  const { toast } = useToast();

  // Fetch available doctors
  const { data: doctors = [], isLoading: doctorsLoading } = useQuery<DoctorData[]>({
    queryKey: ["/api/doctors"],
  });

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: {
      patientCip: "",
      patientSurname: "",
      patientName: "",
      doctorId: "",
      type: "general",
      notes: "",
      appointmentDate: "",
      appointmentTime: "",
    },
  });

  const createAppointmentMutation = useMutation({
    mutationFn: async (data: AppointmentFormData) => {
      // Combine date and time
      const appointmentDateTime = new Date(`${data.appointmentDate}T${data.appointmentTime}`);
      
      const appointmentData = {
        ...data,
        appointmentDate: appointmentDateTime,
      };

      // Remove the separate time field
      const { appointmentTime, ...finalData } = appointmentData;
      
      await apiRequest("POST", "/api/appointments", finalData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/today"] });
      form.reset();
      toast({
        title: "Cita creada",
        description: "La cita ha sido creada exitosamente.",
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
        description: "Failed to create appointment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AppointmentFormData) => {
    createAppointmentMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-create-appointment">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="patientCip"
            render={({ field }) => (
              <FormItem>
                <FormLabel>CIP/CIPA del Paciente</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ej: 123456789"
                    {...field}
                    data-testid="input-patient-cip"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="patientSurname"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primer Apellido</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ej: García"
                    {...field}
                    data-testid="input-patient-surname"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="patientName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre Completo (opcional)</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ej: Juan García López"
                    {...field}
                    value={field.value || ""}
                    data-testid="input-patient-name"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="doctorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Médico</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-doctor">
                      <SelectValue placeholder="Seleccionar médico..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {doctorsLoading ? (
                      <SelectItem value="loading" disabled>Cargando médicos...</SelectItem>
                    ) : doctors.length === 0 ? (
                      <SelectItem value="no-doctors" disabled>No hay médicos disponibles</SelectItem>
                    ) : (
                      doctors.map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          {doctor.name} - {doctor.specialization}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="appointmentDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Fecha</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    {...field}
                    data-testid="input-appointment-date"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="appointmentTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hora</FormLabel>
                <FormControl>
                  <Input
                    type="time"
                    {...field}
                    data-testid="input-appointment-time"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tipo de Consulta</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-appointment-type">
                      <SelectValue placeholder="Seleccionar tipo..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="general">Consulta General</SelectItem>
                    <SelectItem value="followup">Seguimiento</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notas Adicionales</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Información adicional sobre la cita..."
                  rows={3}
                  {...field}
                  value={field.value || ""}
                  data-testid="textarea-notes"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex justify-end space-x-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => form.reset()}
            data-testid="button-cancel-form"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={createAppointmentMutation.isPending}
            data-testid="button-submit-appointment"
          >
            {createAppointmentMutation.isPending ? "Creando..." : "Crear Cita"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
