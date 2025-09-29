import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Settings2, Ticket as TicketIcon, Wrench } from "lucide-react";

interface GeneralReportConfig {
  filters: {
    dates: boolean;
    areas: boolean;
    categories: boolean;
    productivity: boolean;
  };
  ticketCharts: {
    byStatus: boolean;
    byPriority: boolean;
    byAreas: boolean;
    byCategories: boolean;
    byProductivity: boolean;
  };
  tiTaskCharts: {
    byStatus: boolean;
    byPriority: boolean;
    byAreas: boolean;
    byCategories: boolean;
    byProductivity: boolean;
  };
}

export const GeneralReportSettings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [config, setConfig] = useState<GeneralReportConfig>({
    filters: {
      dates: true,
      areas: true,
      categories: true,
      productivity: true,
    },
    ticketCharts: {
      byStatus: true,
      byPriority: true,
      byAreas: true,
      byCategories: true,
      byProductivity: true,
    },
    tiTaskCharts: {
      byStatus: true,
      byPriority: true,
      byAreas: true,
      byCategories: true,
      byProductivity: true,
    },
  });
  const [loading, setLoading] = useState(false);

  const fetchConfig = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'general_report_config')
        .eq('module', 'reports')
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data && data.value) {
        setConfig(data.value as any);
      }
    } catch (error) {
      console.error('Error fetching general report config:', error);
    }
  };

  const saveConfig = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .upsert({
          key: 'general_report_config',
          module: 'reports',
          value: config as any,
          description: 'Configuración general para reportes'
        } as any);

      if (error) throw error;

      toast({
        title: "Éxito",
        description: "Configuración general guardada correctamente"
      });
    } catch (error) {
      console.error('Error saving general report config:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar la configuración",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key: keyof GeneralReportConfig['filters'], value: boolean) => {
    setConfig(prev => ({
      ...prev,
      filters: { ...prev.filters, [key]: value }
    }));
  };

  const updateTicketChart = (key: keyof GeneralReportConfig['ticketCharts'], value: boolean) => {
    setConfig(prev => ({
      ...prev,
      ticketCharts: { ...prev.ticketCharts, [key]: value }
    }));
  };

  const updateTiTaskChart = (key: keyof GeneralReportConfig['tiTaskCharts'], value: boolean) => {
    setConfig(prev => ({
      ...prev,
      tiTaskCharts: { ...prev.tiTaskCharts, [key]: value }
    }));
  };

  useEffect(() => {
    fetchConfig();
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Filtros Disponibles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Filtros Disponibles
          </CardTitle>
          <CardDescription>
            Configura qué filtros estarán disponibles en todos los reportes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-dates">Fechas</Label>
              <Switch
                id="filter-dates"
                checked={config.filters.dates}
                onCheckedChange={(value) => updateFilter('dates', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-areas">Áreas</Label>
              <Switch
                id="filter-areas"
                checked={config.filters.areas}
                onCheckedChange={(value) => updateFilter('areas', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-categories">Categorías</Label>
              <Switch
                id="filter-categories"
                checked={config.filters.categories}
                onCheckedChange={(value) => updateFilter('categories', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-productivity">Productividad</Label>
              <Switch
                id="filter-productivity"
                checked={config.filters.productivity}
                onCheckedChange={(value) => updateFilter('productivity', value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuración de Tickets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TicketIcon className="h-5 w-5" />
            Gráficos de Tickets
          </CardTitle>
          <CardDescription>
            Establece qué gráficos estarán disponibles para los reportes de tickets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-status">Por Estado</Label>
              <Switch
                id="ticket-status"
                checked={config.ticketCharts.byStatus}
                onCheckedChange={(value) => updateTicketChart('byStatus', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-priority">Por Prioridad</Label>
              <Switch
                id="ticket-priority"
                checked={config.ticketCharts.byPriority}
                onCheckedChange={(value) => updateTicketChart('byPriority', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-areas">Por Áreas</Label>
              <Switch
                id="ticket-areas"
                checked={config.ticketCharts.byAreas}
                onCheckedChange={(value) => updateTicketChart('byAreas', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-categories">Por Categorías</Label>
              <Switch
                id="ticket-categories"
                checked={config.ticketCharts.byCategories}
                onCheckedChange={(value) => updateTicketChart('byCategories', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-productivity">Por Productividad</Label>
              <Switch
                id="ticket-productivity"
                checked={config.ticketCharts.byProductivity}
                onCheckedChange={(value) => updateTicketChart('byProductivity', value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuración de Tareas TI */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Gráficos de Tareas TI
          </CardTitle>
          <CardDescription>
            Establece qué gráficos estarán disponibles para los reportes de tareas de TI
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-status">Por Estado</Label>
              <Switch
                id="ti-status"
                checked={config.tiTaskCharts.byStatus}
                onCheckedChange={(value) => updateTiTaskChart('byStatus', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-priority">Por Prioridad</Label>
              <Switch
                id="ti-priority"
                checked={config.tiTaskCharts.byPriority}
                onCheckedChange={(value) => updateTiTaskChart('byPriority', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-areas">Por Áreas</Label>
              <Switch
                id="ti-areas"
                checked={config.tiTaskCharts.byAreas}
                onCheckedChange={(value) => updateTiTaskChart('byAreas', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-categories">Por Categorías</Label>
              <Switch
                id="ti-categories"
                checked={config.tiTaskCharts.byCategories}
                onCheckedChange={(value) => updateTiTaskChart('byCategories', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-productivity">Por Productividad</Label>
              <Switch
                id="ti-productivity"
                checked={config.tiTaskCharts.byProductivity}
                onCheckedChange={(value) => updateTiTaskChart('byProductivity', value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Button onClick={saveConfig} disabled={loading} className="w-full">
        {loading ? "Guardando..." : "Guardar Configuración"}
      </Button>
    </div>
  );
};