import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ActivityFormModal } from './ActivityFormModal';
import { ActivityList } from './ActivityList';
import { useTiTaskActivities } from '@/hooks/useTiTaskActivities';
import { 
  Plus, 
  Activity, 
  CheckCircle2, 
  Clock, 
  TrendingUp,
  AlertTriangle
} from 'lucide-react';

interface ActivityManagerProps {
  taskId: string;
  isAdmin: boolean;
}

export function ActivityManager({ taskId, isAdmin }: ActivityManagerProps) {
  const [showFormModal, setShowFormModal] = useState(false);
  const {
    activities,
    isLoading,
    updateActivity,
    deleteActivity,
    toggleComplete,
    loadActivities
  } = useTiTaskActivities(taskId);

  useEffect(() => {
    if (taskId) {
      loadActivities(taskId);
    }
  }, [taskId, loadActivities]);

  const handleActivityAdded = async () => {
    await loadActivities(taskId);
  };

  const completedCount = activities.filter(a => a.completed).length;
  const totalCount = activities.length;
  const averageProgress = totalCount > 0 
    ? Math.round(activities.reduce((sum, a) => sum + a.progress, 0) / totalCount)
    : 0;
  
  const overdueActivities = activities.filter(a => {
    if (a.completed) return false;
    const dueDate = new Date(a.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dueDate < today;
  }).length;

  return (
    <>
      <div className="flex flex-col h-full">
        {/* Header with stats */}
        <div className="p-4 border-b bg-muted/30">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Gestión de Actividades
            </h3>
            {isAdmin && (
              <Button
                onClick={() => setShowFormModal(true)}
                size="sm"
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Nueva Actividad
              </Button>
            )}
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-100">
                    <Activity className="h-3 w-3 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{totalCount}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-green-100">
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{completedCount}</p>
                    <p className="text-xs text-muted-foreground">Completadas</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-orange-100">
                    <Clock className="h-3 w-3 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{totalCount - completedCount}</p>
                    <p className="text-xs text-muted-foreground">Pendientes</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-red-100">
                    <AlertTriangle className="h-3 w-3 text-red-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{overdueActivities}</p>
                    <p className="text-xs text-muted-foreground">Vencidas</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Progress Overview */}
          {totalCount > 0 && (
            <Card className="mt-3">
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Progreso General</span>
                  <span className="text-sm text-muted-foreground">{averageProgress}%</span>
                </div>
                <Progress value={averageProgress} className="h-2" />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>{completedCount} de {totalCount} completadas</span>
                  <span>Promedio: {averageProgress}%</span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Activities List */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-4">
              <ActivityList
                activities={activities}
                isLoading={isLoading}
                isAdmin={isAdmin}
                onUpdateActivity={updateActivity}
                onDeleteActivity={(activityId) => deleteActivity(activityId, taskId)}
                onToggleComplete={toggleComplete}
              />
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Activity Form Modal */}
      <ActivityFormModal
        taskId={taskId}
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        onActivityAdded={handleActivityAdded}
      />
    </>
  );
}