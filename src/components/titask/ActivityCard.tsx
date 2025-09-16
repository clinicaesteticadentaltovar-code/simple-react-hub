import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Calendar, Clock, Edit2, Trash2, Check, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { TiTaskActivity } from '@/types/tiTask';
import { format, parseISO, isToday, isPast } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';

interface ActivityCardProps {
  activity: TiTaskActivity;
  isAdmin: boolean;
  onUpdate: (activityId: string, updates: Partial<TiTaskActivity>) => Promise<void>;
  onDelete: (activityId: string) => Promise<void>;
  onToggleComplete: (activity: TiTaskActivity) => Promise<void>;
}

export function ActivityCard({ activity, isAdmin, onUpdate, onDelete, onToggleComplete }: ActivityCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const [editData, setEditData] = useState({
    description: activity.description,
    due_date: activity.due_date,
    end_time: activity.end_time || '',
    progress: activity.progress
  });

  const isDueToday = isToday(parseISO(activity.due_date));
  const isOverdue = isPast(parseISO(activity.due_date)) && !activity.completed;

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editData.description.trim()) {
      toast({
        title: "Error",
        description: "La descripción es obligatoria",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      await onUpdate(activity.id, {
        ...editData,
        description: editData.description.trim()
      });
      setIsEditing(false);
      toast({
        title: "Éxito",
        description: "Actividad actualizada correctamente"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la actividad",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      await onDelete(activity.id);
      toast({
        title: "Éxito",
        description: "Actividad eliminada correctamente"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la actividad",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleComplete = async () => {
    setIsLoading(true);
    try {
      await onToggleComplete(activity);
      toast({
        title: "Éxito",
        description: activity.completed ? "Actividad marcada como pendiente" : "Actividad completada"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado de la actividad",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = () => {
    if (activity.completed) {
      return (
        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Completada
        </Badge>
      );
    }
    
    if (isOverdue) {
      return (
        <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
          <AlertCircle className="h-3 w-3 mr-1" />
          Vencida
        </Badge>
      );
    }
    
    if (activity.progress > 0) {
      return (
        <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
          <Clock className="h-3 w-3 mr-1" />
          En progreso
        </Badge>
      );
    }
    
    return (
      <Badge variant="outline">
        <Clock className="h-3 w-3 mr-1" />
        Pendiente
      </Badge>
    );
  };

  const isEditingDueToday = editData.due_date && isToday(parseISO(editData.due_date));

  return (
    <Card className={`transition-all ${activity.completed ? 'opacity-75' : ''} ${isOverdue ? 'border-red-200 dark:border-red-800' : ''}`}>
      <CardContent className="pt-4">
        {isEditing ? (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <Label>Descripción</Label>
              <Textarea
                value={editData.description}
                onChange={(e) => setEditData(prev => ({ ...prev, description: e.target.value }))}
                className="min-h-[80px] resize-none"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Fecha límite</Label>
                <Input
                  type="date"
                  value={editData.due_date}
                  onChange={(e) => setEditData(prev => ({ ...prev, due_date: e.target.value }))}
                />
              </div>
              
              {isEditingDueToday && (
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
                type="range"
                min="0"
                max="100"
                step="5"
                value={editData.progress}
                onChange={(e) => setEditData(prev => ({ ...prev, progress: parseInt(e.target.value) }))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={isLoading}>
                <Check className="h-4 w-4 mr-1" />
                {isLoading ? 'Guardando...' : 'Guardar'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  setEditData({
                    description: activity.description,
                    due_date: activity.due_date,
                    end_time: activity.end_time || '',
                    progress: activity.progress
                  });
                }}
              >
                <X className="h-4 w-4 mr-1" />
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-sm">#{activity.activity_number}</span>
                  {getStatusBadge()}
                </div>
                <p className="text-sm leading-relaxed mb-3">{activity.description}</p>
                
                {/* Date and Time Info */}
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span className={isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                      {format(parseISO(activity.due_date), 'dd/MM/yyyy', { locale: es })}
                    </span>
                  </div>
                  {activity.end_time && isDueToday && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {activity.end_time}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Action Buttons */}
              {isAdmin && (
                <div className="flex gap-1 ml-4">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditing(true)}
                    disabled={isLoading}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost" disabled={isLoading}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar actividad?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta acción no se puede deshacer. Se eliminará permanentemente la actividad #{activity.activity_number}.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>
                          Eliminar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
            
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progreso</span>
                <span className="font-medium">{activity.progress}%</span>
              </div>
              <Progress value={activity.progress} className="h-2" />
            </div>
            
            {/* Toggle Complete Button */}
            {isAdmin && (
              <div className="pt-2 border-t">
                <Button
                  size="sm"
                  variant={activity.completed ? "outline" : "default"}
                  onClick={handleToggleComplete}
                  disabled={isLoading}
                  className="w-full"
                >
                  {activity.completed ? (
                    <>
                      <X className="h-4 w-4 mr-2" />
                      Marcar como pendiente
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Marcar como completada
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}