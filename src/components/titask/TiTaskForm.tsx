import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { TiTaskWithActivities, TiTaskPriority, TiTaskStatus } from '@/types/tiTask';
import { useTiTasks } from '@/hooks/useTiTasks';
import { useToast } from '@/hooks/use-toast';
import { 
  Calendar, 
  User, 
  Building, 
  MapPin, 
  Tag, 
  Edit3, 
  Save, 
  X,
  FileText,
  Clock
} from 'lucide-react';

interface TiTaskFormProps {
  task: TiTaskWithActivities;
  isAdmin: boolean;
  onTaskUpdated?: () => void;
}

export function TiTaskForm({ task, isAdmin, onTaskUpdated }: TiTaskFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    subject: task.subject,
    description: task.description || '',
    status: task.status,
    priority: task.priority,
    category: task.category,
    assignee: task.assignee || '',
    sede: task.sede || 'Arequipa',
    area: task.area || 'Sistemas',
    tags: task.tags || []
  });
  const [isLoading, setIsLoading] = useState(false);

  const { updateTiTask } = useTiTasks();
  const { toast } = useToast();

  const handleSave = async () => {
    if (!isAdmin) return;
    
    try {
      setIsLoading(true);
      await updateTiTask(task.id, formData);
      toast({
        title: "Tarea actualizada",
        description: "Los cambios han sido guardados correctamente",
      });
      setIsEditing(false);
      onTaskUpdated?.();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la tarea",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      subject: task.subject,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      category: task.category,
      assignee: task.assignee || '',
      sede: task.sede || 'Arequipa',
      area: task.area || 'Sistemas',
      tags: task.tags || []
    });
    setIsEditing(false);
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with edit controls */}
      {isAdmin && (
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Información de la Tarea
          </h3>
          {!isEditing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Edit3 className="h-4 w-4 mr-2" />
              Editar
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={isLoading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isLoading}
              >
                <Save className="h-4 w-4 mr-2" />
                Guardar
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Información General</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="subject">Asunto</Label>
              {isEditing ? (
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="mt-1"
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-1">{task.subject}</p>
              )}
            </div>

            <div>
              <Label htmlFor="description">Descripción</Label>
              {isEditing ? (
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1 min-h-20"
                  placeholder="Descripción de la tarea..."
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                  {task.description || 'Sin descripción'}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="category">Categoría</Label>
              {isEditing ? (
                <Input
                  id="category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="mt-1"
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-1">{task.category}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Status and Priority */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Estado y Prioridad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="status">Estado</Label>
              {isEditing ? (
                <Select
                  value={formData.status}
                  onValueChange={(value: TiTaskStatus) => 
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Abierta</SelectItem>
                    <SelectItem value="in_progress">En Progreso</SelectItem>
                    <SelectItem value="resolved">Resuelta</SelectItem>
                    <SelectItem value="closed">Cerrada</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">
                  {task.status === 'open' && 'Abierta'}
                  {task.status === 'in_progress' && 'En Progreso'}
                  {task.status === 'resolved' && 'Resuelta'}
                  {task.status === 'closed' && 'Cerrada'}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="priority">Prioridad</Label>
              {isEditing ? (
                <Select
                  value={formData.priority}
                  onValueChange={(value: TiTaskPriority) => 
                    setFormData({ ...formData, priority: value })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Baja</SelectItem>
                    <SelectItem value="medium">Media</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">
                  {task.priority === 'low' && 'Baja'}
                  {task.priority === 'medium' && 'Media'}
                  {task.priority === 'high' && 'Alta'}
                  {task.priority === 'critical' && 'Crítica'}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="assignee">Asignado a</Label>
              {isEditing ? (
                <Input
                  id="assignee"
                  value={formData.assignee}
                  onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                  className="mt-1"
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-1">
                  {task.assignee || 'Sin asignar'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Ubicación
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="sede">Sede</Label>
              {isEditing ? (
                <Select
                  value={formData.sede}
                  onValueChange={(value) => setFormData({ ...formData, sede: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Arequipa">Arequipa</SelectItem>
                    <SelectItem value="Lima">Lima</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">{task.sede}</p>
              )}
            </div>

            <div>
              <Label htmlFor="area">Área</Label>
              {isEditing ? (
                <Input
                  id="area"
                  value={formData.area}
                  onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                  className="mt-1"
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-1">{task.area}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metadata */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Información Adicional
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Creado</Label>
              <p className="text-sm text-muted-foreground mt-1">
                {formatDate(task.created_at)}
              </p>
            </div>

            <div>
              <Label>Última actualización</Label>
              <p className="text-sm text-muted-foreground mt-1">
                {formatDate(task.updated_at)}
              </p>
            </div>

            <div>
              <Label>Progreso de actividades</Label>
              <p className="text-sm text-muted-foreground mt-1">
                {task.activities_progress_avg || 0}%
              </p>
            </div>

            {task.tags && task.tags.length > 0 && (
              <div>
                <Label>Etiquetas</Label>
                <div className="flex flex-wrap gap-1 mt-2">
                  {task.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}