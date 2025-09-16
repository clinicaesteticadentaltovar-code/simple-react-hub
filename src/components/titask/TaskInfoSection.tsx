import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, User, MapPin, FileText } from 'lucide-react';
import { TiTaskWithActivities } from '@/types/tiTask';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface TaskInfoSectionProps {
  task: TiTaskWithActivities;
}

export function TaskInfoSection({ task }: TaskInfoSectionProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'alta':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'media':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'baja':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completada':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'en_progreso':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'pendiente':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'cancelada':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Información de la Tarea
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status and Priority */}
        <div className="flex gap-2 flex-wrap">
          <Badge className={getStatusColor(task.status)}>
            {task.status.replace('_', ' ').charAt(0).toUpperCase() + task.status.replace('_', ' ').slice(1)}
          </Badge>
          <Badge className={getPriorityColor(task.priority)}>
            Prioridad {task.priority}
          </Badge>
          {task.category && (
            <Badge variant="outline">
              {task.category}
            </Badge>
          )}
        </div>

        {/* Description */}
        {task.description && (
          <div>
            <h4 className="font-medium mb-2">Descripción</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {task.description}
            </p>
          </div>
        )}

        {/* Task Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
          {task.assignee && (
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Asignado a</p>
                <p className="text-sm font-medium">{task.assignee}</p>
              </div>
            </div>
          )}

          {task.area && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Área</p>
                <p className="text-sm font-medium">{task.area}</p>
              </div>
            </div>
          )}

          {task.conformidad_date && (
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Fecha de conformidad</p>
                <p className="text-sm font-medium">
                  {format(task.conformidad_date, 'dd/MM/yyyy', { locale: es })}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Fecha de creación</p>
              <p className="text-sm font-medium">
                {format(task.created_at, 'dd/MM/yyyy HH:mm', { locale: es })}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}