import { useState } from "react";
import { Calendar, CheckSquare, Plus, Trash2, Edit, Clock } from "lucide-react";
import { format, isToday } from "date-fns";
import { getTodayDateString, normalizeDateString, formatDateSafe, formatTimeTo12Hour } from "@/utils/dateUtils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { useTicketActivities, TicketActivity } from "@/hooks/useTicketActivities";
import { useAuth } from "@/hooks/useAuth";

const getActivityStatus = (progress: number) => {
  if (progress === 0) return { status: "Pendiente", variant: "secondary" as const };
  if (progress >= 1 && progress < 50) return { status: "En Progreso", variant: "outline" as const };
  if (progress >= 50 && progress < 85) return { status: "Por Terminar", variant: "default" as const };
  return { status: "Terminado", variant: "default" as const };
};

interface TicketActivitiesModalProps {
  ticket: {
    id: string;
    code: string;
    subject: string;
  };
  open: boolean;
  onClose: () => void;
}

export const TicketActivitiesModal = ({ ticket, open, onClose }: TicketActivitiesModalProps) => {
  const { activities, isLoading, addActivity, deleteActivity, toggleComplete, updateActivity } = useTicketActivities(ticket.id);
  const { user } = useAuth();
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDescription, setNewDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState<Date>();
  const [newEndTime, setNewEndTime] = useState("");
  const [newProgress, setNewProgress] = useState(0);
  const [editingActivity, setEditingActivity] = useState<string | null>(null);
  const [editProgress, setEditProgress] = useState<{ [key: string]: number }>({});
  const [editingFullActivity, setEditingFullActivity] = useState<string | null>(null);
  const [editActivityData, setEditActivityData] = useState<{[key: string]: Partial<TicketActivity>}>({});

  // Check if user is admin
  const isAdmin = user?.email === 'supervisorti@livigui.com';

  const handleAddActivity = async () => {
    if (!newDescription.trim() || !newDueDate) return;

    // Use normalized date string to ensure consistency
    const normalizedDate = normalizeDateString(format(newDueDate, "yyyy-MM-dd"));
    
    console.log('🎯 TicketActivitiesModal - Adding activity:', {
      rawDate: newDueDate,
      formattedDate: format(newDueDate, "yyyy-MM-dd"),
      normalizedDate,
      description: newDescription
    });

    await addActivity(
      ticket.id,
      newDescription,
      normalizedDate,
      newProgress,
      newEndTime || undefined
    );

    setNewDescription("");
    setNewDueDate(undefined);
    setNewEndTime("");
    setNewProgress(0);
    setShowAddForm(false);
  };

  const handleProgressUpdate = async (activityId: string, progress: number) => {
    await updateActivity(activityId, { progress });
    setEditingActivity(null);
    setEditProgress(prev => ({ ...prev, [activityId]: progress }));
  };

  const handleDeleteActivity = async (activityId: string) => {
    await deleteActivity(activityId, ticket.id);
  };

  const handleFullActivityEdit = async (activityId: string) => {
    const data = editActivityData[activityId];
    if (!data) return;

    await updateActivity(activityId, data);
    setEditingFullActivity(null);
    setEditActivityData(prev => ({ ...prev, [activityId]: {} }));
  };

  const updateEditData = (activityId: string, field: string, value: any) => {
    setEditActivityData(prev => ({
      ...prev,
      [activityId]: {
        ...prev[activityId],
        [field]: value
      }
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5" />
            Actividades del Ticket {ticket.code}
          </DialogTitle>
          <p className="text-muted-foreground">{ticket.subject}</p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Lista de Actividades</h3>
            {isAdmin && (
              <Button onClick={() => setShowAddForm(true)} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Agregar Actividad
              </Button>
            )}
          </div>

          {showAddForm && (
            <div className="border rounded-lg p-4 space-y-4 bg-muted/50">
              <h4 className="font-medium">Nueva Actividad</h4>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Descripción</label>
                <Textarea
                  placeholder="Descripción de la actividad..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Fecha de Término</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !newDueDate && "text-muted-foreground"
                        )}
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {newDueDate ? format(newDueDate, "dd/MM/yyyy") : "Seleccionar fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={newDueDate}
                        onSelect={setNewDueDate}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Progreso (%)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={newProgress}
                    onChange={(e) => setNewProgress(Number(e.target.value))}
                    placeholder="0"
                  />
                </div>
              </div>

              {newDueDate && (() => {
                const selectedDateString = format(newDueDate, "yyyy-MM-dd");
                const today = getTodayDateString();
                return selectedDateString >= today;
              })() && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Hora Planificada</label>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <Input
                      type="time"
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="w-32"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4">
              </div>

              <div className="flex gap-2">
                <Button onClick={handleAddActivity} disabled={!newDescription.trim() || !newDueDate}>
                  Agregar
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowAddForm(false);
                  setNewDescription("");
                  setNewDueDate(undefined);
                  setNewEndTime("");
                  setNewProgress(0);
                }}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="text-center py-8">Cargando actividades...</div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No hay actividades asignadas a este ticket
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                     <TableHead className="w-12">Completado</TableHead>
                     <TableHead className="w-20">Nro</TableHead>
                     <TableHead>Descripción</TableHead>
                     <TableHead className="w-32">Fecha Creación</TableHead>
                     <TableHead className="w-32">Fecha Planificada</TableHead>
                     <TableHead className="w-32">Hora Planificada</TableHead>
                     <TableHead className="w-32">Fecha de Cumplimiento</TableHead>
                     <TableHead className="w-32">Hora de Cumplimiento</TableHead>
                     <TableHead className="w-28">Progreso</TableHead>
                     <TableHead className="w-24">Estado</TableHead>
                    {isAdmin && <TableHead className="w-20">Acciones</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activities.map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell>
                        <Checkbox
                          checked={activity.completed}
                          onCheckedChange={() => isAdmin && toggleComplete(activity)}
                          disabled={!isAdmin}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {activity.activity_number.toString().padStart(3, '0')}
                      </TableCell>
                      <TableCell>
                        {isAdmin && editingFullActivity === activity.id ? (
                          <Textarea
                            value={editActivityData[activity.id]?.description ?? activity.description}
                            onChange={(e) => updateEditData(activity.id, 'description', e.target.value)}
                            className="min-h-[60px]"
                          />
                        ) : (
                          activity.description
                        )}
                       </TableCell>
                       <TableCell className="text-sm text-muted-foreground">
                         {format(new Date(activity.created_at), "dd/MM/yyyy HH:mm")}
                       </TableCell>
                       <TableCell>
                         {isAdmin && editingFullActivity === activity.id ? (
                           <Popover>
                             <PopoverTrigger asChild>
                               <Button variant="outline" className="w-full justify-start text-left font-normal">
                                 <Calendar className="mr-2 h-4 w-4" />
                                  {editActivityData[activity.id]?.due_date 
                                    ? formatDateSafe(editActivityData[activity.id].due_date!)
                                    : formatDateSafe(activity.due_date)
                                  }
                               </Button>
                             </PopoverTrigger>
                             <PopoverContent className="w-auto p-0" align="start">
                               <CalendarComponent
                                 mode="single"
                                  selected={editActivityData[activity.id]?.due_date 
                                    ? (() => {
                                        const [year, month, day] = editActivityData[activity.id].due_date!.split('-');
                                        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                                      })()
                                    : (() => {
                                        const [year, month, day] = activity.due_date.split('-');
                                        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                                      })()
                                  }
                                  onSelect={(date) => {
                                    if (date) {
                                      const year = date.getFullYear();
                                      const month = String(date.getMonth() + 1).padStart(2, '0');
                                      const day = String(date.getDate()).padStart(2, '0');
                                      const formattedDate = `${year}-${month}-${day}`;
                                      updateEditData(activity.id, 'due_date', formattedDate);
                                    }
                                  }}
                                 initialFocus
                                 className={cn("p-3 pointer-events-auto")}
                               />
                             </PopoverContent>
                           </Popover>
                         ) : (
                           formatDateSafe(activity.due_date)
                         )}
                       </TableCell>
                       <TableCell>
                         {isAdmin && editingFullActivity === activity.id ? (
                           (() => {
                             const selectedDate = editActivityData[activity.id]?.due_date || activity.due_date;
                             const today = getTodayDateString();
                             const isCurrentOrFuture = selectedDate >= today;
                             
                             return isCurrentOrFuture ? (
                               <Input
                                 type="time"
                                 value={editActivityData[activity.id]?.end_time ?? activity.end_time ?? ""}
                                 onChange={(e) => updateEditData(activity.id, 'end_time', e.target.value)}
                                 className="w-20"
                               />
                             ) : (
                               <span className="text-muted-foreground text-sm">-</span>
                             );
                           })()
                          ) : (
                            activity.end_time ? (
                              <span className="text-sm">{formatTimeTo12Hour(activity.end_time)}</span>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {activity.completion_date ? formatDateSafe(activity.completion_date) : '-'}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatTimeTo12Hour(activity.completion_time)}
                        </TableCell>
                      <TableCell>
                        {isAdmin && editingFullActivity === activity.id ? (
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            value={editActivityData[activity.id]?.progress ?? activity.progress}
                            onChange={(e) => updateEditData(activity.id, 'progress', Number(e.target.value))}
                            className="w-16"
                          />
                        ) : isAdmin && editingActivity === activity.id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              value={editProgress[activity.id] ?? activity.progress}
                              onChange={(e) => setEditProgress(prev => ({ 
                                ...prev, 
                                [activity.id]: Number(e.target.value) 
                              }))}
                              className="w-16 h-7"
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleProgressUpdate(activity.id, editProgress[activity.id] ?? activity.progress)}
                              className="h-7 px-1"
                            >
                              ✓
                            </Button>
                          </div>
                        ) : (
                          <div 
                            className={cn(
                              "flex items-center gap-1",
                              isAdmin && editingFullActivity !== activity.id && "cursor-pointer hover:bg-muted rounded px-1"
                            )}
                            onClick={() => isAdmin && editingFullActivity !== activity.id && setEditingActivity(activity.id)}
                          >
                            <span className="text-sm">{activity.progress}%</span>
                            {isAdmin && editingFullActivity !== activity.id && <Edit className="w-3 h-3 opacity-50" />}
                          </div>
                        )}
                      </TableCell>
                       <TableCell>
                         <Badge variant={getActivityStatus(activity.progress).variant}>
                           {getActivityStatus(activity.progress).status}
                         </Badge>
                       </TableCell>
                       {isAdmin && (
                         <TableCell>
                           <div className="flex gap-1">
                             {editingFullActivity === activity.id ? (
                               <>
                                 <Button
                                   size="sm"
                                   variant="ghost"
                                   onClick={() => handleFullActivityEdit(activity.id)}
                                   className="text-green-600 hover:text-green-700"
                                 >
                                   ✓
                                 </Button>
                                 <Button
                                   size="sm"
                                   variant="ghost"
                                   onClick={() => {
                                     setEditingFullActivity(null);
                                     setEditActivityData(prev => ({ ...prev, [activity.id]: {} }));
                                   }}
                                   className="text-muted-foreground hover:text-foreground"
                                 >
                                   ✕
                                 </Button>
                               </>
                             ) : (
                               <>
                                 <Button
                                   size="sm"
                                   variant="ghost"
                                   onClick={() => {
                                     setEditingFullActivity(activity.id);
                                     setEditActivityData(prev => ({
                                       ...prev,
                                       [activity.id]: {
                                         description: activity.description,
                                         due_date: activity.due_date,
                                         end_time: activity.end_time,
                                         progress: activity.progress
                                       }
                                     }));
                                   }}
                                   className="text-blue-600 hover:text-blue-700"
                                 >
                                   <Edit className="w-4 h-4" />
                                 </Button>
                                 <Button
                                   size="sm"
                                   variant="ghost"
                                   onClick={() => handleDeleteActivity(activity.id)}
                                   className="text-destructive hover:text-destructive"
                                 >
                                   <Trash2 className="w-4 h-4" />
                                 </Button>
                               </>
                             )}
                           </div>
                         </TableCell>
                       )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};