import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ActivityCard } from './ActivityCard';
import { EnhancedActivityCard } from './EnhancedActivityCard';
import { TiTaskActivity } from '@/types/tiTask';
import { CheckCircle2, Clock } from 'lucide-react';

interface ActivitiesListProps {
  activities: TiTaskActivity[];
  isLoading: boolean;
  isAdmin: boolean;
  onUpdateActivity: (activityId: string, updates: Partial<TiTaskActivity>) => Promise<void>;
  onDeleteActivity: (activityId: string) => Promise<void>;
  onToggleComplete: (activity: TiTaskActivity) => Promise<void>;
}

export function ActivitiesList({
  activities,
  isLoading,
  isAdmin,
  onUpdateActivity,
  onDeleteActivity,
  onToggleComplete
}: ActivitiesListProps) {
  const completedActivities = activities.filter(a => a.completed);
  const pendingActivities = activities.filter(a => !a.completed);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="h-4 w-4 animate-spin" />
            Cargando actividades...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending Activities */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-orange-500" />
            Actividades Pendientes ({pendingActivities.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingActivities.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No hay actividades pendientes</p>
            </div>
          ) : (
            <div className="space-y-4">
            {pendingActivities.map((activity) => (
              <EnhancedActivityCard
                key={activity.id}
                activity={activity}
                isAdmin={isAdmin}
                onUpdate={onUpdateActivity}
                onDelete={onDeleteActivity}
                onToggleComplete={onToggleComplete}
              />
            ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Completed Activities */}
      {completedActivities.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Actividades Completadas ({completedActivities.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
            {completedActivities.map((activity) => (
              <EnhancedActivityCard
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

      {activities.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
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
      )}
    </div>
  );
}