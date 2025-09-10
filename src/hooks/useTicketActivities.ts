import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface TicketActivity {
  id: string;
  ticket_id: string;
  activity_number: number;
  description: string;
  due_date: string;
  completed: boolean;
  completed_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  progress: number;
}

export const useTicketActivities = (ticketId?: string) => {
  const [activities, setActivities] = useState<TicketActivity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadActivities = useCallback(async (ticketId: string) => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('ticket_activities')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('activity_number');

      if (error) throw error;

      setActivities(data || []);
    } catch (error) {
      console.error('Error loading activities:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar las actividades",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const addActivity = useCallback(async (
    ticketId: string, 
    description: string, 
    dueDate: string,
    progress: number = 0
  ) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Usuario no autenticado');

      // Get next activity number
      const { data: existingActivities } = await supabase
        .from('ticket_activities')
        .select('activity_number')
        .eq('ticket_id', ticketId)
        .order('activity_number', { ascending: false })
        .limit(1);

      const nextNumber = existingActivities && existingActivities.length > 0 
        ? existingActivities[0].activity_number + 1 
        : 1;

      const { error } = await supabase
        .from('ticket_activities')
        .insert({
          ticket_id: ticketId,
          activity_number: nextNumber,
          description,
          due_date: dueDate,
          progress,
          created_by: user.user.id
        });

      if (error) throw error;

      await loadActivities(ticketId);
      
      toast({
        title: "Éxito",
        description: "Actividad agregada correctamente",
      });
    } catch (error) {
      console.error('Error adding activity:', error);
      toast({
        title: "Error",
        description: "No se pudo agregar la actividad",
        variant: "destructive",
      });
    }
  }, [loadActivities, toast]);

  const updateActivity = useCallback(async (
    activityId: string,
    updates: Partial<TicketActivity>
  ) => {
    try {
      const { error } = await supabase
        .from('ticket_activities')
        .update(updates)
        .eq('id', activityId);

      if (error) throw error;

      setActivities(prev => prev.map(activity => 
        activity.id === activityId ? { ...activity, ...updates } : activity
      ));

      // After updating activity, check if all activities are completed and update ticket status
      if (ticketId) {
        const { data: allActivities } = await supabase
          .from('ticket_activities')
          .select('progress')
          .eq('ticket_id', ticketId);

        if (allActivities && allActivities.length > 0) {
          // Check if ALL activities are at 100% progress (not just average)
          const allCompleted = allActivities.every(activity => activity.progress === 100);
          
          if (allCompleted) {
            // Auto-resolve ticket when ALL activities reach 100%
            const { error: ticketError } = await supabase
              .from('tickets')
              .update({ status: 'resolved' })
              .eq('id', ticketId);

            if (!ticketError) {
              toast({
                title: "Ticket Resuelto",
                description: "El ticket se ha marcado como resuelto automáticamente al completar todas las actividades",
              });
            }
          }
        }
      }

      toast({
        title: "Éxito",
        description: "Actividad actualizada correctamente",
      });
    } catch (error) {
      console.error('Error updating activity:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar la actividad",
        variant: "destructive",
      });
    }
  }, [toast, ticketId]);

  const deleteActivity = useCallback(async (activityId: string, ticketId: string) => {
    try {
      const { error } = await supabase
        .from('ticket_activities')
        .delete()
        .eq('id', activityId);

      if (error) throw error;

      await loadActivities(ticketId);
      
      toast({
        title: "Éxito",
        description: "Actividad eliminada correctamente",
      });
    } catch (error) {
      console.error('Error deleting activity:', error);
      toast({
        title: "Error",
        description: "No se pudo eliminar la actividad",
        variant: "destructive",
      });
    }
  }, [loadActivities, toast]);

  const toggleComplete = useCallback(async (activity: TicketActivity) => {
    const newCompleted = !activity.completed;
    const newProgress = newCompleted ? 100 : 0;
    
    const updates: Partial<TicketActivity> = {
      completed: newCompleted,
      completed_at: newCompleted ? new Date().toISOString() : undefined,
      progress: newProgress
    };

    await updateActivity(activity.id, updates);
  }, [updateActivity]);

  useEffect(() => {
    if (ticketId) {
      loadActivities(ticketId);
    }
  }, [ticketId, loadActivities]);

  return {
    activities,
    isLoading,
    loadActivities,
    addActivity,
    updateActivity,
    deleteActivity,
    toggleComplete
  };
};