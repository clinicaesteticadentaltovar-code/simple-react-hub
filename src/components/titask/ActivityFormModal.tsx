import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTiTaskActivities } from '@/hooks/useTiTaskActivities';
import { useToast } from '@/hooks/use-toast';
import { Plus, Clock, Calendar, Edit } from 'lucide-react';
import { getTodayDateString } from '@/utils/dateUtils';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface ActivityFormModalProps {
  taskId: string;
  activityId?: string;
  isOpen: boolean;
  onClose: () => void;
  onActivityAdded: () => void;
}

export function ActivityFormModal({ taskId, activityId, isOpen, onClose, onActivityAdded }: ActivityFormModalProps) {
  const [formData, setFormData] = useState({
    description: '',
    dueDate: '',
    endTime: '',
    progress: 0
  });
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  // Helper functions for 12-hour format
  const convertTo12Hour = (time24: string) => {
    if (!time24) return '';
    const [hours, minutes] = time24.split(':');
    const hour12 = parseInt(hours) % 12 || 12;
    const ampm = parseInt(hours) >= 12 ? 'PM' : 'AM';
    return `${hour12.toString().padStart(2, '0')}:${minutes} ${ampm}`;
  };

  const convertTo24Hour = (time12: string) => {
    if (!time12) return '';
    const [time, ampm] = time12.split(' ');
    const [hours, minutes] = time.split(':');
    let hour24 = parseInt(hours);
    if (ampm === 'PM' && hour24 !== 12) hour24 += 12;
    if (ampm === 'AM' && hour24 === 12) hour24 = 0;
    return `${hour24.toString().padStart(2, '0')}:${minutes}`;
  };
  const [isLoading, setIsLoading] = useState(false);

  const { activities, addActivity, updateActivity } = useTiTaskActivities(taskId);
  const { toast } = useToast();

  const isEditing = !!activityId;

  // Load activity data when editing
  useEffect(() => {
    if (isEditing && activityId && activities.length > 0) {
      const activity = activities.find(a => a.id === activityId);
      if (activity) {
        const activityDate = activity.due_date ? parse(activity.due_date, 'yyyy-MM-dd', new Date()) : undefined;
        setFormData({
          description: activity.description,
          dueDate: activity.due_date,
          endTime: convertTo12Hour(activity.end_time || ''),
          progress: activity.progress
        });
        setSelectedDate(activityDate);
      }
    }
  }, [isEditing, activityId, activities]);

  const handleClose = () => {
    setFormData({
      description: '',
      dueDate: '',
      endTime: '',
      progress: 0
    });
    setSelectedDate(undefined);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.description.trim()) {
      toast({
        title: "Campos requeridos",
        description: "La descripción es obligatoria",
        variant: "destructive",
      });
      return;
    }

    if (!formData.dueDate) {
      toast({
        title: "Campos requeridos",
        description: "La fecha planificada es obligatoria",
        variant: "destructive",
      });
      return;
    }

    // Additional client-side validation for date (only for new activities)
    if (!isEditing) {
      // Check admin setting for allowing past due dates
      const { data: allowPastDueDateSetting } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'admin_titask_allow_past_due_date_enabled')
        .single();

      const allowPastDueDate = allowPastDueDateSetting?.value === 'true' || allowPastDueDateSetting?.value === true;
      
      const today = getTodayDateString();
      if (!allowPastDueDate && formData.dueDate < today) {
        toast({
          title: "Error de validación",
          description: "La fecha planificada no puede ser anterior a hoy",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      setIsLoading(true);
      
      let result;
      if (isEditing && activityId) {
        result = await updateActivity(activityId, {
          description: formData.description.trim(),
          due_date: formData.dueDate,
          progress: formData.progress,
          end_time: convertTo24Hour(formData.endTime) || undefined
        });
      } else {
        result = await addActivity(
          taskId,
          formData.description.trim(),
          formData.dueDate,
          formData.progress,
          convertTo24Hour(formData.endTime) || undefined
        );
      }

      if (result) {
        setFormData({
          description: '',
          dueDate: '',
          endTime: '',
          progress: 0
        });
        
        onActivityAdded();
        onClose();
      }
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} activity:`, error);
      toast({
        title: "Error",
        description: `No se pudo ${isEditing ? 'actualizar' : 'crear'} la actividad`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const isDueDateTodayOrFuture = () => {
    if (!formData.dueDate) return false;
    const today = getTodayDateString();
    return formData.dueDate >= today;
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      const dateString = format(date, 'yyyy-MM-dd');
      setFormData({ ...formData, dueDate: dateString, endTime: '' });
    } else {
      setFormData({ ...formData, dueDate: '', endTime: '' });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Edit className="h-5 w-5" />
                Editar Actividad
              </>
            ) : (
              <>
                <Plus className="h-5 w-5" />
                Nueva Actividad
              </>
            )}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4">
            <div>
              <Label htmlFor="description">Descripción *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe la actividad a realizar..."
                className="mt-1"
                required
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Fecha Planificada *
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal mt-1",
                        !selectedDate && "text-muted-foreground"
                      )}
                    >
                      <Calendar className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, 'dd/MM/yyyy', { locale: es }) : <span>Seleccionar fecha</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateSelect}
                      disabled={(date) => !isEditing && date < new Date()}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {isDueDateTodayOrFuture() && (
                <div>
                  <Label htmlFor="endTime" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Hora Planificada
                  </Label>
                  <select
                    id="endTime"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Seleccionar hora</option>
                    {Array.from({ length: 96 }, (_, i) => {
                      const totalMinutes = i * 15;
                      const hours24 = Math.floor(totalMinutes / 60);
                      const minutes = totalMinutes % 60;
                      const hours12 = hours24 === 0 ? 12 : hours24 > 12 ? hours24 - 12 : hours24;
                      const ampm = hours24 < 12 ? 'AM' : 'PM';
                      const timeValue = `${hours12.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${ampm}`;
                      return (
                        <option key={i} value={timeValue}>
                          {timeValue}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>

            <div>
              <Label>Progreso inicial</Label>
              <div className="mt-2 space-y-3">
                <Slider
                  value={[formData.progress]}
                  onValueChange={(value) => setFormData({ ...formData, progress: value[0] })}
                  max={100}
                  step={5}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>0%</span>
                  <span className="font-medium">{formData.progress}%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
            >
              {isLoading 
                ? (isEditing ? 'Guardando...' : 'Creando...') 
                : (isEditing ? 'Guardar Cambios' : 'Crear Actividad')
              }
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}