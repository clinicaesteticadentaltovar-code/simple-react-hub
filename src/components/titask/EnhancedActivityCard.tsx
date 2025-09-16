import React, { useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Calendar, Clock, Edit2, Trash2, Check, X, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { TiTaskActivity } from '@/types/tiTask';
import { format, parseISO, isToday, isPast, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';

interface EnhancedActivityCardProps {
  activity: TiTaskActivity;
  isAdmin: boolean;
  onUpdate: (activityId: string, updates: Partial<TiTaskActivity>) => Promise<void>;
  onDelete: (activityId: string) => Promise<void>;
  onToggleComplete: (activity: TiTaskActivity) => Promise<void>;
}

interface ValidationErrors {
  description?: string;
  due_date?: string;
  progress?: string;
}

export function EnhancedActivityCard({ activity, isAdmin, onUpdate, onDelete, onToggleComplete }: EnhancedActivityCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const { toast } = useToast();

  const [editData, setEditData] = useState({
    description: activity.description,
    due_date: activity.due_date,
    end_time: activity.end_time || '',
    progress: activity.progress
  });

  const validateForm = useCallback((): boolean => {
    const errors: ValidationErrors = {};

    // Validate description
    if (!editData.description.trim()) {
      errors.description = 'La descripción es obligatoria';
    } else if (editData.description.trim().length < 10) {
      errors.description = 'La descripción debe tener al menos 10 caracteres';
    }

    // Validate due date
    if (!editData.due_date) {
      errors.due_date = 'La fecha límite es obligatoria';
    } else {
      const selectedDate = parseISO(editData.due_date);
      if (!isValid(selectedDate)) {
        errors.due_date = 'Fecha inválida';
      } else {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        selectedDate.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
          errors.due_date = 'La fecha límite no puede ser anterior a hoy';
        }
      }
    }

    // Validate progress
    if (editData.progress < 0 || editData.progress > 100) {
      errors.progress = 'El progreso debe estar entre 0 y 100';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [editData]);

  const isDueToday = editData.due_date ? isToday(parseISO(editData.due_date)) : false;
  const isOverdue = isPast(parseISO(activity.due_date)) && !activity.completed;
  const isActivityDueToday = isToday(parseISO(activity.due_date));

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        title: "Error de validación",
        description: "Corrige los errores antes de continuar",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      await onUpdate(activity.id, {
        ...editData,
        description: editData.description.trim(),
        end_time: editData.end_time || null
      });
      setIsEditing(false);
      setValidationErrors({});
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
    if (activity.progress > 0) {
      toast({
        title: "Confirmación requerida",
        description: "Esta actividad tiene progreso registrado. ¿Estás seguro de eliminarla?",
        variant: "destructive"
      });
    }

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
    if (!activity.completed && activity.progress < 100) {
      toast({
        title: "Información",
        description: "Se marcará el progreso al 100% al completar la actividad",
      });
    }

    setIsLoading(true);
    try {
      await onToggleComplete(activity);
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

  const resetForm = () => {
    setEditData({
      description: activity.description,
      due_date: activity.due_date,
      end_time: activity.end_time || '',
      progress: activity.progress
    });
    setValidationErrors({});
    setIsEditing(false);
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
          En progreso ({activity.progress}%)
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

  return (
    <Card className={`transition-all duration-200 ${activity.completed ? 'opacity-75 bg-green-50 dark:bg-green-900/10' : ''} ${isOverdue ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/10' : ''}`}>
      <CardContent className="pt-4">
        {isEditing ? (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <Label>Descripción *</Label>
              <Textarea
                value={editData.description}
                onChange={(e) => setEditData(prev => ({ ...prev, description: e.target.value }))}
                className={`min-h-[80px] resize-none ${validationErrors.description ? 'border-red-500' : ''}`}
                placeholder="Describe detalladamente la actividad..."
              />
              {validationErrors.description && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.description}</p>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Fecha límite *</Label>
                <Input
                  type="date"
                  value={editData.due_date}
                  onChange={(e) => setEditData(prev => ({ ...prev, due_date: e.target.value }))}
                  className={validationErrors.due_date ? 'border-red-500' : ''}
                  min={new Date().toISOString().split('T')[0]}
                />
                {validationErrors.due_date && (
                  <p className="text-sm text-red-600 mt-1">{validationErrors.due_date}</p>
                )}
              </div>
              
              {isDueToday && (
                <div>
                  <Label>Hora de término</Label>
                  <Input
                    type="time"
                    value={editData.end_time}
                    onChange={(e) => setEditData(prev => ({ ...prev, end_time: e.target.value }))}
                    placeholder="Opcional"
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
                <span className="font-medium">{editData.progress}%</span>
                <span>100%</span>
              </div>
              {validationErrors.progress && (
                <p className="text-sm text-red-600 mt-1">{validationErrors.progress}</p>
              )}
            </div>
            
            <div className="flex gap-2 pt-2">
              <Button type="submit" size="sm" disabled={isLoading}>
                <Save className="h-4 w-4 mr-1" />
                {isLoading ? 'Guardando...' : 'Guardar'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetForm}
                disabled={isLoading}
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
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-sm">#{activity.activity_number}</span>
                  {getStatusBadge()}
                </div>
                <p className="text-sm leading-relaxed mb-3 break-words">{activity.description}</p>
                
                {/* Date and Time Info */}
                <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span className={isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                      {format(parseISO(activity.due_date), 'dd/MM/yyyy', { locale: es })}
                    </span>
                  </div>
                  {activity.end_time && isActivityDueToday && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {activity.end_time}
                    </div>
                  )}
                  {activity.completed_at && (
                    <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                      <CheckCircle2 className="h-3 w-3" />
                      Completada: {format(parseISO(activity.completed_at), 'dd/MM/yyyy HH:mm', { locale: es })}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Action Buttons */}
              {isAdmin && (
                <div className="flex gap-1 ml-4 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditing(true)}
                    disabled={isLoading}
                    title="Editar actividad"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost" disabled={isLoading} title="Eliminar actividad">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar actividad?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta acción no se puede deshacer. Se eliminará permanentemente la actividad #{activity.activity_number}.
                          {activity.progress > 0 && (
                            <span className="block mt-2 text-yellow-600 dark:text-yellow-400 font-medium">
                              ⚠️ Esta actividad tiene un progreso del {activity.progress}%.
                            </span>
                          )}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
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
              <Progress 
                value={activity.progress} 
                className={`h-2 ${activity.completed ? 'opacity-75' : ''}`}
              />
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