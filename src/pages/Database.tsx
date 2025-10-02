import { useState, useEffect, useMemo, useCallback } from "react";
import { AgGridReact } from "ag-grid-react";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useUserPermissions } from "@/hooks/useUserPermissions";
import { Navigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ColDef } from "ag-grid-community";

export default function Database() {
  const { toast } = useToast();
  const { hasAccess, loading: permissionsLoading } = useUserPermissions();
  const [searchText, setSearchText] = useState("");
  const [tickets, setTickets] = useState([]);
  const [ticketActivities, setTicketActivities] = useState([]);
  const [tiTasks, setTiTasks] = useState([]);
  const [tiTaskActivities, setTiTaskActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Check if user has database access
  if (!permissionsLoading && !hasAccess("database")) {
    return <Navigate to="/" replace />;
  }

  // Fetch all data
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [ticketsRes, ticketActivitiesRes, tiTasksRes, tiTaskActivitiesRes] = await Promise.all([
        supabase.from("tickets").select("*").order("created_at", { ascending: false }),
        supabase.from("ticket_activities").select("*").order("created_at", { ascending: false }),
        supabase.from("ti_tasks").select("*").order("created_at", { ascending: false }),
        supabase.from("ti_task_activities").select("*").order("created_at", { ascending: false }),
      ]);

      if (ticketsRes.error) throw ticketsRes.error;
      if (ticketActivitiesRes.error) throw ticketActivitiesRes.error;
      if (tiTasksRes.error) throw tiTasksRes.error;
      if (tiTaskActivitiesRes.error) throw tiTaskActivitiesRes.error;

      setTickets(ticketsRes.data || []);
      setTicketActivities(ticketActivitiesRes.data || []);
      setTiTasks(tiTasksRes.data || []);
      setTiTaskActivities(tiTaskActivitiesRes.data || []);
    } catch (error: any) {
      toast({
        title: "Error al cargar datos",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle cell value change
  const onCellValueChanged = async (params: any, tableName: "tickets" | "ticket_activities" | "ti_tasks" | "ti_task_activities") => {
    const { data, colDef } = params;
    const field = colDef.field;
    const value = data[field];
    const id = data.id;

    try {
      const { error } = await supabase
        .from(tableName as any)
        .update({ [field]: value })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Actualizado",
        description: `Campo ${field} actualizado correctamente`,
      });
    } catch (error: any) {
      toast({
        title: "Error al actualizar",
        description: error.message,
        variant: "destructive",
      });
      // Revert change
      await fetchAllData();
    }
  };

  // Column definitions for tickets
  const ticketsColumns: ColDef[] = useMemo(() => [
    { field: "id", headerName: "ID", width: 100, editable: false },
    { field: "code", headerName: "Código", width: 150, editable: false },
    { field: "subject", headerName: "Asunto", width: 250, editable: true },
    { field: "description", headerName: "Descripción", width: 300, editable: true },
    { field: "status", headerName: "Estado", width: 150, editable: true },
    { field: "priority", headerName: "Prioridad", width: 150, editable: true },
    { field: "category", headerName: "Categoría", width: 150, editable: true },
    { field: "requester", headerName: "Solicitante", width: 200, editable: true },
    { field: "requester_email", headerName: "Email", width: 200, editable: true },
    { field: "requester_sede", headerName: "Sede", width: 150, editable: true },
    { field: "requester_area", headerName: "Área", width: 150, editable: true },
    { field: "assignee", headerName: "Asignado", width: 200, editable: true },
    { field: "activities_progress_avg", headerName: "Progreso", width: 120, editable: true },
    { field: "created_at", headerName: "Creado", width: 180, editable: false },
    { field: "updated_at", headerName: "Actualizado", width: 180, editable: false },
  ], []);

  // Column definitions for ticket activities
  const ticketActivitiesColumns: ColDef[] = useMemo(() => [
    { field: "id", headerName: "ID", width: 100, editable: false },
    { field: "ticket_id", headerName: "Ticket ID", width: 100, editable: false },
    { field: "activity_number", headerName: "Número", width: 100, editable: true },
    { field: "description", headerName: "Descripción", width: 300, editable: true },
    { field: "due_date", headerName: "Fecha Vencimiento", width: 150, editable: true },
    { field: "start_date", headerName: "Fecha Inicio", width: 150, editable: true },
    { field: "start_time", headerName: "Hora Inicio", width: 120, editable: true },
    { field: "end_time", headerName: "Hora Fin", width: 120, editable: true },
    { field: "progress", headerName: "Progreso", width: 100, editable: true },
    { field: "completed", headerName: "Completada", width: 120, editable: true },
    { field: "completion_date", headerName: "Fecha Completado", width: 150, editable: true },
    { field: "completion_time", headerName: "Hora Completado", width: 150, editable: true },
    { field: "duration_days", headerName: "Duración (días)", width: 130, editable: true },
    { field: "created_at", headerName: "Creado", width: 180, editable: false },
  ], []);

  // Column definitions for TI tasks
  const tiTasksColumns: ColDef[] = useMemo(() => [
    { field: "id", headerName: "ID", width: 100, editable: false },
    { field: "code", headerName: "Código", width: 150, editable: false },
    { field: "subject", headerName: "Asunto", width: 250, editable: true },
    { field: "description", headerName: "Descripción", width: 300, editable: true },
    { field: "status", headerName: "Estado", width: 150, editable: true },
    { field: "priority", headerName: "Prioridad", width: 150, editable: true },
    { field: "category", headerName: "Categoría", width: 150, editable: true },
    { field: "area", headerName: "Área", width: 150, editable: true },
    { field: "sede", headerName: "Sede", width: 150, editable: true },
    { field: "assignee", headerName: "Asignado", width: 200, editable: true },
    { field: "activities_progress_avg", headerName: "Progreso", width: 120, editable: true },
    { field: "conformidad_status", headerName: "Conformidad", width: 130, editable: true },
    { field: "conformidad_date", headerName: "Fecha Conformidad", width: 180, editable: true },
    { field: "reminder_date", headerName: "Fecha Recordatorio", width: 180, editable: true },
    { field: "created_at", headerName: "Creado", width: 180, editable: false },
    { field: "updated_at", headerName: "Actualizado", width: 180, editable: false },
  ], []);

  // Column definitions for TI task activities
  const tiTaskActivitiesColumns: ColDef[] = useMemo(() => [
    { field: "id", headerName: "ID", width: 100, editable: false },
    { field: "ti_task_id", headerName: "Tarea TI ID", width: 100, editable: false },
    { field: "activity_number", headerName: "Número", width: 100, editable: true },
    { field: "description", headerName: "Descripción", width: 300, editable: true },
    { field: "due_date", headerName: "Fecha Vencimiento", width: 150, editable: true },
    { field: "start_date", headerName: "Fecha Inicio", width: 150, editable: true },
    { field: "start_time", headerName: "Hora Inicio", width: 120, editable: true },
    { field: "end_time", headerName: "Hora Fin", width: 120, editable: true },
    { field: "progress", headerName: "Progreso", width: 100, editable: true },
    { field: "completed", headerName: "Completada", width: 120, editable: true },
    { field: "completion_date", headerName: "Fecha Completado", width: 150, editable: true },
    { field: "completion_time", headerName: "Hora Completado", width: 150, editable: true },
    { field: "duration_days", headerName: "Duración (días)", width: 130, editable: true },
    { field: "created_at", headerName: "Creado", width: 180, editable: false },
  ], []);

  const defaultColDef = useMemo(() => ({
    sortable: true,
    filter: true,
    resizable: true,
  }), []);

  const onFilterTextBoxChanged = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchText(e.target.value);
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <p>Cargando datos...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Base de Datos</h1>
          <p className="text-muted-foreground">Visualización y edición de tablas del sistema</p>
        </div>

        <Card className="p-6">
          <Tabs defaultValue="tickets" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="tickets">Tickets</TabsTrigger>
              <TabsTrigger value="ticket-activities">Actividades de Tickets</TabsTrigger>
              <TabsTrigger value="ti-tasks">Tareas TI</TabsTrigger>
              <TabsTrigger value="ti-task-activities">Actividades TI</TabsTrigger>
            </TabsList>

            <TabsContent value="tickets" className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Buscar en todos los campos..."
                  onChange={onFilterTextBoxChanged}
                  className="max-w-sm"
                />
              </div>
              <div className="ag-theme-alpine" style={{ height: 600, width: "100%" }}>
                <AgGridReact
                  rowData={tickets}
                  columnDefs={ticketsColumns}
                  defaultColDef={defaultColDef}
                  quickFilterText={searchText}
                  onCellValueChanged={(params) => onCellValueChanged(params, "tickets")}
                  pagination={true}
                  paginationPageSize={20}
                />
              </div>
            </TabsContent>

            <TabsContent value="ticket-activities" className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Buscar en todos los campos..."
                  onChange={onFilterTextBoxChanged}
                  className="max-w-sm"
                />
              </div>
              <div className="ag-theme-alpine" style={{ height: 600, width: "100%" }}>
                <AgGridReact
                  rowData={ticketActivities}
                  columnDefs={ticketActivitiesColumns}
                  defaultColDef={defaultColDef}
                  quickFilterText={searchText}
                  onCellValueChanged={(params) => onCellValueChanged(params, "ticket_activities")}
                  pagination={true}
                  paginationPageSize={20}
                />
              </div>
            </TabsContent>

            <TabsContent value="ti-tasks" className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Buscar en todos los campos..."
                  onChange={onFilterTextBoxChanged}
                  className="max-w-sm"
                />
              </div>
              <div className="ag-theme-alpine" style={{ height: 600, width: "100%" }}>
                <AgGridReact
                  rowData={tiTasks}
                  columnDefs={tiTasksColumns}
                  defaultColDef={defaultColDef}
                  quickFilterText={searchText}
                  onCellValueChanged={(params) => onCellValueChanged(params, "ti_tasks")}
                  pagination={true}
                  paginationPageSize={20}
                />
              </div>
            </TabsContent>

            <TabsContent value="ti-task-activities" className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Buscar en todos los campos..."
                  onChange={onFilterTextBoxChanged}
                  className="max-w-sm"
                />
              </div>
              <div className="ag-theme-alpine" style={{ height: 600, width: "100%" }}>
                <AgGridReact
                  rowData={tiTaskActivities}
                  columnDefs={tiTaskActivitiesColumns}
                  defaultColDef={defaultColDef}
                  quickFilterText={searchText}
                  onCellValueChanged={(params) => onCellValueChanged(params, "ti_task_activities")}
                  pagination={true}
                  paginationPageSize={20}
                />
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </DashboardLayout>
  );
}
