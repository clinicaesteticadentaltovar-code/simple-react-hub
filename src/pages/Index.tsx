import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Ticket } from "@/types/ticket";
import { getTicketStats } from "@/data/mockData";
import { TicketStats } from "@/components/TicketStats";
import { TicketTable } from "@/components/TicketTable";
import { CreateTicketModal } from "@/components/CreateTicketModal";
import { TicketDetailModal } from "@/components/TicketDetailModal";
import { useTickets } from "@/hooks/useTickets";
import { Headphones, TrendingUp } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const { tickets, createTicket, updateTicket } = useTickets();
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const stats = getTicketStats(tickets);

  const handleStatClick = (filter: string) => {
    navigate(`/tickets?filter=${filter}&view=table`);
  };

  const handleCreateTicket = async (newTicketData: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>) => {
    await createTicket(newTicketData);
  };

  const handleViewTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setIsDetailModalOpen(true);
  };

  const handleUpdateTicket = async (updatedTicket: Ticket) => {
    await updateTicket(updatedTicket.id, updatedTicket);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedTicket(null);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center justify-center w-12 h-12 bg-primary rounded-lg shadow-lg">
              <div className="text-primary-foreground font-bold text-2xl">🐂</div>
            </div>
            <div className="flex items-center space-x-6">
              <div>
                <h1 className="text-3xl font-bold">
                  <span className="text-primary">Livi</span>
                  <span className="text-accent">.</span>
                  <span className="text-secondary">gui</span>
                </h1>
                <p className="text-sm text-muted-foreground font-medium">soluciones rápidas y duraderas</p>
              </div>
              <div className="border-l border-border pl-4">
                <h2 className="text-xl font-semibold text-foreground">Dashboard</h2>
                <p className="text-sm text-muted-foreground">Sistema de Gestión de Tickets</p>
              </div>
            </div>
          </div>
          <CreateTicketModal onCreateTicket={handleCreateTicket} />
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-8">
        {/* Welcome Section */}
        <Card className="p-6 bg-gradient-primary text-primary-foreground shadow-large">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">¡Bienvenido a Livi.gui!</h2>
              <p className="opacity-90">
                Gestiona eficientemente todos los tickets de soporte de tu equipo desde un solo lugar.
              </p>
            </div>
            <TrendingUp className="h-12 w-12 opacity-80" />
          </div>
        </Card>

        {/* Estadísticas */}
        <TicketStats stats={stats} onStatClick={handleStatClick} />

        {/* Tabla de Tickets */}
        <div>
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
      </div>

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