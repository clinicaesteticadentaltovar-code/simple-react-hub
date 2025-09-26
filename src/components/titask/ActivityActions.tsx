import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TiTaskActivity } from '@/types/tiTask';
import { Edit3, Trash2, Save, X } from 'lucide-react';

interface ActivityActionsProps {
  activity: TiTaskActivity;
  isAdmin: boolean;
  isEditing: boolean;
  isUpdating?: boolean;
  isDeleting?: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => Promise<void>;
  onDelete: () => Promise<void>;
}

export function ActivityActions({
  activity,
  isAdmin,
  isEditing,
  isUpdating = false,
  isDeleting = false,
  onEdit,
  onCancel,
  onSave,
  onDelete
}: ActivityActionsProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isAdmin) {
    return null;
  }

  const handleSave = async () => {
    try {
      setIsProcessing(true);
      await onSave();
    } catch (error) {
      console.error('Error saving activity:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('¿Estás seguro de eliminar esta actividad?')) {
      try {
        setIsProcessing(true);
        await onDelete();
      } catch (error) {
        console.error('Error deleting activity:', error);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const isDisabled = isUpdating || isDeleting || isProcessing;

  if (isEditing) {
    return (
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={isDisabled}
          className="h-8 w-8 p-0"
          title="Cancelar edición"
        >
          <X className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSave}
          disabled={isDisabled}
          className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
          title="Guardar cambios"
        >
          <Save className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={onEdit}
        disabled={isDisabled}
        className="h-8 w-8 p-0"
        title="Editar actividad"
      >
        <Edit3 className="h-3 w-3" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleDelete}
        disabled={isDisabled}
        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
        title="Eliminar actividad"
      >
        <Trash2 className="h-3 w-3" />
      </Button>
    </div>
  );
}