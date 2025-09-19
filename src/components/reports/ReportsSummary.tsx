import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ticket, CheckCircle, Clock, TrendingUp } from "lucide-react";
import { ReportData } from "@/hooks/useReportsData";

interface ReportsSummaryProps {
  data: ReportData | null;
}

export function ReportsSummary({ data }: ReportsSummaryProps) {
  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                <div className="h-4 bg-muted animate-pulse rounded"></div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted animate-pulse rounded mb-2"></div>
              <div className="h-3 bg-muted animate-pulse rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: "Total de Tickets",
      value: data.summary.totalTickets,
      icon: Ticket,
      description: "Tickets creados en el período",
      color: "text-primary"
    },
    {
      title: "Tickets Abiertos",
      value: data.summary.openTickets,
      icon: Clock,
      description: "Tickets pendientes de resolución",
      color: "text-warning"
    },
    {
      title: "Tickets Resueltos",
      value: data.summary.resolvedTickets,
      icon: CheckCircle,
      description: "Tickets completados",
      color: "text-success"
    },
    {
      title: "Tiempo Promedio",
      value: `${data.summary.averageResolutionTime} días`,
      icon: TrendingUp,
      description: "Tiempo promedio de resolución",
      color: "text-muted-foreground"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <Card key={index} className="hover:shadow-medium transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <Icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground mb-1">
                {typeof card.value === 'number' ? card.value.toLocaleString('es-ES') : card.value}
              </div>
              <p className="text-xs text-muted-foreground">
                {card.description}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}