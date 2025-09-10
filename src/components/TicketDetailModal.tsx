import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Ticket, TicketStatus, TicketPriority } from "@/types/ticket";
import { Calendar, User, Mail, Tag, Clock, UserCheck, ChevronDown, ChevronUp, Building, CheckSquare } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useTicketResponses } from "@/hooks/support/useTicketResponses";
import { TicketResponseThread } from "./TicketResponseThread";
import { TicketActivitiesModal } from "./TicketActivitiesModal";
import { TicketGanttChart } from "./TicketGanttChart";
import { supabase } from "@/integrations/supabase/client";
import { useTicketActivities } from "@/hooks/useTicketActivities";

interface TicketDetailModalProps {
  ticket: Ticket | null;
  open: boolean;
  onClose: () => void;
  onUpdateTicket: (ticket: Ticket) => void;
}

const statusColors: Record<TicketStatus, string> = {
  open: "bg-primary text-primary-foreground",
  in_progress: "bg-warning text-warning-foreground", 
  resolved: "bg-success text-success-foreground",
  closed: "bg-muted text-muted-foreground"
};

const statusLabels: Record<TicketStatus, string> = {
  open: "Abierto",
  in_progress: "En Progreso",
  resolved: "Resuelto", 
  closed: "Cerrado"
};

const priorityColors: Record<TicketPriority, string> = {
  low: "text-priority-low border-priority-low",
  medium: "text-priority-medium border-priority-medium",
  high: "text-priority-high border-priority-high",
  critical: "text-priority-critical border-priority-critical bg-priority-critical/10"
};

const priorityLabels: Record<TicketPriority, string> = {
  low: "Baja",
  medium: "Media", 
  high: "Alta",
  critical: "Crítica"
};

