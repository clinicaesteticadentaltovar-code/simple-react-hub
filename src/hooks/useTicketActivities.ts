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

  const checkAndUpdateTicketStatus = useCallback(async (ticketId: string) => {
    try {
      // Get all activities for this ticket
      const { data: allActivities, error: fetchError } = await supabase
        .from('ticket_activities')
        .select('progress, completed')
        .eq('ticket_id', ticketId);

      if (fetchError) {
        console.error('Error fetching activities:', fetchError);
        return;
      }

      if (allActivities && allActivities.length > 0) {
        // Check if ALL activities are at 100% progress
        const allCompleted = allActivities.every(activity => activity.progress === 100);
        
        console.log('Checking ticket status:', {
          ticketId,
          totalActivities: allActivities.length,
          allCompleted,
          activities: allActivities
        });
        
        if (allCompleted) {
          // Get current ticket status first
          const { data: currentTicket } = await supabase
            .from('tickets')
            .select('status')
            .eq('id', ticketId)
            .single();

          if (currentTicket && currentTicket.status !== 'resolved') {
            // Auto-resolve ticket when ALL activities reach 100%
            const { error: ticketError } = await supabase
              .from('tickets')
              .update({ status: 'resolved' })
              .eq('id', ticketId);

            if (ticketError) {
              console.error('Error updating ticket status:', ticketError);
            } else {
              console.log('Ticket auto-resolved:', ticketId);
              toast({
                title: "Ticket Resuelto",
                description: "El ticket se ha marcado como resuelto automáticamente al completar todas las actividades",
              });
              
              // Force immediate refresh of activities to trigger UI updates
              setTimeout(() => {
                loadActivities(ticketId);
              }, 100);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking ticket status:', error);
    }
  }, [toast, loadActivities]);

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

      // After updating activity, check ticket status
      if (ticketId) {
        // Wait a bit to ensure the update is committed
        setTimeout(() => {
          checkAndUpdateTicketStatus(ticketId);
        }, 500);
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
  }, [toast, ticketId, checkAndUpdateTicketStatus]);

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
      // Also check ticket status when component mounts
      setTimeout(() => {
        checkAndUpdateTicketStatus(ticketId);
      }, 1000);
    }
  }, [ticketId, loadActivities, checkAndUpdateTicketStatus]);

  // Function to manually check and update all ticket statuses
  const checkAllTicketStatuses = useCallback(async () => {
    try {
      // Get all tickets first
      const { data: tickets, error: ticketsError } = await supabase
        .from('tickets')
        .select('id, status');

      if (ticketsError) throw ticketsError;

      for (const ticket of tickets || []) {
        // Get activities for each ticket separately
        const { data: activities, error: activitiesError } = await supabase
          .from('ticket_activities')
          .select('progress')
          .eq('ticket_id', ticket.id);

        if (activitiesError) {
          console.error(`Error fetching activities for ticket ${ticket.id}:`, activitiesError);
          continue;
        }

        if (activities && activities.length > 0) {
          const allCompleted = activities.every(activity => activity.progress === 100);
          
          if (allCompleted && ticket.status !== 'resolved') {
            console.log(`Auto-resolving ticket ${ticket.id} - all activities at 100%`);
            
            const { error: updateError } = await supabase
              .from('tickets')
              .update({ status: 'resolved' })
              .eq('id', ticket.id);

            if (!updateError) {
              toast({
                title: "Ticket Resuelto",
                description: `Ticket ${ticket.id} marcado como resuelto automáticamente`,
              });
            } else {
              console.error(`Error updating ticket ${ticket.id}:`, updateError);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking all ticket statuses:', error);
    }
  }, [toast]);

  return {
    activities,
    isLoading,
    loadActivities,
    addActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
    checkAndUpdateTicketStatus,
    checkAllTicketStatuses
  };
};