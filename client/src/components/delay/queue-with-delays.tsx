import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, User, AlertCircle, TrendingUp, RefreshCw } from 'lucide-react';
import DelayIndicator from './delay-indicator';
import type { QueueItem } from '@shared/schema';

interface QueueWithDelaysProps {
  doctorId: string;
  showActions?: boolean;
  onStartConsultation?: (appointmentId: string) => void;
  onCompleteConsultation?: (appointmentId: string) => void;
}

interface QueueItemWithDelays extends QueueItem {
  currentDelay: number;
  predictedDelay: number;
  delayReason?: string;
  scheduledStartTime?: Date;
}

export default function QueueWithDelays({
  doctorId,
  showActions = false,
  onStartConsultation,
  onCompleteConsultation
}: QueueWithDelaysProps) {
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const { data: queueData, isLoading, refetch } = useQuery<QueueItemWithDelays[]>({
    queryKey: ['/api/queue', doctorId, 'with-delays'],
    refetchInterval: 30000, // Update every 30 seconds
  });

  // Update last updated time when data changes
  useEffect(() => {
    if (queueData) {
      setLastUpdated(new Date());
    }
  }, [queueData]);

  const handleRefresh = () => {
    refetch();
    setLastUpdated(new Date());
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Completada</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">En curso</Badge>;
      case 'scheduled':
        return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Programada</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Cancelada</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getTotalDelay = () => {
    if (!queueData) return 0;
    return queueData.reduce((total, item) => total + item.predictedDelay, 0);
  };

  const getAverageDelay = () => {
    if (!queueData || queueData.length === 0) return 0;
    return Math.round(getTotalDelay() / queueData.length);
  };

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border" data-testid="card-queue-with-delays">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Clock className="h-6 w-6 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Cola con Predicciones</h3>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right text-sm">
              <p className="text-muted-foreground">Última actualización:</p>
              <p className="font-medium text-foreground" data-testid="text-last-updated">
                {lastUpdated.toLocaleTimeString('es-ES', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="flex items-center space-x-2"
              data-testid="button-refresh-queue"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Actualizar</span>
            </Button>
          </div>
        </div>

        {/* Summary Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="border-border">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pacientes en cola</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-queue-count">
                    {queueData?.length || 0}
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
                  <p className="text-sm text-muted-foreground">Retraso promedio</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-average-delay">
                    {getAverageDelay()}min
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-border">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Retraso total</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-total-delay">
                    {getTotalDelay()}min
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Queue Items */}
        {!queueData || queueData.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No hay pacientes en la cola actualmente</p>
          </div>
        ) : (
          <div className="space-y-4">
            {queueData.map((item, index) => (
              <Card 
                key={item.id} 
                className={`border-border ${
                  item.status === 'in_progress' ? 'border-blue-200 bg-blue-50' : ''
                }`}
                data-testid={`card-queue-item-${item.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-3">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg font-bold text-primary bg-primary/10 w-8 h-8 rounded-full flex items-center justify-center">
                            {item.position}
                          </span>
                          <div>
                            <h4 className="font-semibold text-foreground" data-testid={`text-patient-name-${item.id}`}>
                              {item.patientName || `****${item.patientCip.slice(-4)}`}
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              CIP: ****{item.patientCip.slice(-4)} | 
                              Tipo: {item.type === 'general' ? 'General' : 
                                     item.type === 'followup' ? 'Seguimiento' : 'Urgente'}
                            </p>
                          </div>
                        </div>
                        {getStatusBadge(item.status)}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Hora programada:</span>
                            <span className="font-medium text-foreground">
                              {new Date(item.appointmentTime).toLocaleTimeString('es-ES', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          {item.scheduledStartTime && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Hora estimada:</span>
                              <span className="font-medium text-foreground">
                                {new Date(item.scheduledStartTime).toLocaleTimeString('es-ES', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          )}
                        </div>

                        <div>
                          <DelayIndicator
                            currentDelay={item.currentDelay}
                            predictedDelay={item.predictedDelay}
                            delayReason={item.delayReason}
                            estimatedStartTime={item.scheduledStartTime}
                            compact={true}
                          />
                        </div>
                      </div>

                      {showActions && (
                        <div className="flex space-x-2 mt-4">
                          {item.status === 'scheduled' && onStartConsultation && (
                            <Button
                              size="sm"
                              className="bg-green-600 text-white hover:bg-green-700"
                              onClick={() => onStartConsultation(item.id)}
                              data-testid={`button-start-${item.id}`}
                            >
                              Iniciar Consulta
                            </Button>
                          )}
                          {item.status === 'in_progress' && onCompleteConsultation && (
                            <Button
                              size="sm"
                              className="bg-blue-600 text-white hover:bg-blue-700"
                              onClick={() => onCompleteConsultation(item.id)}
                              data-testid={`button-complete-${item.id}`}
                            >
                              Finalizar Consulta
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}