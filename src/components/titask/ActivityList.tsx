import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ActivityCard } from './ActivityCard';
import { TiTaskActivity } from '@/types/tiTask';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Activity as ActivityIcon
} from 'lucide-react';

interface ActivityListProps {
  activities: TiTaskActivity[];
  isLoading: boolean;
  isAdmin: boolean;
  onUpdateActivity: (activityId: string, updates: Partial<TiTaskActivity>) => Promise<any>;
  onDeleteActivity: (activityId: string) => Promise<void>;
  onToggleComplete: (activity: TiTaskActivity) => Promise<any>;
}

export function ActivityList({
  activities,
  isLoading,
  isAdmin,
  onUpdateActivity,
  onDeleteActivity,
  onToggleComplete
}: ActivityListProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="h-5 w-5 animate-spin" />
            <span>Cargando actividades...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <div className="text-muted-foreground">
            <ActivityIcon className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <h3 className="font-medium mb-2">No hay actividades</h3>
            <p className="text-sm">
              {isAdmin 
                ? "Comienza agregando la primera actividad para esta tarea"
                : "Aún no se han creado actividades para esta tarea"
              }
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Separate activities by status
  const completedActivities = activities.filter(a => a.completed);
  const pendingActivities = activities.filter(a => !a.completed);
  
  // Further separate pending activities by overdue status
  const overdueActivities = pendingActivities.filter(a => {
    const dueDate = new Date(a.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dueDate < today;
  });
  
  const upcomingActivities = pendingActivities.filter(a => {
    const dueDate = new Date(a.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dueDate >= today;
  });

  return (
    <div className="space-y-6">
      {/* Overdue Activities */}
      {overdueActivities.length > 0 && (
        <Card className="border-red-200 bg-red-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              Actividades Vencidas ({overdueActivities.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {overdueActivities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  isAdmin={isAdmin}
                  onUpdate={onUpdateActivity}
                  onDelete={onDeleteActivity}
                  onToggleComplete={onToggleComplete}
                  variant="overdue"
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Activities */}
      {upcomingActivities.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-500" />
              Actividades Pendientes ({upcomingActivities.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingActivities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  isAdmin={isAdmin}
                  onUpdate={onUpdateActivity}
                  onDelete={onDeleteActivity}
                  onToggleComplete={onToggleComplete}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Completed Activities */}
      {completedActivities.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Actividades Completadas ({completedActivities.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {completedActivities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  isAdmin={isAdmin}
                  onUpdate={onUpdateActivity}
                  onDelete={onDeleteActivity}
                  onToggleComplete={onToggleComplete}
                  variant="completed"
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}