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

      // Build base query
      let query = supabase
        .from('tickets')
        .select(`
          *,
          profiles:created_by (
            id,
            full_name,
            area
          )
        `)
        .gte('created_at', dateFilters.from.toISOString())
        .lte('created_at', dateFilters.to.toISOString());

      // Apply scope filters
      if (filters.scope === "user" && filters.selectedUser) {
        query = query.eq('created_by', filters.selectedUser);
      } else if (filters.scope === "area" && filters.selectedArea) {
        // We need to join with profiles to filter by area
        query = query.eq('profiles.area', filters.selectedArea);
      }

      const { data: tickets, error } = await query;

      if (error) {
        toast.error("Error al cargar datos del reporte");
        console.error("Report data error:", error);
        return;
      }

      // Process data for charts and summary
      const processedData = processTicketData(tickets || []);
      setData(processedData);

    } catch (error) {
      console.error("Error fetching report data:", error);
      toast.error("Error al cargar los datos del reporte");
    } finally {
      setLoading(false);
    }
  };

  const processTicketData = (tickets: any[]): ReportData => {
    // Summary calculations
    const totalTickets = tickets.length;
    const openTickets = tickets.filter(t => t.status === 'open').length;
    const resolvedTickets = tickets.filter(t => t.status === 'resolved').length;
    
    // Calculate average resolution time (simplified)
    const resolvedWithTimes = tickets.filter(t => t.status === 'resolved' && t.updated_at);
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
      in_progress: '#f59e0b', 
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
      in_progress: 'En Progreso',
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
    refetch: fetchReportData
  };
}