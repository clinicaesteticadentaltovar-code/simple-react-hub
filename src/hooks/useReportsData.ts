import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DateRange } from "react-day-picker";
import { startOfDay, endOfDay, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { toast } from "sonner";

export interface ReportFilters {
  period: "daily" | "weekly" | "monthly" | "custom";
  scope: "all" | "user" | "area";
  selectedUser?: string;
  selectedArea?: string;
  dateRange?: DateRange;
}

export interface ReportData {
  summary: {
    totalTickets: number;
    openTickets: number;
    resolvedTickets: number;
    averageResolutionTime: number;
  };
  chartData: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  priorityData: Array<{
    priority: string;
    value: number;
    color: string;
  }>;
  tableData: Array<{
    id: string;
    code: string;
    subject: string;
    status: string;
    priority: string;
    created_at: string;
    requester: string;
    area: string;
  }>;
}

export function useReportsData(filters: ReportFilters) {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dateFilters = useMemo(() => {
    const now = new Date();
    
    switch (filters.period) {
      case "daily":
        return {
          from: startOfDay(now),
          to: endOfDay(now)
        };
      case "weekly":
        return {
          from: startOfWeek(subDays(now, 7)),
          to: endOfWeek(now)
        };
      case "monthly":
        return {
          from: startOfMonth(now),
          to: endOfMonth(now)
        };
      case "custom":
        return filters.dateRange ? {
          from: filters.dateRange.from || startOfDay(now),
          to: filters.dateRange.to || endOfDay(now)
        } : {
          from: startOfDay(now),
          to: endOfDay(now)
        };
      default:
        return {
          from: startOfWeek(subDays(now, 7)),
          to: endOfWeek(now)
        };
    }
  }, [filters.period, filters.dateRange]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Build base query without join initially
      let query = supabase
        .from('tickets')
        .select('*')
        .gte('created_at', dateFilters.from.toISOString())
        .lte('created_at', dateFilters.to.toISOString());

      // Apply user filter directly if needed
      if (filters.scope === "user" && filters.selectedUser) {
        query = query.eq('created_by', filters.selectedUser);
      }

      const { data: allTickets, error } = await query;

      if (error) {
        console.error("Report data error:", error);
        setError("Error al cargar datos del reporte");
        toast.error("Error al cargar datos del reporte");
        return;
      }

      // Apply area filter after fetching data if needed
      let filteredTickets = allTickets || [];
      
      if (filters.scope === "area" && filters.selectedArea) {
        filteredTickets = filteredTickets.filter(ticket => 
          ticket.requester_area === filters.selectedArea
        );
      }

      // Process data for charts and summary
      const processedData = processTicketData(filteredTickets);
      setData(processedData);

    } catch (error) {
      console.error("Error fetching report data:", error);
      setError("Error al cargar los datos del reporte");
      toast.error("Error al cargar los datos del reporte");
    } finally {
      setLoading(false);
    }
  };

  const processTicketData = (tickets: any[]): ReportData => {
    // Summary calculations
    const totalTickets = tickets.length;
    const openTickets = tickets.filter(t => t.status === 'open' || t.status === 'ingresado').length;
    const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;
    
    // Calculate average resolution time (simplified)
    const resolvedWithTimes = tickets.filter(t => (t.status === 'resolved' || t.status === 'closed') && t.updated_at);
    const avgResolutionTime = resolvedWithTimes.length > 0 
      ? resolvedWithTimes.reduce((acc, ticket) => {
          const created = new Date(ticket.created_at).getTime();
          const resolved = new Date(ticket.updated_at).getTime();
          return acc + (resolved - created);
        }, 0) / resolvedWithTimes.length / (1000 * 60 * 60 * 24) // Convert to days
      : 0;

    // Status chart data
    const statusCounts = tickets.reduce((acc, ticket) => {
      acc[ticket.status] = (acc[ticket.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusColors = {
      open: '#3b82f6',
      ingresado: '#3b82f6',
      in_progress: '#f59e0b',
      en_progreso: '#f59e0b',
      resolved: '#10b981',
      closed: '#6b7280'
    };

    const chartData = Object.entries(statusCounts).map(([status, count]) => ({
      name: getStatusLabel(status),
      value: count as number,
      color: statusColors[status as keyof typeof statusColors] || '#6b7280'
    }));

    // Priority chart data
    const priorityCounts = tickets.reduce((acc, ticket) => {
      acc[ticket.priority] = (acc[ticket.priority] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const priorityColors = {
      low: '#10b981',
      medium: '#f59e0b',
      high: '#f97316',
      critical: '#ef4444'
    };

    const priorityData = Object.entries(priorityCounts).map(([priority, count]) => ({
      priority: getPriorityLabel(priority),
      value: count as number,
      color: priorityColors[priority as keyof typeof priorityColors] || '#6b7280'
    }));

    // Table data
    const tableData = tickets.map(ticket => ({
      id: ticket.id,
      code: ticket.code,
      subject: ticket.subject,
      status: getStatusLabel(ticket.status),
      priority: getPriorityLabel(ticket.priority),
      created_at: new Date(ticket.created_at).toLocaleDateString('es-ES'),
      requester: ticket.requester || 'N/A',
      area: ticket.requester_area || 'N/A'
    }));

    return {
      summary: {
        totalTickets,
        openTickets,
        resolvedTickets,
        averageResolutionTime: Math.round(avgResolutionTime * 10) / 10
      },
      chartData,
      priorityData,
      tableData
    };
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      open: 'Abierto',
      ingresado: 'Ingresado',
      in_progress: 'En Progreso',
      en_progreso: 'En Progreso',
      resolved: 'Resuelto',
      closed: 'Cerrado'
    };
    return labels[status as keyof typeof labels] || status;
  };

  const getPriorityLabel = (priority: string) => {
    const labels = {
      low: 'Baja',
      medium: 'Media',
      high: 'Alta',
      critical: 'Crítica'
    };
    return labels[priority as keyof typeof labels] || priority;
  };

  useEffect(() => {
    fetchReportData();
  }, [filters, dateFilters]);

  return {
    data,
    loading,
    error,
    refetch: fetchReportData
  };
}