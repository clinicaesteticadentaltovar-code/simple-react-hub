import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TiTaskActivity } from '@/types/tiTask';
import { useToast } from '@/hooks/use-toast';
import { getTodayDateString, isDateInPast, normalizeDateString, getDateDebugInfo } from '@/utils/dateUtils';

export const useTiTaskActivities = (tiTaskId?: string) => {
  const [activities, setActivities] = useState<TiTaskActivity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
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

      // Debug date information before validation
      console.log('🚀 Activity creation started:', {
        taskId,
        rawDueDate: dueDate,
        dateDebugInfo: getDateDebugInfo()
      });

      // Normalize date string (remove time part if present)
      const normalizedDueDate = normalizeDateString(dueDate);
      
      console.log('📅 Activity creation - Date validation:', {
        dueDate: normalizedDueDate,
        today: getTodayDateString(),
        isInPast: isDateInPast(normalizedDueDate),
        rawInput: dueDate,
        debugInfo: getDateDebugInfo()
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
    console.log('🔄 Starting activity update:', { activityId, updates });
    
    if (!activityId?.trim()) {
      toast({
        title: "Error de validación",
        description: "ID de actividad inválido",
        variant: "destructive",
      });
      return null;
    }

    try {
      setIsUpdating(activityId);

      // Validate user permissions
      const user = await validateUserPermissions();
      if (!user) {
        setIsUpdating(null);
        return null;
      }

      // Prepare clean updates
      const cleanUpdates: Partial<TiTaskActivity> = {};

      // Validate and clean description
      if (updates.description !== undefined) {
        const trimmedDescription = updates.description.trim();
        if (!trimmedDescription) {
          toast({
            title: "Error de validación",
            description: "La descripción no puede estar vacía",
            variant: "destructive",
          });
          setIsUpdating(null);
          return null;
        }
        cleanUpdates.description = trimmedDescription;
      }

      // Validate and normalize progress
      if (updates.progress !== undefined) {
        cleanUpdates.progress = Math.max(0, Math.min(100, Math.floor(updates.progress)));
        
        // Auto-complete logic
        if (cleanUpdates.progress === 100) {
          cleanUpdates.completed = true;
          cleanUpdates.completed_at = new Date().toISOString();
        } else if (cleanUpdates.progress < 100 && updates.completed) {
          cleanUpdates.completed = false;
          cleanUpdates.completed_at = null;
        }
      }

      // Handle completion status changes
      if (updates.completed !== undefined && updates.progress === undefined) {
        cleanUpdates.completed = updates.completed;
        cleanUpdates.completed_at = updates.completed ? new Date().toISOString() : null;
        if (updates.completed) {
          cleanUpdates.progress = 100;
        }
      }

      // Validate due date
      if (updates.due_date) {
        const normalizedDueDate = normalizeDateString(updates.due_date);
        if (isDateInPast(normalizedDueDate)) {
          toast({
            title: "Error de validación",
            description: "La fecha límite no puede ser anterior a hoy",
            variant: "destructive",
          });
          setIsUpdating(null);
          return null;
        }
        cleanUpdates.due_date = normalizedDueDate;
      }

      // Validate end time
      if (updates.end_time !== undefined) {
        if (updates.end_time === '' || updates.end_time === null) {
          cleanUpdates.end_time = null;
        } else if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(updates.end_time)) {
          toast({
            title: "Error de validación",
            description: "Formato de hora inválido (HH:MM)",
            variant: "destructive",
          });
          setIsUpdating(null);
          return null;
        } else {
          cleanUpdates.end_time = updates.end_time;
        }
      }

      console.log('📝 Sending update to database:', { activityId, cleanUpdates });

      // Perform database update
      const { data, error } = await supabase
        .from('ti_task_activities')
        .update(cleanUpdates)
        .eq('id', activityId)
        .select()
        .single();

      if (error) {
        console.error('❌ Database update error:', error);
        toast({
          title: "Error",
          description: `No se pudo actualizar la actividad: ${error.message}`,
          variant: "destructive",
        });
        setIsUpdating(null);
        return null;
      }

      console.log('✅ Activity updated successfully:', data);

      // Update local state
      setActivities(prev => prev.map(activity => 
        activity.id === activityId ? { ...activity, ...cleanUpdates } : activity
      ));

      toast({
        title: "Actividad actualizada",
        description: "Los cambios han sido guardados correctamente",
      });

      setIsUpdating(null);
      return data;

    } catch (error) {
      console.error('❌ Unexpected error updating activity:', error);
      toast({
        title: "Error",
        description: "Error inesperado al actualizar la actividad",
        variant: "destructive",
      });
      setIsUpdating(null);
      return null;
    }
  };

  const deleteActivity = async (activityId: string, taskId: string) => {
    console.log('🗑️ Starting activity deletion:', { activityId, taskId });

    if (!activityId?.trim() || !taskId?.trim()) {
      toast({
        title: "Error de validación",
        description: "IDs inválidos para eliminar actividad",
        variant: "destructive",
      });
      return false;
    }

    try {
      setIsDeleting(activityId);

      // Validate user permissions
      const user = await validateUserPermissions();
      if (!user) {
        setIsDeleting(null);
        return false;
      }

      console.log('🔍 Deleting activity from database...');

      const { error } = await supabase
        .from('ti_task_activities')
        .delete()
        .eq('id', activityId);

      if (error) {
        console.error('❌ Database deletion error:', error);
        toast({
          title: "Error",
          description: `No se pudo eliminar la actividad: ${error.message}`,
          variant: "destructive",
        });
        setIsDeleting(null);
        return false;
      }

      console.log('✅ Activity deleted successfully');

      // Update local state immediately
      setActivities(prev => prev.filter(activity => activity.id !== activityId));

      toast({
        title: "Actividad eliminada",
        description: "La actividad ha sido eliminada correctamente",
      });

      setIsDeleting(null);
      
      // Refresh activities to ensure consistency
      await loadActivities(taskId);
      
      return true;

    } catch (error) {
      console.error('❌ Unexpected error deleting activity:', error);
      toast({
        title: "Error",
        description: "Error inesperado al eliminar la actividad",
        variant: "destructive",
      });
      setIsDeleting(null);
      return false;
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
  }, [tiTaskId, loadActivities]);

  return {
    activities,
    isLoading,
    isUpdating,
    isDeleting,
    loadActivities,
    addActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
  };
};