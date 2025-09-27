import React, { useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TiTaskActivity } from '@/types/tiTask';
import { format, parseISO, differenceInDays, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Loader2 } from 'lucide-react';
import { isDateInPast } from '@/utils/dateUtils';
import { useDhtmlxGantt } from '@/hooks/useDhtmlxGantt';

// Declare gantt types
declare global {
  interface Window {
    gantt: any;
  }
}

interface DhtmlxTiTaskGanttChartProps {
  activities: TiTaskActivity[];
  taskTitle?: string;
  onActivityUpdate?: (activityId: string, updates: Partial<TiTaskActivity>) => void;
}

export function DhtmlxTiTaskGanttChart({ 
  activities = [], 
  taskTitle,
  onActivityUpdate 
}: DhtmlxTiTaskGanttChartProps) {
  const ganttContainer = useRef<HTMLDivElement>(null);
  const ganttRef = useRef<any>(null);
  const { isLoaded, error } = useDhtmlxGantt();
  
  // Convert activities to DHTMLX Gantt format
  const ganttData = useMemo(() => {
    if (!activities.length) return { data: [], links: [] };

    const tasks = activities.map(activity => {
      const dueDate = parseISO(activity.due_date);
      const startDate = activity.created_at ? parseISO(activity.created_at) : subDays(dueDate, 7);
      const duration = Math.max(1, differenceInDays(dueDate, startDate));
      
      return {
        id: activity.id,
        text: `#${activity.activity_number} - ${activity.description}`,
        start_date: format(startDate, 'yyyy-MM-dd HH:mm'),
        duration: duration,
        progress: activity.progress / 100,
        priority: activity.completed ? 3 : isDateInPast(activity.due_date) ? 1 : 2,
        status: activity.completed ? 'completed' : isDateInPast(activity.due_date) ? 'overdue' : 'pending',
        activity_number: activity.activity_number,
        end_time: activity.end_time,
        completed: activity.completed,
        original_activity: activity
      };
    }).sort((a, b) => a.activity_number - b.activity_number);

    return { data: tasks, links: [] };
  }, [activities]);

  // Calculate summary statistics
  const stats = useMemo(() => {
    const total = activities.length;
    const completed = activities.filter(a => a.completed).length;
    const overdue = activities.filter(a => !a.completed && isDateInPast(a.due_date)).length;
    const inProgress = total - completed - overdue;
    const overallProgress = total > 0 ? Math.round(activities.reduce((sum, a) => sum + a.progress, 0) / total) : 0;
    
    return { total, completed, overdue, inProgress, overallProgress };
  }, [activities]);

  useEffect(() => {
    if (!ganttContainer.current || !window.gantt || !isLoaded) return;

    const gantt = window.gantt;
    ganttRef.current = gantt;

    // Configure Gantt
    gantt.config.date_format = "%Y-%m-%d %H:%i";
    gantt.config.xml_date = "%Y-%m-%d %H:%i";
    gantt.config.scale_unit = "day";
    gantt.config.date_scale = "%d %M";
    gantt.config.subscales = [
      { unit: "month", step: 1, date: "%F %Y" }
    ];
    gantt.config.autosize = "y";
    gantt.config.show_grid = true;
    gantt.config.grid_width = 350;
    gantt.config.row_height = 40;
    gantt.config.bar_height = 20;
    gantt.config.fit_tasks = true;
    gantt.config.readonly = true;

    // Configure columns
    gantt.config.columns = [
      { name: "text", label: "Actividad", width: 200, tree: true },
      { name: "progress", label: "Progreso", width: 80, align: "center", template: (task: any) => `${Math.round(task.progress * 100)}%` },
      { name: "duration", label: "Duración", width: 70, align: "center", template: (task: any) => `${task.duration}d` }
    ];

    // Configure task styling based on status
    gantt.templates.task_class = function(start: Date, end: Date, task: any) {
      let className = "gantt-task";
      if (task.status === 'completed') {
        className += " gantt-completed";
      } else if (task.status === 'overdue') {
        className += " gantt-overdue";
      } else {
        className += " gantt-pending";
      }
      return className;
    };

    // Custom task text template
    gantt.templates.task_text = function(start: Date, end: Date, task: any) {
      return `${Math.round(task.progress * 100)}%`;
    };

    // Tooltip template
    gantt.templates.tooltip_text = function(start: Date, end: Date, task: any) {
      const activity = task.original_activity;
      return `
        <b>${task.text}</b><br/>
        <strong>Estado:</strong> ${task.status === 'completed' ? 'Completada' : task.status === 'overdue' ? 'Vencida' : 'En progreso'}<br/>
        <strong>Progreso:</strong> ${Math.round(task.progress * 100)}%<br/>
        <strong>Fecha límite:</strong> ${format(parseISO(activity.due_date), 'dd/MM/yyyy', { locale: es })}<br/>
        ${activity.end_time ? `<strong>Hora límite:</strong> ${activity.end_time}<br/>` : ''}
        <strong>Duración:</strong> ${task.duration} días
      `;
    };

    // Initialize Gantt
    gantt.init(ganttContainer.current);
    
    // Load data
    gantt.parse(ganttData);

    // Cleanup function
    return () => {
      if (ganttRef.current && ganttContainer.current) {
        ganttRef.current.clearAll();
      }
    };
  }, [ganttData, isLoaded]);

  // Add CSS styles for task styling
  useEffect(() => {
    const styleId = 'gantt-custom-styles';
    let style = document.getElementById(styleId);
    
    if (!style) {
      style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        .gantt-completed .gantt_task_progress {
          background: linear-gradient(90deg, #10b981, #059669) !important;
        }
        .gantt-completed .gantt_task_line {
          background: linear-gradient(90deg, #10b981, #059669) !important;
        }
        .gantt-overdue .gantt_task_progress {
          background: linear-gradient(90deg, #ef4444, #dc2626) !important;
        }
        .gantt-overdue .gantt_task_line {
          background: linear-gradient(90deg, #ef4444, #dc2626) !important;
        }
        .gantt-pending .gantt_task_progress {
          background: linear-gradient(90deg, #f59e0b, #d97706) !important;
        }
        .gantt-pending .gantt_task_line {
          background: linear-gradient(90deg, #6b7280, #4b5563) !important;
        }
        .gantt_task_line {
          border-radius: 4px;
        }
        .gantt_task_progress {
          border-radius: 4px;
        }
        .gantt_grid_scale .gantt_grid_head_cell,
        .gantt_task_scale .gantt_scale_cell {
          color: hsl(var(--foreground));
          background: hsl(var(--muted));
          border-color: hsl(var(--border));
        }
        .gantt_grid_data .gantt_cell {
          color: hsl(var(--foreground));
          border-color: hsl(var(--border));
        }
        .gantt_grid_data .gantt_row:nth-child(odd) {
          background: hsl(var(--muted) / 0.3);
        }
        .gantt_task_bg {
          background: hsl(var(--background));
        }
        .gantt_task_row:nth-child(odd) {
          background: hsl(var(--muted) / 0.1);
        }
        .gantt_tooltip {
          background: hsl(var(--popover));
          color: hsl(var(--popover-foreground));
          border: 1px solid hsl(var(--border));
          border-radius: 8px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        }
      `;
      document.head.appendChild(style);
    }

    return () => {
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  // Show loading state
  if (!isLoaded) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-2">
            <Loader2 className="h-12 w-12 text-primary mx-auto animate-spin" />
            <p className="text-muted-foreground">Cargando cronograma...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-2">
            <Calendar className="h-12 w-12 text-red-500 mx-auto" />
            <p className="text-red-600">Error cargando el cronograma: {error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!activities.length) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-2">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground">No hay actividades para mostrar en el cronograma</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">
            {taskTitle ? `Cronograma - ${taskTitle}` : 'Cronograma de Actividades'}
          </CardTitle>
        </div>

        {/* Summary Stats */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center space-x-4 flex-wrap gap-2">
            <Badge variant="outline" className="text-xs">
              {stats.completed}/{stats.total} completadas
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {stats.overallProgress}% progreso general
            </Badge>
            {stats.overdue > 0 && (
              <Badge variant="destructive" className="text-xs">
                {stats.overdue} vencidas
              </Badge>
            )}
            {stats.inProgress > 0 && (
              <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                {stats.inProgress} en progreso
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* Load DHTMLX Gantt CSS and JS */}
        <div className="space-y-4">
          {/* Statistics Grid */}
          <div className="px-6 pb-4">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className="p-4 text-center">
                <div className="text-2xl font-bold text-primary">{stats.total}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </Card>
              <Card className="p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
                <div className="text-sm text-muted-foreground">Completadas</div>
              </Card>
              <Card className="p-4 text-center">
                <div className="text-2xl font-bold text-yellow-600">{stats.inProgress}</div>
                <div className="text-sm text-muted-foreground">En progreso</div>
              </Card>
              <Card className="p-4 text-center">
                <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
                <div className="text-sm text-muted-foreground">Vencidas</div>
              </Card>
              <Card className="p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.overallProgress}%</div>
                <div className="text-sm text-muted-foreground">Progreso</div>
              </Card>
            </div>
          </div>
          
          {/* Gantt Chart Container */}
          <div className="w-full">
            <div ref={ganttContainer} style={{ width: '100%', height: '500px' }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}