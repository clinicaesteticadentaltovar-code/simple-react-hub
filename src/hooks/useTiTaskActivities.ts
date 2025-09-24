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

  // Helper function to get today's date in YYYY-MM-DD format (local timezone)
  const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper function to validate date is not in the past
  const isDateInPast = (dateString: string) => {
    const today = getTodayDateString();
    return dateString < today;
  };

  // Helper function to validate user permissions
  const validateUserPermissions = async () => {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      toast({
        title: "Error de autenticación",
        description: "No se pudo verificar la identidad del usuario",
        variant: "destructive",
      });
      return null;
    }

    // Check if user has TI or gerencia role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!profile || (profile.role !== 'ti' && profile.role !== 'gerencia')) {
      toast({
        title: "Error de permisos",
        description: "No tienes permisos para realizar esta acción",
        variant: "destructive",
      });
      return null;
    }

    return user;
  };

  const addActivity = async (
    taskId: string, 
    description: string, 
    dueDate: string, 
    progress?: number,
    endTime?: string
  ) => {
    try {
      // Validate required inputs
      if (!taskId?.trim()) {
        toast({
          title: "Error de validación",
          description: "ID de tarea inválido",
          variant: "destructive",
        });
        return null;
      }

      if (!description?.trim()) {
        toast({
          title: "Error de validación",
          description: "La descripción es obligatoria",
          variant: "destructive",
        });
        return null;
      }

      if (!dueDate?.trim()) {
        toast({
          title: "Error de validación",
          description: "La fecha límite es obligatoria",
          variant: "destructive",
        });
        return null;
      }

      // Normalize date string (remove time part if present)
      const normalizedDueDate = dueDate.split('T')[0];
      const today = getTodayDateString();
      
      console.log('Activity creation - Date validation:', {
        dueDate: normalizedDueDate,
        today,
        isInPast: normalizedDueDate < today,
        rawInput: dueDate
      });

      // Validate due date is not in the past
      if (isDateInPast(normalizedDueDate)) {
        toast({
          title: "Error de validación",
          description: "La fecha límite no puede ser anterior a hoy",
          variant: "destructive",
        });
        return null;
      }

      // Validate and normalize progress
      const validProgress = Math.max(0, Math.min(100, Math.floor(progress || 0)));

      // Validate end time format if provided
      if (endTime && !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(endTime)) {
        toast({
          title: "Error de validación",
          description: "Formato de hora inválido (HH:MM)",
          variant: "destructive",
        });
        return null;
      }

      // Validate user permissions
      const user = await validateUserPermissions();
      if (!user) return null;

      // Verify task exists and user has access
      const { data: taskExists, error: taskError } = await supabase
        .from('ti_tasks')
        .select('id')
        .eq('id', taskId)
        .single();

      if (taskError || !taskExists) {
        console.error('Task validation error:', taskError);
        toast({
          title: "Error de validación",
          description: "La tarea especificada no existe o no tienes acceso",
          variant: "destructive",
        });
        return null;
      }

      // Get next activity number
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

      const nextActivityNumber = (existingActivities?.[0]?.activity_number || 0) + 1;

      // Create activity object
      const activityData = {
        ti_task_id: taskId,
        activity_number: nextActivityNumber,
        description: description.trim(),
        due_date: normalizedDueDate,
        progress: validProgress,
        end_time: endTime?.trim() || null,
        created_by: user.id,
        completed: validProgress === 100,
        completed_at: validProgress === 100 ? new Date().toISOString() : null
      };

      console.log('Creating activity with data:', activityData);

      // Insert activity
      const { data, error } = await supabase
        .from('ti_task_activities')
        .insert([activityData])
        .select()
        .single();

      if (error) {
        console.error('Error adding TI task activity:', error);
        toast({
          title: "Error",
          description: `No se pudo agregar la actividad: ${error.message}`,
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
      console.error('Unexpected error adding TI task activity:', error);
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
      // Validate required inputs
      if (!activityId?.trim()) {
        toast({
          title: "Error de validación",
          description: "ID de actividad inválido",
          variant: "destructive",
        });
        return null;
      }

      // Validate user permissions
      const user = await validateUserPermissions();
      if (!user) return null;

      // Validate description if provided
      if (updates.description !== undefined && !updates.description?.trim()) {
        toast({
          title: "Error de validación",
          description: "La descripción no puede estar vacía",
          variant: "destructive",
        });
        return null;
      }

      // Validate and normalize progress if provided
      if (updates.progress !== undefined) {
        updates.progress = Math.max(0, Math.min(100, Math.floor(updates.progress)));
        
        // Auto-complete if progress is 100%
        if (updates.progress === 100) {
          updates.completed = true;
          updates.completed_at = new Date().toISOString();
        } else if (updates.progress < 100 && updates.completed) {
          // If progress is less than 100% but marked as completed, unmark it
          updates.completed = false;
          updates.completed_at = null;
        }
      }

      // Validate due date if provided
      if (updates.due_date) {
        const normalizedDueDate = updates.due_date.split('T')[0];
        
        console.log('Update activity - Date validation:', {
          dueDate: normalizedDueDate,
          today: getTodayDateString(),
          isInPast: isDateInPast(normalizedDueDate),
          rawInput: updates.due_date
        });
        
        if (isDateInPast(normalizedDueDate)) {
          toast({
            title: "Error de validación",
            description: "La fecha límite no puede ser anterior a hoy",
            variant: "destructive",
          });
          return null;
        }
        
        // Normalize the date
        updates.due_date = normalizedDueDate;
      }

      // Validate end time format if provided
      if (updates.end_time !== undefined) {
        if (updates.end_time === '') {
          updates.end_time = null;
        } else if (updates.end_time && !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(updates.end_time)) {
          toast({
            title: "Error de validación",
            description: "Formato de hora inválido (HH:MM)",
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

      console.log('Updating activity with data:', { activityId, updates: cleanUpdates });

      // Update activity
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
          description: `No se pudo actualizar la actividad: ${error.message}`,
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
      console.error('Unexpected error updating TI task activity:', error);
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