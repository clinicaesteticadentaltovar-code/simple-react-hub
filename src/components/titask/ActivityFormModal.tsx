import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { useTiTaskActivities } from '@/hooks/useTiTaskActivities';
import { useToast } from '@/hooks/use-toast';
import { Plus, Clock, Calendar } from 'lucide-react';

interface ActivityFormModalProps {
  taskId: string;
  isOpen: boolean;
  onClose: () => void;
  onActivityAdded: () => void;
}

export function ActivityFormModal({ taskId, isOpen, onClose, onActivityAdded }: ActivityFormModalProps) {
  const [formData, setFormData] = useState({
    description: '',
    dueDate: '',
    endTime: '',
    progress: 0
  });
  const [isLoading, setIsLoading] = useState(false);

  const { addActivity } = useTiTaskActivities(taskId);
  const { toast } = useToast();

  // Helper function to get today's date in YYYY-MM-DD format (local timezone)
  const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleClose = () => {
    setFormData({
      description: '',
      dueDate: '',
      endTime: '',
      progress: 0
    });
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
        description: "La fecha límite es obligatoria",
        variant: "destructive",
      });
      return;
    }

    // Additional client-side validation for date
    const today = getTodayDateString();
    if (formData.dueDate < today) {
      toast({
        title: "Error de validación",
        description: "La fecha límite no puede ser anterior a hoy",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const result = await addActivity(
        taskId,
        formData.description.trim(),
        formData.dueDate,
        formData.progress,
        formData.endTime || undefined
      );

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
      console.error('Error creating activity:', error);
      toast({
        title: "Error",
        description: "No se pudo crear la actividad",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const isDueDateToday = () => {
    if (!formData.dueDate) return false;
    const today = getTodayDateString();
    return formData.dueDate === today;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Nueva Actividad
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
                <Label htmlFor="dueDate" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Fecha límite *
                </Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="mt-1"
                  required
                  min={getTodayDateString()}
                />
              </div>

              {isDueDateToday() && (
                <div>
                  <Label htmlFor="endTime" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Hora límite (opcional)
                  </Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="mt-1"
                  />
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
              {isLoading ? 'Creando...' : 'Crear Actividad'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}