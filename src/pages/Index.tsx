
import { TicketStats } from "@/components/TicketStats";
import { TicketTable } from "@/components/TicketTable";
import { NotificationBar } from "@/components/NotificationBar";
import { TenantUsersSection } from "@/components/TenantUsersSection";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mockTickets, getTicketStats } from "@/data/mockData";
import { Ticket } from "@/types/ticket";
import { useState } from "react";

const Index = () => {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const stats = getTicketStats(mockTickets);

  const handleViewTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    // For now, just log the ticket - you can implement a modal later
    console.log('View ticket:', ticket);
  };

  return (
    <div className="min-h-screen bg-background">
      <NotificationBar />
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Dashboard</h1>
        </div>

        <Tabs defaultValue="tickets" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="tickets">Tickets</TabsTrigger>
            <TabsTrigger value="users">Usuarios del Tenant</TabsTrigger>
          </TabsList>
          
          <TabsContent value="tickets" className="space-y-6">
            <TicketStats stats={stats} />
            <TicketTable tickets={mockTickets} onViewTicket={handleViewTicket} />
          </TabsContent>
          
          <TabsContent value="users">
            <TenantUsersSection />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default Index;
