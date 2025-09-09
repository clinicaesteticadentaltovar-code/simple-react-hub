import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Search, 
  Plus, 
  Filter, 
  Calendar,
  MessageCircle,
  NotebookPen,
  MoreHorizontal,
  Grid3X3,
  Table,
  Inbox
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { mockTickets, getTicketStats } from '@/data/mockData';
import { Ticket, TicketStatus } from '@/types/ticket';
import { CreateTicketModal } from '@/components/CreateTicketModal';
import { TicketDetailModal } from '@/components/TicketDetailModal';
import { TicketStats } from '@/components/TicketStats';

type ViewMode = 'cards' | 'table' | 'inbox';

export default function Tickets() {
  const [tickets] = useState<Ticket[]>(mockTickets);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const stats = useMemo(() => getTicketStats(tickets), [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      const matchesSearch = ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           ticket.requester.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           ticket.id.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [tickets, searchTerm, statusFilter]);

  const unresolvedTickets = filteredTickets.filter(ticket => 
    ticket.status === 'open' || ticket.status === 'in_progress'
  );

  const getStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'open':
        return <Badge variant="destructive" className="font-medium">Abierto</Badge>;
      case 'in_progress':
        return <Badge variant="default" className="font-medium">En Progreso</Badge>;
      case 'resolved':
        return <Badge variant="secondary" className="font-medium">Resuelto</Badge>;
      case 'closed':
        return <Badge variant="outline" className="font-medium">Cerrado</Badge>;
      default:
        return <Badge variant="outline" className="font-medium">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <Badge variant="destructive" className="text-xs">Crítico</Badge>;
      case 'high':
        return <Badge variant="destructive" className="text-xs bg-orange-500 hover:bg-orange-600">Alto</Badge>;
      case 'medium':
        return <Badge variant="default" className="text-xs">Medio</Badge>;
      case 'low':
        return <Badge variant="outline" className="text-xs">Bajo</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{priority}</Badge>;
    }
  };

  const isOverdue = (createdAt: Date, status: TicketStatus) => {
    const now = new Date();
    const diffHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
    
    if (status === 'resolved' || status === 'closed') return false;
    
    return diffHours > 24; // Consider overdue after 24 hours
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `hace ${diffDays} día${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    } else {
      return 'hace unos minutos';
    }
  };

  const handleViewTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  const renderTicketCards = () => (
    <div className="grid gap-4">
      {unresolvedTickets.map((ticket) => (
        <Card key={ticket.id} className="hover:shadow-medium transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {ticket.requester.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2 mb-1">
                    {isOverdue(ticket.createdAt, ticket.status) && (
                      <Badge variant="destructive" className="text-xs">Vencido</Badge>
                    )}
                    {getPriorityBadge(ticket.priority)}
                    {getStatusBadge(ticket.status)}
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewTicket(ticket)}>
                        Ver detalles
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        Editar ticket
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        Asignar usuario
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <h3 className="font-semibold text-foreground mb-1 cursor-pointer hover:underline"
                    onClick={() => handleViewTicket(ticket)}>
                  {ticket.subject} #{ticket.id}
                </h3>
                
                <p className="text-sm text-muted-foreground mb-2">
                  <span className="font-medium text-foreground">{ticket.requester}</span> ha enviado un nuevo ticket
                </p>
                
                <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatRelativeTime(ticket.createdAt)} • {ticket.createdAt.toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: '2-digit', 
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
                
                <p className="text-sm text-foreground mb-4 line-clamp-2">
                  {ticket.description}
                </p>
                
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-2">
                    <MessageCircle className="h-3 w-3" />
                    Responder
                  </Button>
                  <Button variant="outline" size="sm" className="gap-2">
                    <NotebookPen className="h-3 w-3" />
                    Añadir nota
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="flex-1 p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Todos los tickets sin resolver
            </h1>
            <p className="text-muted-foreground">
              Gestiona y responde a todos los tickets pendientes
            </p>
          </div>
          
          <CreateTicketModal 
            onCreateTicket={(newTicket) => {
              // Aquí se podría actualizar el estado local o hacer una llamada a la API
              console.log('Nuevo ticket:', newTicket);
            }}
          />
        </div>

        {/* Stats */}
        <TicketStats stats={stats} />
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Buscar tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Status Filter */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    {statusFilter === 'all' ? 'Todos' : 
                     statusFilter === 'open' ? 'Abierto' :
                     statusFilter === 'in_progress' ? 'En Progreso' :
                     statusFilter === 'resolved' ? 'Resuelto' : 'Cerrado'}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                    Todos
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('open')}>
                    Abierto
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('in_progress')}>
                    En Progreso
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('resolved')}>
                    Resuelto
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('closed')}>
                    Cerrado
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* View Mode Toggles */}
            <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
              <Button
                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('cards')}
                className="gap-2"
              >
                <Grid3X3 className="h-4 w-4" />
                Vista de tarjeta
              </Button>
              <Button
                variant={viewMode === 'inbox' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('inbox')}
                className="gap-2"
              >
                <Inbox className="h-4 w-4" />
                Bandeja de entrada
              </Button>
              <Button
                variant={viewMode === 'table' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('table')}
                className="gap-2"
              >
                <Table className="h-4 w-4" />
                Vista de tabla
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tickets Content */}
      <div className="space-y-6">
        {viewMode === 'cards' && renderTicketCards()}
        
        {viewMode === 'table' && (
          <Card>
            <CardContent className="p-0">
              {/* Table implementation would go here */}
              <div className="p-8 text-center text-muted-foreground">
                Vista de tabla próximamente...
              </div>
            </CardContent>
          </Card>
        )}
        
        {viewMode === 'inbox' && (
          <Card>
            <CardContent className="p-0">
              {/* Inbox implementation would go here */}
              <div className="p-8 text-center text-muted-foreground">
                Vista de bandeja de entrada próximamente...
              </div>
            </CardContent>
          </Card>
        )}

        {unresolvedTickets.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-muted-foreground">
                <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">No hay tickets sin resolver</h3>
                <p>Todos los tickets han sido procesados exitosamente.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modals */}      
      {selectedTicket && (
        <TicketDetailModal
          ticket={selectedTicket}
          open={showDetailModal}
          onClose={() => setShowDetailModal(false)}
          onUpdateTicket={(updatedTicket) => {
            // Aquí se podría actualizar el estado local o hacer una llamada a la API
            console.log('Ticket actualizado:', updatedTicket);
            setShowDetailModal(false);
          }}
        />
      )}
    </div>
  );
}