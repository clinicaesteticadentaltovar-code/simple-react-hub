import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { TiTaskWithActivities } from '@/types/tiTask';
import { TaskInfoSection } from './titask/TaskInfoSection';
import { ActivitiesList } from './titask/ActivitiesList';
import { AddTiTaskActivityModal } from './titask/AddTiTaskActivityModal';
import { useTiTaskActivities } from '@/hooks/useTiTaskActivities';
import { useUserPermissions } from '@/hooks/useUserPermissions';

interface TiTaskDetailsModalProps {
  task: TiTaskWithActivities | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TiTaskDetailsModal({ task, isOpen, onClose }: TiTaskDetailsModalProps) {
  const { hasAccess } = useUserPermissions();
  const isAdmin = hasAccess('ti-tasks');
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);

  const {
    activities,
    isLoading,
    addActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
    loadActivities
  } = useTiTaskActivities(task?.id);

  useEffect(() => {
    if (task?.id) {
      loadActivities(task.id);
    }
  }, [task?.id, loadActivities]);

  const handleAddActivity = async (
    taskId: string,
    description: string,
    dueDate: string,
    progress: number,
    endTime?: string
  ) => {
    await addActivity(taskId, description, dueDate, progress, endTime);
    // Reload activities after adding
    await loadActivities(taskId);
  };

  if (!task) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[95vh] p-0">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <span>Detalles de Tarea - {task.subject}</span>
            <Badge variant="outline" className="ml-2">
              {task.code}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6 py-4">
          <div className="space-y-6">
            {/* Task Overview */}
            <TaskInfoSection task={task} />

            {/* Progress Overview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Progreso General</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Actividades completadas</span>
                    <span className="text-muted-foreground">
                      {activities.filter(a => a.completed).length} de {activities.length}
                    </span>
                  </div>
                  <Progress 
                    value={task.activities_progress_avg || 0} 
                    className="h-3"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>0%</span>
                    <span className="font-medium">{task.activities_progress_avg || 0}%</span>
                    <span>100%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Add Activity Button - Only for admins */}
            {isAdmin && (
              <Card>
                <CardContent className="pt-6">
                  <Button 
                    onClick={() => setShowAddActivityModal(true)} 
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar Nueva Actividad
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Activities List */}
            <ActivitiesList
              activities={activities}
              isLoading={isLoading}
              isAdmin={isAdmin}
              onUpdateActivity={async (activityId, updates) => {
                await updateActivity(activityId, updates);
              }}
              onDeleteActivity={(activityId) => deleteActivity(activityId, task.id)}
              onToggleComplete={async (activity) => {
                await toggleComplete(activity);
              }}
            />
          </div>
        </ScrollArea>
      </DialogContent>

      {/* Add Activity Modal */}
      <AddTiTaskActivityModal
        isOpen={showAddActivityModal}
        onClose={() => setShowAddActivityModal(false)}
        taskId={task.id}
        onAddActivity={handleAddActivity}
      />
    </Dialog>
  );
}