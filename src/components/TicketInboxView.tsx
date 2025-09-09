import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Calendar,
  MessageCircle,
  MoreHorizontal,
  Archive,
  Trash2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Ticket, TicketStatus } from '@/types/ticket';
import { useState } from 'react';

interface TicketInboxViewProps {
  tickets: Ticket[];
  onViewTicket: (ticket: Ticket) => void;
}

export function TicketInboxView({ tickets, onViewTicket }: TicketInboxViewProps) {
  const [selectedTickets, setSelectedTickets] = useState<string[]>([]);

  const getStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'open':
        return <Badge variant="destructive" className="text-xs">Abierto</Badge>;
      case 'in_progress':
        return <Badge variant="default" className="text-xs">Progreso</Badge>;
      case 'resolved':
        return <Badge variant="secondary" className="text-xs">Resuelto</Badge>;
      case 'closed':
        return <Badge variant="outline" className="text-xs">Cerrado</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{status}</Badge>;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'border-l-red-500';
      case 'high':
        return 'border-l-orange-500';
      case 'medium':
        return 'border-l-yellow-500';
      case 'low':
        return 'border-l-green-500';
      default:
        return 'border-l-gray-300';
    }
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays}d`;
    } else if (diffHours > 0) {
      return `${diffHours}h`;
    } else {
      return '< 1h';
    }
  };

  const handleSelectTicket = (ticketId: string, checked: boolean) => {
    if (checked) {
      setSelectedTickets([...selectedTickets, ticketId]);
    } else {
      setSelectedTickets(selectedTickets.filter(id => id !== ticketId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTickets(tickets.map(t => t.id));
    } else {
      setSelectedTickets([]);
    }
  };

  return (
    <Card>
      <CardContent className="p-0">
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b bg-muted/50">
          <Checkbox
            checked={selectedTickets.length === tickets.length && tickets.length > 0}
            onCheckedChange={handleSelectAll}
          />
          <span className="text-sm text-muted-foreground">
            {selectedTickets.length > 0 ? `${selectedTickets.length} seleccionados` : 'Seleccionar todo'}
          </span>
          {selectedTickets.length > 0 && (
            <div className="flex items-center gap-2 ml-auto">
              <Button variant="outline" size="sm" className="gap-2">
                <Archive className="h-4 w-4" />
                Archivar
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <Trash2 className="h-4 w-4" />
                Eliminar
              </Button>
            </div>
          )}
        </div>

        {/* Ticket List */}
        <div className="divide-y">
          {tickets.map((ticket) => (
            <div 
              key={ticket.id} 
              className={`flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer border-l-4 ${getPriorityColor(ticket.priority)}`}
              onClick={() => onViewTicket(ticket)}
            >
              <Checkbox
                checked={selectedTickets.includes(ticket.id)}
                onCheckedChange={(checked) => handleSelectTicket(ticket.id, !!checked)}
                onClick={(e) => e.stopPropagation()}
              />
              
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {ticket.requester.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm truncate">{ticket.requester}</span>
                  {getStatusBadge(ticket.status)}
                </div>
                <h3 className="font-semibold text-foreground mb-1 truncate">
                  {ticket.subject}
                </h3>
                <p className="text-sm text-muted-foreground truncate">
                  {ticket.description}
                </p>
              </div>
              
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {formatRelativeTime(ticket.createdAt)}
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onViewTicket(ticket)}>
                    Ver detalles
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Responder
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Archive className="h-4 w-4 mr-2" />
                    Archivar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}