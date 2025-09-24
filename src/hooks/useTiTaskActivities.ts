import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TiTaskActivity } from '@/types/tiTask';
import { useToast } from '@/hooks/use-toast';

export const useTiTaskActivities = (tiTaskId?: string) => {
  const [activities, setActivities] = useState<TiTaskActivity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadActivities = useCallback(async (taskId: string) => {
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
  }, []);

  const addActivity = async (
    taskId: string, 
    description: string, 
    dueDate: string, 
    progress?: number,
    endTime?: string
  ) => {
    try {
      // Validate inputs
      if (!taskId || !description?.trim() || !dueDate) {
        toast({
          title: "Error de validación",
          description: "Todos los campos obligatorios deben estar completos",
          variant: "destructive",
        });
        return null;
      }

      // Validate due date is not in the past
      const today = new Date();
      const todayStr = today.getFullYear() + '-' + 
        String(today.getMonth() + 1).padStart(2, '0') + '-' + 
        String(today.getDate()).padStart(2, '0');
      
      const selectedDateStr = dueDate.split('T')[0]; // Get just the date part
      
      console.log('Date validation debug:', {
        today: today,
        todayStr,
        selectedDateStr,
        dueDate,
        comparison: selectedDateStr < todayStr,
        todayGetTime: today.getTime(),
        selectedDateGetTime: new Date(selectedDateStr).getTime()
      });
      
      // Use Date objects for more reliable comparison
      const todayDate = new Date(todayStr);
      const selectedDate = new Date(selectedDateStr);
      
      if (selectedDate < todayDate) {
        toast({
          title: "Error de validación",
          description: "La fecha límite no puede ser anterior a hoy",
          variant: "destructive",
        });
        return null;
      }

      // Validate progress range
      const validProgress = Math.max(0, Math.min(100, progress || 0));
      
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        toast({
          title: "Error de autenticación",
          description: "No se pudo verificar la identidad del usuario",
          variant: "destructive",
        });
        return null;
      }

      // Get the next activity number
      const { data: existingActivities, error: fetchError } = await supabase
        .from('ti_task_activities')
        .select('activity_number')
        .eq('ti_task_id', taskId)
        .order('activity_number', { ascending: false })
        .limit(1);

      if (fetchError) {
        console.error('Error fetching existing activities:', fetchError);
        toast({
          title: "Error",
          description: "Error al validar las actividades existentes",
          variant: "destructive",
        });
        return null;
      }

      const nextActivityNumber = existingActivities && existingActivities.length > 0 
        ? existingActivities[0].activity_number + 1 
        : 1;

      const { data, error } = await supabase
        .from('ti_task_activities')
        .insert([{
          ti_task_id: taskId,
          activity_number: nextActivityNumber,
          description: description.trim(),
          due_date: dueDate,
          progress: validProgress,
          end_time: endTime || null,
          created_by: user.id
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
        return null;
      }

      toast({
        title: "Éxito",
        description: "Actividad agregada correctamente",
      });

      // Reload activities to ensure consistency
      await loadActivities(taskId);
      return data;
    } catch (error) {
      console.error('Error adding TI task activity:', error);
      toast({
        title: "Error",
        description: "Error inesperado al agregar la actividad",
        variant: "destructive",
      });
      return null;
    }
  };

  const updateActivity = async (activityId: string, updates: Partial<TiTaskActivity>) => {
    try {
      // Validate inputs
      if (!activityId) {
        toast({
          title: "Error de validación",
          description: "ID de actividad inválido",
          variant: "destructive",
        });
        return null;
      }

      // Validate description if provided
      if (updates.description !== undefined && !updates.description?.trim()) {
        toast({
          title: "Error de validación",
          description: "La descripción no puede estar vacía",
          variant: "destructive",
        });
        return null;
      }

      // Validate progress if provided
      if (updates.progress !== undefined) {
        updates.progress = Math.max(0, Math.min(100, updates.progress));
      }

      // Validate due date if provided
      if (updates.due_date) {
        const today = new Date();
        const todayStr = today.getFullYear() + '-' + 
          String(today.getMonth() + 1).padStart(2, '0') + '-' + 
          String(today.getDate()).padStart(2, '0');
        
        const selectedDateStr = updates.due_date.split('T')[0]; // Get just the date part
        
        console.log('Update date validation debug:', {
          today: today,
          todayStr,
          selectedDateStr,
          dueDate: updates.due_date,
          comparison: selectedDateStr < todayStr,
          todayGetTime: today.getTime(),
          selectedDateGetTime: new Date(selectedDateStr).getTime()
        });
        
        // Use Date objects for more reliable comparison
        const todayDate = new Date(todayStr);
        const selectedDate = new Date(selectedDateStr);
        
        if (selectedDate < todayDate) {
          toast({
            title: "Error de validación",
            description: "La fecha límite no puede ser anterior a hoy",
            variant: "destructive",
          });
          return null;
        }
      }

      // Clean up the updates object
      const cleanUpdates = { ...updates };
      if (cleanUpdates.description) {
        cleanUpdates.description = cleanUpdates.description.trim();
      }
      
      // Handle empty end_time - convert empty string to null
      if (cleanUpdates.end_time === '') {
        cleanUpdates.end_time = null;
      }

      const { data, error } = await supabase
        .from('ti_task_activities')
        .update(cleanUpdates)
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
        return null;
      }

      // Update local state optimistically
      setActivities(prev => prev.map(activity => 
        activity.id === activityId ? { ...activity, ...cleanUpdates } : activity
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
        description: "Error inesperado al actualizar la actividad",
        variant: "destructive",
      });
      return null;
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
    try {
      if (!activity?.id) {
        toast({
          title: "Error",
          description: "Actividad inválida",
          variant: "destructive",
        });
        return null;
      }

      const newCompleted = !activity.completed;
      const newProgress = newCompleted ? 100 : (activity.progress < 100 ? activity.progress : 0);
      const completedAt = newCompleted ? new Date().toISOString() : null;

      const result = await updateActivity(activity.id, {
        completed: newCompleted,
        progress: newProgress,
        completed_at: completedAt
      });

      return result;
    } catch (error) {
      console.error('Error toggling activity completion:', error);
      toast({
        title: "Error",
        description: "Error al cambiar el estado de la actividad",
        variant: "destructive",
      });
      return null;
    }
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