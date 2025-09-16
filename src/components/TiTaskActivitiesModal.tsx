import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Calendar, Clock, Edit2, Trash2, Check, X } from 'lucide-react';
import { TiTaskWithActivities, TiTaskActivity } from '@/types/tiTask';
import { useTiTaskActivities } from '@/hooks/useTiTaskActivities';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { format, parseISO, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface TiTaskActivitiesModalProps {
  task: TiTaskWithActivities | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TiTaskActivitiesModal({ task, isOpen, onClose }: TiTaskActivitiesModalProps) {
  const [isAddingActivity, setIsAddingActivity] = useState(false);
  const [editingActivity, setEditingActivity] = useState<TiTaskActivity | null>(null);
  const { hasAccess } = useUserPermissions();
  const isAdmin = hasAccess('ti-tasks');

  const {
    activities,
    isLoading,
    addActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
    loadActivities
  } = useTiTaskActivities(task?.id);

  const [newActivity, setNewActivity] = useState({
    description: '',
    dueDate: '',
    endTime: '',
    progress: 0
  });

  useEffect(() => {
    if (task?.id) {
      loadActivities(task.id);
    }
  }, [task?.id, loadActivities]);

  // Reset states when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setIsAddingActivity(false);
      setEditingActivity(null);
      setNewActivity({ description: '', dueDate: '', endTime: '', progress: 0 });
    }
  }, [isOpen]);

  if (!task) return null;

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.id || !newActivity.description || !newActivity.dueDate) return;

    await addActivity(
      task.id,
      newActivity.description,
      newActivity.dueDate,
      newActivity.progress,
      newActivity.endTime || undefined
    );

    setNewActivity({ description: '', dueDate: '', endTime: '', progress: 0 });
    setIsAddingActivity(false);
  };

  const handleUpdateActivity = async (activity: TiTaskActivity, updates: Partial<TiTaskActivity>) => {
    await updateActivity(activity.id, updates);
    setEditingActivity(null);
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!task.id) return;
    await deleteActivity(activityId, task.id);
  };

  const getActivityStatus = (activity: TiTaskActivity) => {
    if (activity.completed) {
      return { status: 'Completada', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' };
    }
    if (activity.progress > 0) {
      return { status: 'En progreso', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' };
    }
    return { status: 'Pendiente', color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300' };
  };

  const ActivityEditForm = ({ activity }: { activity: TiTaskActivity }) => {
    const [editData, setEditData] = useState({
      description: activity.description,
      due_date: activity.due_date,
      end_time: activity.end_time || '',
      progress: activity.progress
    });

    const isDueToday = isToday(parseISO(activity.due_date));

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleUpdateActivity(activity, editData);
        }}
        className="space-y-3"
      >
        <div>
          <Label>Descripción</Label>
          <Textarea
            value={editData.description}
            onChange={(e) => setEditData(prev => ({ ...prev, description: e.target.value }))}
            className="min-h-[60px]"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Fecha límite</Label>
            <Input
              type="date"
              value={editData.due_date}
              onChange={(e) => setEditData(prev => ({ ...prev, due_date: e.target.value }))}
            />
          </div>
          
          {isDueToday && (
            <div>
              <Label>Hora de término</Label>
              <Input
                type="time"
                value={editData.end_time}
                onChange={(e) => setEditData(prev => ({ ...prev, end_time: e.target.value }))}
              />
            </div>
          )}
        </div>
        
        <div>
          <Label>Progreso: {editData.progress}%</Label>
          <Input
            type="number"
            min="0"
            max="100"
            value={editData.progress}
            onChange={(e) => setEditData(prev => ({ ...prev, progress: parseInt(e.target.value) || 0 }))}
          />
        </div>
        
        <div className="flex gap-2">
          <Button type="submit" size="sm">
            <Check className="h-4 w-4 mr-1" />
            Guardar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditingActivity(null)}
          >
            <X className="h-4 w-4 mr-1" />
            Cancelar
          </Button>
        </div>
      </form>
    );
  };

  const isDueDateToday = newActivity.dueDate && isToday(parseISO(newActivity.dueDate));

  const handleModalClose = () => {
    setIsAddingActivity(false);
    setEditingActivity(null);
    setNewActivity({ description: '', dueDate: '', endTime: '', progress: 0 });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Actividades - {task.subject}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Task Info */}
          <div className="bg-muted/50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium">{task.code}</h3>
              <Badge variant="outline">
                Progreso general: {task.activities_progress_avg || 0}%
              </Badge>
            </div>
            <Progress value={task.activities_progress_avg || 0} className="mb-2" />
            <p className="text-sm text-muted-foreground">{task.description}</p>
          </div>

          {/* Add Activity Form */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  {isAddingActivity ? 'Nueva Actividad' : 'Agregar Actividad'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isAddingActivity ? (
                  <form onSubmit={handleAddActivity} className="space-y-4">
                    <div>
                      <Label>Descripción de la actividad *</Label>
                      <Textarea
                        value={newActivity.description}
                        onChange={(e) => setNewActivity(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe la actividad a realizar..."
                        required
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Fecha límite *</Label>
                        <Input
                          type="date"
                          value={newActivity.dueDate}
                          onChange={(e) => setNewActivity(prev => ({ ...prev, dueDate: e.target.value }))}
                          required
                        />
                      </div>
                      
                      {isDueDateToday && (
                        <div>
                          <Label>Hora de término</Label>
                          <Input
                            type="time"
                            value={newActivity.endTime}
                            onChange={(e) => setNewActivity(prev => ({ ...prev, endTime: e.target.value }))}
                          />
                        </div>
                      )}
                    </div>
                    
                    <div>
                      <Label>Progreso inicial: {newActivity.progress}%</Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={newActivity.progress}
                        onChange={(e) => setNewActivity(prev => ({ ...prev, progress: parseInt(e.target.value) || 0 }))}
                      />
                    </div>
                    
                    <div className="flex gap-2">
                      <Button type="submit">Agregar Actividad</Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsAddingActivity(false);
                          setNewActivity({ description: '', dueDate: '', endTime: '', progress: 0 });
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Button onClick={() => setIsAddingActivity(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar Nueva Actividad
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Activities List */}
          <div className="space-y-4">
            <h3 className="font-medium">
              Actividades ({activities.length})
            </h3>
            
            {isLoading ? (
              <div className="text-center py-4">Cargando actividades...</div>
            ) : activities.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No hay actividades registradas
              </div>
            ) : (
              activities.map((activity) => {
                const status = getActivityStatus(activity);
                const isDueToday = isToday(parseISO(activity.due_date));
                
                return (
                  <Card key={activity.id}>
                    <CardContent className="pt-4">
                      {editingActivity?.id === activity.id ? (
                        <ActivityEditForm activity={activity} />
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="font-medium">#{activity.activity_number}</span>
                                <Badge variant="outline" className={status.color}>
                                  {status.status}
                                </Badge>
                              </div>
                              <p className="text-sm mb-2">{activity.description}</p>
                              
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {format(parseISO(activity.due_date), 'dd/MM/yyyy', { locale: es })}
                                </div>
                                {activity.end_time && isDueToday && (
                                  <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {activity.end_time}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            {isAdmin && (
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingActivity(activity)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button size="sm" variant="ghost">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>¿Eliminar actividad?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Esta acción no se puede deshacer. Se eliminará permanentemente la actividad.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDeleteActivity(activity.id)}>
                                        Eliminar
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span>Progreso</span>
                              <span>{activity.progress}%</span>
                            </div>
                            <Progress value={activity.progress} className="h-2" />
                          </div>
                          
                          {isAdmin && (
                            <div className="flex gap-2 pt-2">
                              <Button
                                size="sm"
                                variant={activity.completed ? "outline" : "default"}
                                onClick={() => toggleComplete(activity)}
                              >
                                {activity.completed ? 'Marcar pendiente' : 'Marcar completada'}
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}