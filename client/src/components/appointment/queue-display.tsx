import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import type { QueueData } from "@/lib/types";

interface QueueDisplayProps {
  queueItems: QueueData[];
  userCip: string;
}

export default function QueueDisplay({ queueItems, userCip }: QueueDisplayProps) {
  return (
    <Card className="border-border" data-testid="card-queue-display">
      <CardContent className="p-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-foreground">Estado de la cola</h4>
            <span className="text-sm text-muted-foreground">Actualizado hace 2 min</span>
          </div>
          
          <div className="space-y-2">
            {queueItems.map((item) => {
              const isCurrentUser = item.patientCip === userCip;
              const isCurrentPatient = item.position === 0;
              
              return (
                <div 
                  key={item.id}
                  className={`flex items-center space-x-2 p-2 rounded-lg ${
                    isCurrentUser 
                      ? 'queue-user' 
                      : isCurrentPatient 
                      ? 'queue-current'
                      : item.position === 1
                      ? 'queue-next'
                      : 'queue-waiting'
                  }`}
                  data-testid={`queue-position-${item.position}`}
                >
                  <div className={`w-4 h-4 rounded-full ${
                    isCurrentPatient ? 'bg-green-500' :
                    item.position <= 2 ? 'bg-amber-400' : 'bg-primary'
                  }`}></div>
                  
                  <span className={`text-sm flex-1 ${
                    isCurrentUser ? 'font-medium text-primary' : 
                    isCurrentPatient ? 'font-medium text-foreground' : 'text-muted-foreground'
                  }`}>
                    {isCurrentPatient ? 'Paciente actual' :
                     item.position === 1 ? 'Siguiente paciente' :
                     isCurrentUser ? 'Tu turno' : `${item.position}º en cola`}
                  </span>
                  
                  <span className="text-xs text-muted-foreground">
                    (CIP: ****{item.patientCip.slice(-4)})
                  </span>
                  
                  {isCurrentUser && (
                    <ArrowLeft className="h-4 w-4 text-primary ml-auto" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
