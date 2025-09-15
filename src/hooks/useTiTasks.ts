import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TiTask, TiTaskWithActivities } from '@/types/tiTask';
import { useToast } from '@/hooks/use-toast';

export const useTiTasks = () => {
  const [tiTasks, setTiTasks] = useState<TiTaskWithActivities[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTiTasks = async () => {
    try {
      setLoading(true);
      
      // Fetch ti tasks
      const { data: tasksData, error: tasksError } = await supabase
        .from('ti_tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (tasksError) {
        console.error('Error fetching TI tasks:', tasksError);
        toast({
          title: "Error",
          description: "No se pudieron cargar las tareas de TI",
          variant: "destructive",
        });
        return;
      }

      // Fetch activities for each task
      const tasksWithActivities = await Promise.all(
        (tasksData || []).map(async (task) => {
          const { data: activitiesData } = await supabase
            .from('ti_task_activities')
            .select('*')
            .eq('ti_task_id', task.id)
            .order('activity_number');

          return {
            ...task,
            created_at: new Date(task.created_at),
            updated_at: new Date(task.updated_at),
            conformidad_date: task.conformidad_date ? new Date(task.conformidad_date) : undefined,
            activities: activitiesData || []
          };
        })
      );

      setTiTasks(tasksWithActivities);
    } catch (error) {
      console.error('Error fetching TI tasks:', error);
      toast({
        title: "Error",
        description: "Error al cargar las tareas de TI",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createTiTask = async (taskData: Partial<TiTask>) => {
    try {
      // Get the code from the database function with area and sede parameters
      const { data: codeData, error: codeError } = await supabase
        .rpc('generate_ti_task_code', {
          area: taskData.area || 'Sistemas',
          sede: taskData.sede || 'Arequipa'
        });

      if (codeError) {
        console.error('Error generating TI task code:', codeError);
        toast({
          title: "Error",
          description: "Error al generar el código de la tarea",
          variant: "destructive",
        });
        return;
      }

      const insertData = {
        subject: taskData.subject || '',
        description: taskData.description,
        status: taskData.status || 'open',
        priority: taskData.priority || 'medium', 
        category: taskData.category || 'Desarrollo',
        assignee: taskData.assignee,
        created_by: taskData.created_by || '',
        tags: taskData.tags || [],
        sede: taskData.sede || 'Arequipa',
        area: taskData.area || 'Sistemas',
        code: codeData,
      };

      const { data, error } = await supabase
        .from('ti_tasks')
        .insert([insertData])
        .select()
        .single();

      if (error) {
        console.error('Error creating TI task:', error);
        toast({
          title: "Error",
          description: "No se pudo crear la tarea de TI",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Éxito",
        description: "Tarea de TI creada correctamente",
      });

      // Refresh the tasks list
      fetchTiTasks();
      return data;
    } catch (error) {
      console.error('Error creating TI task:', error);
      toast({
        title: "Error",
        description: "Error al crear la tarea de TI",
        variant: "destructive",
      });
    }
  };

  const updateTiTask = async (taskId: string, updates: Partial<TiTask>) => {
    try {
      // Convert Date fields to strings for database, exclude other Date fields
      const { created_at, updated_at, conformidad_date, ...cleanUpdates } = updates;
      const updateData = {
        ...cleanUpdates,
        conformidad_date: conformidad_date ? conformidad_date.toISOString() : undefined
      };

      const { error } = await supabase
        .from('ti_tasks')
        .update(updateData)
        .eq('id', taskId);

      if (error) {
        console.error('Error updating TI task:', error);
        toast({
          title: "Error",
          description: "No se pudo actualizar la tarea de TI",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Éxito",
        description: "Tarea de TI actualizada correctamente",
      });

      // Refresh the tasks list
      fetchTiTasks();
    } catch (error) {
      console.error('Error updating TI task:', error);
      toast({
        title: "Error",
        description: "Error al actualizar la tarea de TI",
        variant: "destructive",
      });
    }
  };

  const deleteTiTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('ti_tasks')
        .delete()
        .eq('id', taskId);

      if (error) {
        console.error('Error deleting TI task:', error);
        toast({
          title: "Error",
          description: "No se pudo eliminar la tarea de TI",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Éxito",
        description: "Tarea de TI eliminada correctamente",
      });

      // Refresh the tasks list
      fetchTiTasks();
    } catch (error) {
      console.error('Error deleting TI task:', error);
      toast({
        title: "Error",
        description: "Error al eliminar la tarea de TI",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchTiTasks();

    // Set up real-time subscriptions
    const tasksSubscription = supabase
      .channel('ti_tasks_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'ti_tasks' },
        () => fetchTiTasks()
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'ti_task_activities' },
        () => fetchTiTasks()
      )
      .subscribe();

    return () => {
      tasksSubscription.unsubscribe();
    };
  }, []);

  return {
    tiTasks,
    loading,
    createTiTask,
    updateTiTask,
    deleteTiTask,
    refreshTiTasks: fetchTiTasks,
  };
};