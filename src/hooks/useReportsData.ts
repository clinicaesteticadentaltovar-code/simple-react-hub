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

      // Base query
      let query = supabase
        .from('tickets')
        .select('*')
        .gte('created_at', dateFilters.from.toISOString())
        .lte('created_at', dateFilters.to.toISOString());

      // Apply user filter if needed
      if (filters.scope === "user" && filters.selectedUser) {
        query = query.eq('created_by', filters.selectedUser);
      }

      // Apply area filter if needed
      if (filters.scope === "area" && filters.selectedArea) {
        query = query.eq('requester_area', filters.selectedArea);
      }

      const { data: tickets, error: fetchError } = await query.order('created_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      if (!tickets) {
        setData({
          summary: {
            totalTickets: 0,
            openTickets: 0,
            resolvedTickets: 0,
            averageResolutionTime: 0
          },
          chartData: [],
          priorityData: [],
          tableData: []
        });
        return;
      }

      // Process data
      const processedData = processTicketData(tickets);
      setData(processedData);

    } catch (error) {
      console.error("Error fetching report data:", error);
      const errorMessage = error instanceof Error ? error.message : "Error al cargar los datos del reporte";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const processTicketData = (tickets: any[]): ReportData => {
    // Summary calculations
    const totalTickets = tickets.length;
    const openTickets = tickets.filter(t => t.status === 'open' || t.status === 'in_progress').length;
    const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;
    
    // Calculate average resolution time
    const resolvedWithTimes = tickets.filter(t => 
      (t.status === 'resolved' || t.status === 'closed') && t.updated_at && t.created_at
    );
    
    const avgResolutionTime = resolvedWithTimes.length > 0 
      ? resolvedWithTimes.reduce((acc, ticket) => {
          const created = new Date(ticket.created_at).getTime();
          const resolved = new Date(ticket.updated_at).getTime();
          return acc + (resolved - created);
        }, 0) / resolvedWithTimes.length / (1000 * 60 * 60 * 24) // Convert to days
      : 0;

    // Status chart data
    const statusCounts = tickets.reduce((acc, ticket) => {
      const statusKey = getStatusLabel(ticket.status);
      acc[statusKey] = (acc[statusKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusColors = {
      'Abierto': '#3b82f6',
      'En Progreso': '#f59e0b',
      'Resuelto': '#10b981',
      'Cerrado': '#6b7280'
    };

    const chartData = Object.entries(statusCounts).map(([status, count]) => ({
      name: status,
      value: count as number,
      color: statusColors[status as keyof typeof statusColors] || '#6b7280'
    }));

    // Priority chart data
    const priorityCounts = tickets.reduce((acc, ticket) => {
      const priorityKey = getPriorityLabel(ticket.priority);
      acc[priorityKey] = (acc[priorityKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const priorityColors = {
      'Baja': '#10b981',
      'Media': '#f59e0b',
      'Alta': '#f97316',
      'Crítica': '#ef4444'
    };

    const priorityData = Object.entries(priorityCounts).map(([priority, count]) => ({
      priority: priority,
      value: count as number,
      color: priorityColors[priority as keyof typeof priorityColors] || '#6b7280'
    }));

    // Table data
    const tableData = tickets.map(ticket => ({
      id: ticket.id,
      code: ticket.code || 'N/A',
      subject: ticket.subject || 'Sin asunto',
      status: getStatusLabel(ticket.status),
      priority: getPriorityLabel(ticket.priority),
      created_at: new Date(ticket.created_at).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: '2-digit'
      }),
      requester: ticket.requester || 'Sin especificar',
      area: ticket.requester_area || 'Sin área'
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

  const getStatusLabel = (status: string): string => {
    const statusMap = {
      'open': 'Abierto',
      'in_progress': 'En Progreso',
      'resolved': 'Resuelto',
      'closed': 'Cerrado'
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  const getPriorityLabel = (priority: string): string => {
    const priorityMap = {
      'low': 'Baja',
      'medium': 'Media',
      'high': 'Alta',
      'critical': 'Crítica'
    };
    return priorityMap[priority as keyof typeof priorityMap] || priority;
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