export const TicketDetailModal = ({ ticket, open, onClose, onUpdateTicket }: TicketDetailModalProps) => {
  const [status, setStatus] = useState<TicketStatus>(ticket?.status || 'open');
  const [priority, setPriority] = useState<TicketPriority>(ticket?.priority || 'medium');
  const [description, setDescription] = useState<string>(ticket?.description || '');
  const [showRequesterDetails, setShowRequesterDetails] = useState(false);
  const [userRole, setUserRole] = useState<string>('usuario');
  const [showActivitiesModal, setShowActivitiesModal] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { activities, loadActivities } = useTicketActivities(ticket?.id);
  
  const { 
    responses, 
    isLoading: responsesLoading, 
    addResponse 
  } = useTicketResponses(ticket?.id);

  // Load user role when ticket changes
  useEffect(() => {
    if (!ticket || !user) return;

    // Load user role
    const loadUserRole = async () => {
      try {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', user.id)
          .single();
        
        setUserRole(profileData?.role || 'usuario');
      } catch (error) {
        console.error('Error loading user role:', error);
      }
    };

    loadUserRole();
  }, [ticket, user]);

  if (!ticket) return null;

  const handleUpdateTicket = () => {
    const updatedTicket: Ticket = {
      ...ticket,
      status,
      priority,
      description,
      updatedAt: new Date()
    };
    
    onUpdateTicket(updatedTicket);
    
    toast({
      title: "Ticket actualizado",
      description: "Los cambios han sido guardados exitosamente.",
    });
    
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-primary font-mono">{ticket.code}</span>
            <Badge className={statusColors[ticket.status]}>
              {statusLabels[ticket.status]}
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto">
          <div className="space-y-6">
          {/* Asunto */}
          <div>
            <h3 className="text-xl font-semibold text-foreground mb-2">{ticket.subject}</h3>
          </div>

          {/* Información del solicitante */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-foreground">Información del Solicitante</h4>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowRequesterDetails(!showRequesterDetails)}
                className="text-muted-foreground hover:text-foreground"
              >
                {showRequesterDetails ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-1" />
                    Ocultar
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-1" />
                    Mostrar
                  </>
                )}
              </Button>
            </div>

            <div className="bg-muted/50 rounded-lg p-3">
              {!showRequesterDetails ? (
                <div className="flex items-center gap-4 text-sm flex-wrap">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{ticket.requester}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{ticket.requesterEmail}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="outline" className="text-xs">
                      {ticket.category}
                    </Badge>
                  </div>
                  {ticket.requesterSede && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                      {ticket.requesterSede}
                    </span>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{ticket.requester}</span>
                    {ticket.requesterSede && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                        {ticket.requesterSede}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{ticket.requesterEmail}</span>
                  </div>
                  {ticket.requesterArea && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Building className="h-4 w-4" />
                      <span><span className="font-medium">Área:</span> {ticket.requesterArea}</span>
                      {ticket.requesterCargo && <span> - {ticket.requesterCargo}</span>}
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="outline" className="text-xs">
                      {ticket.category}
                    </Badge>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Detalles del ticket */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Estado</label>
                <Select value={status} onValueChange={(value: TicketStatus) => setStatus(value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Abierto</SelectItem>
                    <SelectItem value="in_progress">En Progreso</SelectItem>
                    <SelectItem value="resolved">Resuelto</SelectItem>
                    <SelectItem value="closed">Cerrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Prioridad</label>
                <Select value={priority} onValueChange={(value: TicketPriority) => setPriority(value)}>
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
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Asignado a:</span>
                <span className="font-medium bg-muted/50 px-2 py-1 rounded text-xs">
                  {ticket.assignee || 'Ronald Meza, supervisorti@livigui.com'}
                </span>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Creado:</span>
                <span>{format(ticket.createdAt, "dd MMM yyyy 'a las' HH:mm", { locale: es })}</span>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Actualizado:</span>
                <span>{format(ticket.updatedAt, "dd MMM yyyy 'a las' HH:mm", { locale: es })}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Descripción */}
          <div>
            <h4 className="font-medium mb-3">Descripción</h4>
            <div className="min-h-[120px] prose prose-sm max-w-none border rounded-md p-3">
              <div dangerouslySetInnerHTML={{ __html: description || '' }} />
            </div>
          </div>

          {/* Etiquetas */}
          {ticket.tags.length > 0 && (
            <div>
              <h4 className="font-medium mb-3 flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Etiquetas
                <span className="text-xs text-muted-foreground font-normal">(Opcional)</span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {ticket.tags.map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Cronograma de Actividades */}
          {activities && activities.length > 0 && (
            <div>
              <TicketGanttChart activities={activities} />
            </div>
          )}

          {/* Show progress even if no activities yet */}
          {(!activities || activities.length === 0) && ticket.activitiesProgressAvg !== undefined && (
            <div>
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <h4 className="font-medium mb-2">Progreso de Actividades</h4>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="flex-1 max-w-xs">
                    <div className="h-2 bg-background rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${ticket.activitiesProgressAvg}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-medium min-w-[35px]">{ticket.activitiesProgressAvg}%</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {ticket.activitiesProgressAvg === 0 ? 'No hay actividades asignadas aún' : 'Progreso promedio de actividades'}
                </p>
              </div>
            </div>
          )}

          {/* Progreso General de Actividades */}
          {ticket.activitiesProgressAvg !== undefined && (
            <div>
              <h4 className="font-medium mb-3 flex items-center gap-2">
                <CheckSquare className="h-4 w-4" />
                Progreso General de Actividades
              </h4>
              <div className="bg-muted/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Avance Total</span>
                  <Badge variant={
                    ticket.activitiesProgressAvg === 0 ? "secondary" :
                    ticket.activitiesProgressAvg >= 1 && ticket.activitiesProgressAvg < 50 ? "outline" :
                    ticket.activitiesProgressAvg >= 50 && ticket.activitiesProgressAvg < 85 ? "default" :
                    "default"
                  }>
                    {ticket.activitiesProgressAvg === 0 ? "Pendiente" :
                     ticket.activitiesProgressAvg >= 1 && ticket.activitiesProgressAvg < 50 ? "En Progreso" :
                     ticket.activitiesProgressAvg >= 50 && ticket.activitiesProgressAvg < 85 ? "Por Terminar" :
                     "Terminado"}
                  </Badge>
                </div>
                <div className="flex items-center gap-3">
                  <Progress value={ticket.activitiesProgressAvg} className="h-3 flex-1" />
                  <span className="text-lg font-semibold min-w-[50px]">{ticket.activitiesProgressAvg}%</span>
                </div>
              </div>
            </div>
          )}

          <Separator />

          {/* Hilo de Respuestas */}
          <TicketResponseThread
            responses={responses}
            onAddResponse={async (content, isInternal) => {
              await addResponse(ticket.id, content, isInternal);
            }}
            isLoading={responsesLoading}
            currentUserRole={userRole}
          />

          </div>
        </div>

        {/* Acciones */}
        <div className="border-t pt-4 mt-4 flex justify-between items-center space-x-2 bg-background">
          <Button 
            variant="outline" 
            onClick={() => setShowActivitiesModal(true)}
            className="flex items-center gap-2"
          >
            <CheckSquare className="w-4 h-4" />
            Actividades
          </Button>
          
          <div className="flex space-x-2">
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
            <Button 
              onClick={handleUpdateTicket}
              className="bg-gradient-primary hover:bg-primary-hover"
            >
              Guardar Cambios
            </Button>
          </div>
        </div>
        
        {/* Modal de Actividades */}
        <TicketActivitiesModal
          ticket={ticket}
          open={showActivitiesModal}
          onClose={() => {
            setShowActivitiesModal(false);
            // Refresh activities when modal closes to reflect any changes
            if (ticket?.id) {
              loadActivities(ticket.id);
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
};