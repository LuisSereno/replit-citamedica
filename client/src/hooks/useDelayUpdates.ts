import { useEffect, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface UseDelayUpdatesOptions {
  enabled?: boolean;
  interval?: number; // in milliseconds
  doctorId?: string;
}

export function useDelayUpdates({ 
  enabled = true, 
  interval = 60000, // 1 minute default
  doctorId 
}: UseDelayUpdatesOptions = {}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Mutation to update real-time delays
  const updateDelaysMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/delays/update-real-time', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Failed to update delays');
      }
      return response.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries to refetch updated data
      queryClient.invalidateQueries({ queryKey: ['/api/queue'] });
      queryClient.invalidateQueries({ queryKey: ['/api/delays/prediction'] });
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      
      console.log('Delay predictions updated successfully');
    },
    onError: (error) => {
      console.error('Failed to update delay predictions:', error);
      // Don't show toast for automatic updates to avoid spam
    },
  });

  // Manual refresh function
  const refreshDelays = useCallback(async () => {
    try {
      await updateDelaysMutation.mutateAsync();
      toast({
        title: "Actualizado",
        description: "Las predicciones de retrasos se han actualizado",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron actualizar las predicciones de retrasos",
        variant: "destructive",
      });
    }
  }, [updateDelaysMutation, toast]);

  // Auto-refresh delays periodically
  useEffect(() => {
    if (!enabled) return;

    const intervalId = setInterval(() => {
      if (!updateDelaysMutation.isPending) {
        updateDelaysMutation.mutate();
      }
    }, interval);

    return () => clearInterval(intervalId);
  }, [enabled, interval, updateDelaysMutation]);

  // Initial update when component mounts
  useEffect(() => {
    if (enabled && !updateDelaysMutation.isPending) {
      updateDelaysMutation.mutate();
    }
  }, [enabled]); // Only run on mount/enabled change

  return {
    isUpdating: updateDelaysMutation.isPending,
    refreshDelays,
    lastUpdateError: updateDelaysMutation.error
  };
}