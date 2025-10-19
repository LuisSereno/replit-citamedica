import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Building, Phone, Calendar } from "lucide-react";
import type { AppointmentData } from "@/lib/types";

interface AppointmentDetailsProps {
  appointment: AppointmentData;
  patientName: string;
}

export default function AppointmentDetails({ appointment, patientName }: AppointmentDetailsProps) {
  return (
    <div className="space-y-4">
      {/* Patient and center information */}
      <Card className="border-blue-200 dark:border-blue-800" data-testid="card-patient-info">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
            Datos del usuario
          </h3>
          
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Nombre</span>
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 uppercase">
                {appointment.patientSurname}, {appointment.patientName || patientName}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical center information */}
      <Card className="border-blue-200 dark:border-blue-800" data-testid="card-center-info">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
            Datos del centro
          </h3>
          
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Centro</span>
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                C.S. MIGUEL ARMIJO
              </span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Sala</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                SALA NO ESPECIFICADA
              </span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Dirección</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                CALLE ARAPILES 25<br />
                SALAMANCA
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Location button */}
      <Button 
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 text-lg flex items-center justify-center space-x-2"
        data-testid="button-view-location"
      >
        <MapPin className="h-5 w-5" />
        <span>VER UBICACIÓN</span>
      </Button>

      {/* Additional action buttons */}
      <div className="grid grid-cols-1 gap-3">
        <Button 
          variant="outline"
          className="w-full border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-semibold py-3"
          data-testid="button-other-appointments"
        >
          CONSULTAR OTRAS CITAS
        </Button>
        
        <Button 
          variant="outline"
          className="w-full border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-semibold py-3"
          data-testid="button-request-appointment"
        >
          PEDIR CITA
        </Button>
        
        <Button 
          variant="outline"
          className="w-full border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-semibold py-3"
          data-testid="button-contact-center"
        >
          CONTACTO CENTRO DE SALUD
        </Button>
        
        <Button 
          variant="outline"
          className="w-full border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-semibold py-3"
          data-testid="button-last-consultation"
        >
          JUSTIFICANTE ÚLTIMA CONSULTA
        </Button>
      </div>
    </div>
  );
}