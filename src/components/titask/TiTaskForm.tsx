import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { TiTaskWithActivities, TiTaskPriority, TiTaskStatus } from '@/types/tiTask';
import { useTiTasks } from '@/hooks/useTiTasks';
import { useToast } from '@/hooks/use-toast';
import { useUsers } from '@/hooks/useUsers';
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
  const { users, fetchUsers } = useUsers();

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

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

  const getStatusColor = (status: TiTaskStatus) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'resolved': return 'bg-green-100 text-green-800 border-green-300';
      case 'closed': return 'bg-gray-100 text-gray-800 border-gray-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPriorityColor = (priority: TiTaskPriority) => {
    switch (priority) {
      case 'low': return 'bg-green-100 text-green-800 border-green-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'critical': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusText = (status: TiTaskStatus) => {
    switch (status) {
      case 'open': return 'Abierta';
      case 'in_progress': return 'En Progreso';
      case 'resolved': return 'Resuelta';
      case 'closed': return 'Cerrada';
      default: return status;
    }
  };

  const getPriorityText = (priority: TiTaskPriority) => {
    switch (priority) {
      case 'low': return 'Baja';
      case 'medium': return 'Media';
      case 'high': return 'Alta';
      case 'critical': return 'Crítica';
      default: return priority;
    }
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
    <div className="space-y-3">
      {/* Header with edit controls */}
      {isAdmin && (
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Información de la Tarea
          </h3>
          {!isEditing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Edit3 className="h-4 w-4 mr-1" />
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
                <X className="h-4 w-4 mr-1" />
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isLoading}
              >
                <Save className="h-4 w-4 mr-1" />
                Guardar
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Header Info Section */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
            {/* Assignee */}
            <div className="flex items-center gap-2">
              <User className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Asignado a:</span>
              <Badge variant="secondary" className="text-xs">
                {task.assignee_name || 'Sin asignar'}
              </Badge>
            </div>

            {/* Created and Updated dates */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>Creado: {formatDate(task.created_at)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>Actualizado: {formatDate(task.updated_at)}</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Progreso de Actividades</Label>
              <span className="text-xs font-medium">{task.activities_progress_avg || 0}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300 ease-in-out"
                style={{ width: `${task.activities_progress_avg || 0}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form Container */}
      <Card>
        <CardContent className="p-3">
          <div className="space-y-3">
            {/* Task Code and Subject Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {/* Task Code */}
              <div className="space-y-1">
                <Label className="text-xs font-medium">Código</Label>
                <div className="flex items-center">
                  <Badge variant="outline" className="font-mono text-xs">
                    {task.code}
                  </Badge>
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1 md:col-span-3">
                <Label htmlFor="subject" className="text-xs font-medium">Asunto</Label>
                {isEditing ? (
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="h-8"
                  />
                ) : (
                  <p className="text-xs text-muted-foreground py-1.5 px-2 bg-muted/30 rounded-md">
                    {task.subject}
                  </p>
                )}
              </div>
            </div>

            {/* Status, Priority, Category Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Status */}
              <div className="space-y-1">
                <Label htmlFor="status" className="text-xs font-medium">Estado</Label>
                {isEditing ? (
                  <Select
                    value={formData.status}
                    onValueChange={(value: TiTaskStatus) => 
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger className="h-8">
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
                  <div className="flex items-center h-8">
                    <Badge className={`${getStatusColor(task.status)} text-xs`}>
                      {getStatusText(task.status)}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Priority */}
              <div className="space-y-1">
                <Label htmlFor="priority" className="text-xs font-medium">Prioridad</Label>
                {isEditing ? (
                  <Select
                    value={formData.priority}
                    onValueChange={(value: TiTaskPriority) => 
                      setFormData({ ...formData, priority: value })
                    }
                  >
                    <SelectTrigger className="h-8">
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
                  <div className="flex items-center h-8">
                    <Badge className={`${getPriorityColor(task.priority)} text-xs`}>
                      {getPriorityText(task.priority)}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Category */}
              <div className="space-y-1">
                <Label htmlFor="category" className="text-xs font-medium">Categoría</Label>
                {isEditing ? (
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Desarrollo">Desarrollo</SelectItem>
                      <SelectItem value="Soporte">Soporte</SelectItem>
                      <SelectItem value="Mantenimiento">Mantenimiento</SelectItem>
                      <SelectItem value="Infraestructura">Infraestructura</SelectItem>
                      <SelectItem value="Seguridad">Seguridad</SelectItem>
                      <SelectItem value="Base de Datos">Base de Datos</SelectItem>
                      <SelectItem value="Redes">Redes</SelectItem>
                      <SelectItem value="Hardware">Hardware</SelectItem>
                      <SelectItem value="Software">Software</SelectItem>
                      <SelectItem value="Otros">Otros</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex items-center h-8">
                    <Badge variant="outline" className="text-xs">
                      {task.category}
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            {/* Sede and Area Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Sede */}
              <div className="space-y-1">
                <Label htmlFor="sede" className="text-xs font-medium">Sede</Label>
                {isEditing ? (
                  <Select
                    value={formData.sede}
                    onValueChange={(value) => setFormData({ ...formData, sede: value })}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Arequipa">Arequipa</SelectItem>
                      <SelectItem value="Lima">Lima</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex items-center h-8">
                    <Badge variant="outline" className="text-xs">
                      {task.sede}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Area */}
              <div className="space-y-1">
                <Label htmlFor="area" className="text-xs font-medium">Área</Label>
                {isEditing ? (
                  <Input
                    id="area"
                    value={formData.area}
                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    className="h-8"
                  />
                ) : (
                  <div className="flex items-center h-8">
                    <Badge variant="outline" className="text-xs">
                      {task.area}
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <Label htmlFor="description" className="text-xs font-medium">Descripción</Label>
              {isEditing ? (
                <RichTextEditor
                  content={formData.description}
                  onChange={(content) => setFormData({ ...formData, description: content })}
                  placeholder="Descripción de la tarea..."
                />
              ) : (
                <div 
                  className="text-xs text-muted-foreground py-1.5 px-2 bg-muted/30 rounded-md min-h-16"
                  dangerouslySetInnerHTML={{ 
                    __html: task.description || '<span class="text-muted-foreground">Sin descripción</span>' 
                  }}
                />
              )}
            </div>

            {/* Asignado a */}
            <div className="space-y-1">
              <Label className="text-xs font-medium">Asignado a</Label>
              <div className="flex items-center h-8">
                <Badge variant="secondary" className="text-xs">
                  {task.assignee_name || 'Sin asignar'}
                </Badge>
              </div>
            </div>

            {/* Tags */}
            {task.tags && task.tags.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs font-medium flex items-center gap-1">
                  <Tag className="h-3 w-3 text-muted-foreground" />
                  Etiquetas
                </Label>
                <div className="flex flex-wrap gap-1">
                  {task.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs px-2 py-0">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}