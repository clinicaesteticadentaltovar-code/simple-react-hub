export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketCategory = 
  | 'Incidencia'
  | 'Soporte de Hardware'
  | 'Soporte de Software'
  | 'Soporte Remoto'
  | 'Mantenimiento Correctivo'
  | 'Suministros'
  | 'Circuito de Cámaras'
  | 'Análisis de Datos'
  | 'Desarrollo'
  | 'ERP'
  | 'Otros';

export interface Ticket {
  id: string;
  code: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  requester: string;
  requesterEmail: string;
  requesterArea: string;
  requesterCargo?: string;
  requesterSede: string;
  assignee?: string;
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
}

export interface TicketStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}