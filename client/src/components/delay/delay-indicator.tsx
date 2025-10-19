import { Clock, AlertTriangle, CheckCircle, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { DelayPrediction } from "@shared/schema";

interface DelayIndicatorProps {
  currentDelay: number;
  predictedDelay: number;
  delayReason?: string;
  estimatedStartTime?: Date;
  confidenceLevel?: number;
  factors?: string[];
  compact?: boolean;
}

export default function DelayIndicator({
  currentDelay,
  predictedDelay,
  delayReason,
  estimatedStartTime,
  confidenceLevel = 50,
  factors = [],
  compact = false
}: DelayIndicatorProps) {
  const getDelayStatus = () => {
    if (predictedDelay <= 5) return { color: 'green', label: 'A tiempo', icon: CheckCircle };
    if (predictedDelay <= 15) return { color: 'yellow', label: 'Leve retraso', icon: Clock };
    if (predictedDelay <= 30) return { color: 'orange', label: 'Retraso moderado', icon: AlertTriangle };
    return { color: 'red', label: 'Retraso significativo', icon: AlertTriangle };
  };

  const status = getDelayStatus();
  const StatusIcon = status.icon;

  const formatTime = (date: Date | string) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getConfidenceColor = () => {
    if (confidenceLevel >= 80) return 'text-green-600';
    if (confidenceLevel >= 60) return 'text-blue-600';
    if (confidenceLevel >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center space-x-2" data-testid="delay-indicator-compact">
              <StatusIcon className={`h-4 w-4 ${
                status.color === 'green' ? 'text-green-600' :
                status.color === 'yellow' ? 'text-yellow-600' :
                status.color === 'orange' ? 'text-orange-600' :
                'text-red-600'
              }`} />
              <span className="text-sm font-medium text-foreground">
                {predictedDelay > 0 ? `+${predictedDelay}min` : 'A tiempo'}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-sm">
              <p className="font-medium">{status.label}</p>
              {estimatedStartTime && (
                <p>Hora estimada: {formatTime(estimatedStartTime)}</p>
              )}
              {factors.length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {factors.join(', ')}
                </p>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-4" data-testid="delay-indicator-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <StatusIcon className={`h-5 w-5 ${
            status.color === 'green' ? 'text-green-600' :
            status.color === 'yellow' ? 'text-yellow-600' :
            status.color === 'orange' ? 'text-orange-600' :
            'text-red-600'
          }`} />
          <h4 className="font-semibold text-foreground">{status.label}</h4>
        </div>
        <Badge variant={
          status.color === 'green' ? 'default' :
          status.color === 'yellow' ? 'secondary' :
          'destructive'
        }>
          {predictedDelay > 0 ? `+${predictedDelay} min` : 'A tiempo'}
        </Badge>
      </div>

      <div className="space-y-2 text-sm">
        {currentDelay > 0 && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Retraso actual:</span>
            <span className="font-medium text-foreground" data-testid="text-current-delay">
              {currentDelay} minutos
            </span>
          </div>
        )}

        {predictedDelay !== currentDelay && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Retraso predicho:</span>
            <span className="font-medium text-foreground" data-testid="text-predicted-delay">
              {predictedDelay} minutos
            </span>
          </div>
        )}

        {estimatedStartTime && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Hora estimada:</span>
            <span className="font-medium text-foreground" data-testid="text-estimated-time">
              {formatTime(estimatedStartTime)}
            </span>
          </div>
        )}

        <div className="flex justify-between">
          <span className="text-muted-foreground">Confianza:</span>
          <span className={`font-medium ${getConfidenceColor()}`} data-testid="text-confidence">
            {confidenceLevel}%
          </span>
        </div>

        {delayReason && (
          <div className="pt-2 border-t border-border">
            <p className="text-muted-foreground text-xs mb-1">Motivo del retraso:</p>
            <p className="text-foreground text-sm" data-testid="text-delay-reason">
              {delayReason}
            </p>
          </div>
        )}

        {factors.length > 0 && (
          <div className="pt-2 border-t border-border">
            <p className="text-muted-foreground text-xs mb-2">Factores considerados:</p>
            <div className="flex flex-wrap gap-1">
              {factors.map((factor, index) => (
                <Badge 
                  key={index} 
                  variant="outline" 
                  className="text-xs"
                  data-testid={`badge-factor-${index}`}
                >
                  {factor}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-border flex items-center space-x-2">
          <TrendingUp className="h-4 w-4 text-blue-600" />
          <span className="text-xs text-muted-foreground">
            Predicción basada en datos históricos y condiciones actuales
          </span>
        </div>
      </div>
    </div>
  );
}