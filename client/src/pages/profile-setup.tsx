import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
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
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarCheck, User, Stethoscope, Shield } from "lucide-react";

const profileSetupSchema = z.object({
  cip: z.string().min(6, "CIP debe tener al menos 6 caracteres"),
  surname: z.string().min(2, "El primer apellido es obligatorio"),
  role: z.enum(["patient", "admin", "doctor"], {
    required_error: "Selecciona un rol"
  }),
  specialization: z.string().optional(),
});

type ProfileSetupData = z.infer<typeof profileSetupSchema>;

export default function ProfileSetup() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [isSetupComplete, setIsSetupComplete] = useState(false);

  const form = useForm<ProfileSetupData>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      cip: "",
      surname: "",
      role: "patient",
      specialization: "",
    },
  });

  const selectedRole = form.watch("role");

  // Redirect if already has profile setup
  useEffect(() => {
    if (!isLoading && user?.cip && user?.role) {
      setIsSetupComplete(true);
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    }
  }, [user, isLoading]);

  const setupProfileMutation = useMutation({
    mutationFn: async (data: ProfileSetupData) => {
      await apiRequest("POST", "/api/auth/setup-profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Perfil configurado",
        description: "Tu perfil ha sido configurado exitosamente. Redirigiendo...",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "No autorizado",
          description: "Sesión expirada. Inicia sesión nuevamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "No se pudo configurar el perfil. Intenta nuevamente.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileSetupData) => {
    setupProfileMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isSetupComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md border-border">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CalendarCheck className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              ¡Perfil ya configurado!
            </h2>
            <p className="text-muted-foreground">
              Redirigiendo al panel de control...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <CalendarCheck className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">MediCitas</h1>
              <p className="text-sm text-muted-foreground">Configuración de Perfil</p>
            </div>
          </div>
        </div>
      </header>

      {/* Setup Form */}
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Configura tu Perfil
            </h2>
            <p className="text-lg text-muted-foreground">
              Para acceder al sistema, necesitamos tu número CIP/CIPA, primer apellido y tu rol en el sistema médico.
            </p>
          </div>

          <Card className="border-border">
            <CardContent className="p-8">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" data-testid="form-profile-setup">
                  <FormField
                    control={form.control}
                    name="cip"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Número CIP/CIPA</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ej: 123456789"
                            {...field}
                            data-testid="input-cip"
                          />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Tu número de identificación profesional médica
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="surname"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primer Apellido</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ej: García"
                            {...field}
                            data-testid="input-surname"
                          />
                        </FormControl>
                        <p className="text-sm text-muted-foreground">
                          Tu primer apellido para la identificación en el sistema
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rol en el Sistema</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-role">
                              <SelectValue placeholder="Selecciona tu rol..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="patient">
                              <div className="flex items-center space-x-2">
                                <User className="h-4 w-4" />
                                <span>Paciente</span>
                              </div>
                            </SelectItem>
                            <SelectItem value="doctor">
                              <div className="flex items-center space-x-2">
                                <Stethoscope className="h-4 w-4" />
                                <span>Médico</span>
                              </div>
                            </SelectItem>
                            <SelectItem value="admin">
                              <div className="flex items-center space-x-2">
                                <Shield className="h-4 w-4" />
                                <span>Administrador</span>
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {selectedRole === "doctor" && (
                    <FormField
                      control={form.control}
                      name="specialization"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Especialización</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-specialization">
                                <SelectValue placeholder="Selecciona tu especialización..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Medicina General">Medicina General</SelectItem>
                              <SelectItem value="Cardiología">Cardiología</SelectItem>
                              <SelectItem value="Neurología">Neurología</SelectItem>
                              <SelectItem value="Pediatría">Pediatría</SelectItem>
                              <SelectItem value="Ginecología">Ginecología</SelectItem>
                              <SelectItem value="Traumatología">Traumatología</SelectItem>
                              <SelectItem value="Oftalmología">Oftalmología</SelectItem>
                              <SelectItem value="Dermatología">Dermatología</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  
                  <Button
                    type="submit"
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    disabled={setupProfileMutation.isPending}
                    data-testid="button-submit-profile"
                  >
                    {setupProfileMutation.isPending ? "Configurando..." : "Configurar Perfil"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}