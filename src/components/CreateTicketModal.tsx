import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Ticket, TicketPriority, TicketStatus, TicketCategory } from "@/types/ticket";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generateTicketCode } from "@/utils/ticketUtils";
import { supabase } from "@/integrations/supabase/client";

interface CreateTicketModalProps {
  onCreateTicket: (ticket: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export const CreateTicketModal = ({ onCreateTicket }: CreateTicketModalProps) => {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: "",
    subject: "",
    description: "", 
    requester: "",
    requesterEmail: "",
    requesterArea: "",
    requesterCargo: "",
    requesterSede: "Arequipa",
    priority: "medium" as TicketPriority,
    category: "Incidencia" as TicketCategory,
    assignee: "",
    tags: ""
  });
  const { toast } = useToast();

  // Load current user data when modal opens
  useEffect(() => {
    if (open) {
      loadUserData();
    }
  }, [open]);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (profile) {
          setFormData(prev => ({
            ...prev,
            requester: profile.full_name || "",
            requesterEmail: profile.email || "",
            requesterArea: profile.area || "",
            requesterCargo: profile.cargo || "",
            requesterSede: profile.sede || "Arequipa",
          }));
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const generateNextTicketCode = () => {
    // Simple correlative counter - in real app this would be from database
    const correlativo = Math.floor(Math.random() * 999) + 1;
    return generateTicketCode(formData.requesterSede, formData.requesterArea, correlativo);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.subject || !formData.description || !formData.requester || !formData.requesterEmail) {
      toast({
        title: "Error",
        description: "Por favor, completa todos los campos obligatorios.",
        variant: "destructive"
      });
      return;
    }

    const ticketCode = generateNextTicketCode();

    const newTicket = {
      code: ticketCode,
      subject: formData.subject,
      description: formData.description,
      status: "open" as TicketStatus,
      priority: formData.priority,
      category: formData.category,
      requester: formData.requester,
      requesterEmail: formData.requesterEmail,
      requesterArea: formData.requesterArea,
      requesterCargo: formData.requesterCargo,
      requesterSede: formData.requesterSede,
      assignee: formData.assignee || undefined,
      tags: formData.tags.split(",").map(tag => tag.trim()).filter(Boolean)
    };

    onCreateTicket(newTicket);
    
    // Reset form but keep user data
    setFormData(prev => ({
      ...prev,
      code: "",
      subject: "",
      description: "",
      priority: "medium",
      category: "Incidencia",
      assignee: "",
      tags: ""
    }));
    
    setOpen(false);
    
    toast({
      title: "¡Ticket creado!",
      description: `El ticket ${ticketCode} ha sido creado exitosamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-primary hover:bg-primary-hover shadow-medium">
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Ticket
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Ticket</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Código del Ticket */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-sm font-medium text-muted-foreground mb-2">Código del Ticket</div>
            <div className="text-lg font-mono font-semibold text-foreground">
              {formData.requesterSede && formData.requesterArea ? 
                generateTicketCode(formData.requesterSede, formData.requesterArea, 1).replace('-001', '-XXX') : 
                'TL_-___-XXX'}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Se generará automáticamente al crear el ticket
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Asunto *</Label>
              <Input
                id="subject"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                placeholder="Describe brevemente el problema..."
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="priority">Prioridad</Label>
              <Select value={formData.priority} onValueChange={(value: TicketPriority) => setFormData({ ...formData, priority: value })}>
                <SelectTrigger>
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
            <div className="space-y-2">
              <Label htmlFor="category">Categoría</Label>
              <Select 
                value={formData.category} 
                onValueChange={(value: TicketCategory) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Incidencia">Incidencia</SelectItem>
                  <SelectItem value="Soporte de Hardware">Soporte de Hardware</SelectItem>
                  <SelectItem value="Soporte de Software">Soporte de Software</SelectItem>
                  <SelectItem value="Soporte Remoto">Soporte Remoto</SelectItem>
                  <SelectItem value="Mantenimiento Correctivo">Mantenimiento Correctivo</SelectItem>
                  <SelectItem value="Suministros">Suministros</SelectItem>
                  <SelectItem value="Circuito de Cámaras">Circuito de Cámaras</SelectItem>
                  <SelectItem value="Análisis de Datos">Análisis de Datos</SelectItem>
                  <SelectItem value="Desarrollo">Desarrollo</SelectItem>
                  <SelectItem value="ERP">ERP</SelectItem>
                  <SelectItem value="Otros">Otros</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe el problema en detalle..."
              rows={4}
              required
            />
          </div>

          {/* Datos del Solicitante */}
          <div className="border-t pt-4">
            <h4 className="font-medium mb-3 text-foreground">Datos del Solicitante</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="requester">Nombre Completo *</Label>
                <Input
                  id="requester"
                  value={formData.requester}
                  onChange={(e) => setFormData({ ...formData, requester: e.target.value })}
                  placeholder="Nombre del solicitante"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="requesterEmail">Email *</Label>
                <Input
                  id="requesterEmail"
                  type="email"
                  value={formData.requesterEmail}
                  onChange={(e) => setFormData({ ...formData, requesterEmail: e.target.value })}
                  placeholder="email@ejemplo.com"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="requesterArea">Área *</Label>
                <Select 
                  value={formData.requesterArea} 
                  onValueChange={(value) => setFormData({ ...formData, requesterArea: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona área" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Contabilidad">Contabilidad</SelectItem>
                    <SelectItem value="Recursos Humanos">Recursos Humanos</SelectItem>
                    <SelectItem value="Tecnología">Tecnología</SelectItem>
                    <SelectItem value="Ventas">Ventas</SelectItem>
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Administración">Administración</SelectItem>
                    <SelectItem value="Gerencia">Gerencia</SelectItem>
                    <SelectItem value="Finanzas">Finanzas</SelectItem>
                    <SelectItem value="Operaciones">Operaciones</SelectItem>
                    <SelectItem value="Logística">Logística</SelectItem>
                    <SelectItem value="Soporte">Soporte</SelectItem>
                    <SelectItem value="General">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="requesterCargo">Cargo</Label>
                <Input
                  id="requesterCargo"
                  value={formData.requesterCargo}
                  onChange={(e) => setFormData({ ...formData, requesterCargo: e.target.value })}
                  placeholder="Cargo del solicitante"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="requesterSede">Sede *</Label>
                <Select 
                  value={formData.requesterSede} 
                  onValueChange={(value) => setFormData({ ...formData, requesterSede: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Arequipa">Arequipa</SelectItem>
                    <SelectItem value="Lima">Lima</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="assignee">Asignar a</Label>
              <Input
                id="assignee"
                value={formData.assignee}
                onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                placeholder="Nombre del agente (opcional)"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Etiquetas</Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="bug, crítico, frontend (separadas por comas)"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-gradient-primary hover:bg-primary-hover">
              Crear Ticket
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};