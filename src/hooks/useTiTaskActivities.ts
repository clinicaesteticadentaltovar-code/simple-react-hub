import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TiTaskActivity } from '@/types/tiTask';
import { useToast } from '@/hooks/use-toast';

export const useTiTaskActivities = (tiTaskId?: string) => {
  const [activities, setActivities] = useState<TiTaskActivity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadActivities = async (taskId: string) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('ti_task_activities')
        .select('*')
        .eq('ti_task_id', taskId)
        .order('activity_number');

      if (error) {
        console.error('Error loading TI task activities:', error);
        return;
      }

      setActivities(data || []);
    } catch (error) {
      console.error('Error loading TI task activities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addActivity = async (
    taskId: string, 
    description: string, 
    dueDate: string, 
    progress?: number,
    endTime?: string
  ) => {
    try {
      // Get the next activity number
      const { data: existingActivities } = await supabase
        .from('ti_task_activities')
        .select('activity_number')
        .eq('ti_task_id', taskId)
        .order('activity_number', { ascending: false })
        .limit(1);

      const nextActivityNumber = existingActivities && existingActivities.length > 0 
        ? existingActivities[0].activity_number + 1 
        : 1;

      const { data, error } = await supabase
        .from('ti_task_activities')
        .insert([{
          ti_task_id: taskId,
          activity_number: nextActivityNumber,
          description,
          due_date: dueDate,
          progress: progress || 0,
          end_time: endTime,
          created_by: (await supabase.auth.getUser()).data.user?.id
        }])
        .select()
        .single();

      if (error) {
        console.error('Error adding TI task activity:', error);
        toast({
          title: "Error",
          description: "No se pudo agregar la actividad",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Éxito",
        description: "Actividad agregada correctamente",
      });

      await loadActivities(taskId);
      return data;
    } catch (error) {
      console.error('Error adding TI task activity:', error);
      toast({
        title: "Error",
        description: "Error al agregar la actividad",
        variant: "destructive",
      });
    }
  };

  const updateActivity = async (activityId: string, updates: Partial<TiTaskActivity>) => {
    try {
      const { data, error } = await supabase
        .from('ti_task_activities')
        .update(updates)
        .eq('id', activityId)
        .select()
        .single();

      if (error) {
        console.error('Error updating TI task activity:', error);
        toast({
          title: "Error",
          description: "No se pudo actualizar la actividad",
          variant: "destructive",
        });
        return;
      }

      // Update local state
      setActivities(prev => prev.map(activity => 
        activity.id === activityId ? { ...activity, ...updates } : activity
      ));

      toast({
        title: "Éxito",
        description: "Actividad actualizada correctamente",
      });

      return data;
    } catch (error) {
      console.error('Error updating TI task activity:', error);
      toast({
        title: "Error",
        description: "Error al actualizar la actividad",
        variant: "destructive",
      });
    }
  };

  const deleteActivity = async (activityId: string, taskId: string) => {
    try {
      const { error } = await supabase
        .from('ti_task_activities')
        .delete()
        .eq('id', activityId);

      if (error) {
        console.error('Error deleting TI task activity:', error);
        toast({
          title: "Error",
          description: "No se pudo eliminar la actividad",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Éxito",
        description: "Actividad eliminada correctamente",
      });

      await loadActivities(taskId);
    } catch (error) {
      console.error('Error deleting TI task activity:', error);
      toast({
        title: "Error",
        description: "Error al eliminar la actividad",
        variant: "destructive",
      });
    }
  };

  const toggleComplete = async (activity: TiTaskActivity) => {
    const newCompleted = !activity.completed;
    const newProgress = newCompleted ? 100 : activity.progress;
    const completedAt = newCompleted ? new Date().toISOString() : null;

    await updateActivity(activity.id, {
      completed: newCompleted,
      progress: newProgress,
      completed_at: completedAt
    });
  };

  useEffect(() => {
    if (tiTaskId) {
      loadActivities(tiTaskId);
    }
  }, [tiTaskId]);

  return {
    activities,
    isLoading,
    loadActivities,
    addActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
  };
};