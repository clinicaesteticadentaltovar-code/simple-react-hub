import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Ticket } from "@/types/ticket";
import { mockTickets, getTicketStats } from "@/data/mockData";
import { TicketStats } from "@/components/TicketStats";
import { TicketTable } from "@/components/TicketTable";
import { CreateTicketModal } from "@/components/CreateTicketModal";
import { TicketDetailModal } from "@/components/TicketDetailModal";
import { Headphones, TrendingUp } from "lucide-react";

const Index = () => {
  const [tickets, setTickets] = useState<Ticket[]>(mockTickets);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const stats = getTicketStats(tickets);

  const handleCreateTicket = (newTicketData: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newTicket: Ticket = {
      ...newTicketData,
      id: `TK-${(tickets.length + 1).toString().padStart(3, '0')}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    setTickets([newTicket, ...tickets]);
  };

  const handleViewTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setIsDetailModalOpen(true);
  };

  const handleUpdateTicket = (updatedTicket: Ticket) => {
    setTickets(tickets.map(ticket => 
      ticket.id === updatedTicket.id ? updatedTicket : ticket
    ));
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedTicket(null);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-soft">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-primary rounded-lg">
                <Headphones className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">TicketDesk Pro</h1>
                <p className="text-sm text-muted-foreground">Sistema de Gestión de Tickets</p>
              </div>
            </div>
            <CreateTicketModal onCreateTicket={handleCreateTicket} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <Card className="p-6 bg-gradient-primary text-primary-foreground shadow-large">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2">¡Bienvenido a TicketDesk Pro!</h2>
                <p className="opacity-90">
                  Gestiona eficientemente todos los tickets de soporte de tu equipo desde un solo lugar.
                </p>
              </div>
              <TrendingUp className="h-12 w-12 opacity-80" />
            </div>
          </Card>
        </div>

        {/* Estadísticas */}
        <TicketStats stats={stats} />

        {/* Tabla de Tickets */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-semibold text-foreground">Lista de Tickets</h3>
              <p className="text-sm text-muted-foreground">
                Gestiona y supervisa todos los tickets de soporte
              </p>
            </div>
          </div>
          
          <TicketTable 
            tickets={tickets} 
            onViewTicket={handleViewTicket}
          />
        </div>
      </main>

      {/* Modal de Detalles */}
      <TicketDetailModal
        ticket={selectedTicket}
        open={isDetailModalOpen}
        onClose={handleCloseDetailModal}
        onUpdateTicket={handleUpdateTicket}
      />
    </div>
  );
};

export default Index;