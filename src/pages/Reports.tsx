import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/DatePickerWithRange";
import { Badge } from "@/components/ui/badge";
import { Calendar, Download, RefreshCw, Users, Building, TrendingUp } from "lucide-react";
import { TicketsChart } from "@/components/reports/TicketsChart";
import { ReportsTable } from "@/components/reports/ReportsTable";
import { ReportsSummary } from "@/components/reports/ReportsSummary";
import { useReportsData } from "@/hooks/useReportsData";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useUsers } from "@/hooks/useUsers";
import { useEffect } from "react";

type ReportPeriod = "daily" | "weekly" | "monthly" | "custom";
type ReportScope = "all" | "user" | "area";

export default function Reports() {
  const [period, setPeriod] = useState<ReportPeriod>("weekly");
  const [scope, setScope] = useState<ReportScope>("all");
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedArea, setSelectedArea] = useState<string>("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { users, fetchUsers } = useUsers();
  
  // Fetch users on component mount
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const { data, loading, error, refetch } = useReportsData({
    period,
    scope,
    selectedUser,
    selectedArea,
    dateRange
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const handleExport = () => {
    // Export functionality will be implemented later
    console.log("Exporting report...");
  };

  const getFilterDescription = () => {
    let description = "Mostrando datos ";
    
    switch (period) {
      case "daily":
        description += "del día actual";
        break;
      case "weekly":
        description += "de los últimos 7 días";
        break;
      case "monthly":
        description += "del mes actual";
        break;
      case "custom":
        if (dateRange?.from && dateRange?.to) {
          description += `desde ${format(dateRange.from, "dd 'de' MMMM", { locale: es })} hasta ${format(dateRange.to, "dd 'de' MMMM", { locale: es })}`;
        } else {
          description += "personalizado";
        }
        break;
    }

    if (scope === "user" && selectedUser) {
      const user = users.find(u => u.user_id === selectedUser);
      description += ` para ${user?.full_name || "usuario seleccionado"}`;
    } else if (scope === "area" && selectedArea) {
      description += ` del área ${selectedArea}`;
    } else {
      description += " para todos los usuarios";
    }

    return description;
  };

  const uniqueAreas = Array.from(new Set(users.map(user => user.area).filter(Boolean)));

  return (
    <div className="flex-1 space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Reportes</h2>
          <p className="text-muted-foreground">
            Análisis detallado de tickets y rendimiento del sistema
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Filters Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Filtros de Reporte
          </CardTitle>
          <CardDescription>
            Configure los parámetros para generar su reporte personalizado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Period Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Período</label>
              <Select value={period} onValueChange={(value: ReportPeriod) => setPeriod(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Diario</SelectItem>
                  <SelectItem value="weekly">Semanal</SelectItem>
                  <SelectItem value="monthly">Mensual</SelectItem>
                  <SelectItem value="custom">Fechas Personalizadas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Scope Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Alcance</label>
              <Select value={scope} onValueChange={(value: ReportScope) => {
                setScope(value);
                if (value !== "user") setSelectedUser("");
                if (value !== "area") setSelectedArea("");
              }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Todos los usuarios
                    </div>
                  </SelectItem>
                  <SelectItem value="user">Por usuario</SelectItem>
                  <SelectItem value="area">
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      Por área
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* User Filter */}
            {scope === "user" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Usuario</label>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar usuario" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.user_id} value={user.user_id}>
                        {user.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Area Filter */}
            {scope === "area" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Área</label>
                <Select value={selectedArea} onValueChange={setSelectedArea}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar área" />
                  </SelectTrigger>
                  <SelectContent>
                    {uniqueAreas.map((area) => (
                      <SelectItem key={area} value={area}>
                        {area}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Custom Date Range */}
            {period === "custom" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Rango de Fechas</label>
                <DatePickerWithRange 
                  date={dateRange} 
                  setDate={setDateRange}
                />
              </div>
            )}
          </div>

          {/* Filter Description */}
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {getFilterDescription()}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-destructive mb-2">{error}</p>
              <Button variant="outline" onClick={handleRefresh}>
                Reintentar
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (!data || (data.summary.totalTickets === 0)) ? (
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <div className="text-center text-muted-foreground">
              <p>No hay datos disponibles para los filtros seleccionados</p>
              <p className="text-sm mt-2">Intente ajustar los filtros de fecha o alcance</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Cards */}
          <ReportsSummary data={data} />

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TicketsChart data={data?.chartData || []} title="Tickets por Estado" />
            <TicketsChart 
              data={data?.priorityData || []} 
              title="Tickets por Prioridad" 
              dataKey="priority"
            />
          </div>

          {/* Detailed Table */}
          <ReportsTable data={data?.tableData || []} />
        </>
      )}
    </div>
  );
}