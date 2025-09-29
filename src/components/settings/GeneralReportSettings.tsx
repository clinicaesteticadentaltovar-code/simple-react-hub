import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Settings2, Ticket as TicketIcon, Wrench } from "lucide-react";
import { useGeneralReportConfig } from "@/hooks/useGeneralReportConfig";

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
  const { toast } = useToast();
  const { config, loading, saveConfig: saveConfigHook } = useGeneralReportConfig();
  const [localConfig, setLocalConfig] = useState(config);
  const [isSaving, setIsSaving] = useState(false);


  // Sync local config with hook config when it changes
  React.useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const saveConfig = async () => {
    setIsSaving(true);
    try {
      const success = await saveConfigHook(localConfig);
      
      if (success) {
        toast({
          title: "Configuración guardada",
          description: "Los cambios se han aplicado correctamente"
        });
      } else {
        toast({
          title: "Error al guardar",
          description: "No se pudo guardar la configuración. Inténtalo de nuevo.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error saving general report config:', error);
      toast({
        title: "Error de conexión",
        description: "Revisa tu conexión e inténtalo nuevamente.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Validate that at least one filter/chart is enabled
  const hasValidConfiguration = () => {
    const hasFilters = Object.values(localConfig.filters).some(v => v);
    const hasTicketCharts = Object.values(localConfig.ticketCharts).some(v => v);
    const hasTiTaskCharts = Object.values(localConfig.tiTaskCharts).some(v => v);
    return hasFilters || hasTicketCharts || hasTiTaskCharts;
  };

  const updateFilter = (key: keyof GeneralReportConfig['filters'], value: boolean) => {
    setLocalConfig(prev => ({
      ...prev,
      filters: { ...prev.filters, [key]: value }
    }));
  };

  const updateTicketChart = (key: keyof GeneralReportConfig['ticketCharts'], value: boolean) => {
    setLocalConfig(prev => ({
      ...prev,
      ticketCharts: { ...prev.ticketCharts, [key]: value }
    }));
  };

  const updateTiTaskChart = (key: keyof GeneralReportConfig['tiTaskCharts'], value: boolean) => {
    setLocalConfig(prev => ({
      ...prev,
      tiTaskCharts: { ...prev.tiTaskCharts, [key]: value }
    }));
  };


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
                checked={localConfig.filters.dates}
                onCheckedChange={(value) => updateFilter('dates', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-areas">Áreas</Label>
              <Switch
                id="filter-areas"
                checked={localConfig.filters.areas}
                onCheckedChange={(value) => updateFilter('areas', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-categories">Categorías</Label>
              <Switch
                id="filter-categories"
                checked={localConfig.filters.categories}
                onCheckedChange={(value) => updateFilter('categories', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="filter-productivity">Productividad</Label>
              <Switch
                id="filter-productivity"
                checked={localConfig.filters.productivity}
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
                checked={localConfig.ticketCharts.byStatus}
                onCheckedChange={(value) => updateTicketChart('byStatus', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-priority">Por Prioridad</Label>
              <Switch
                id="ticket-priority"
                checked={localConfig.ticketCharts.byPriority}
                onCheckedChange={(value) => updateTicketChart('byPriority', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-areas">Por Áreas</Label>
              <Switch
                id="ticket-areas"
                checked={localConfig.ticketCharts.byAreas}
                onCheckedChange={(value) => updateTicketChart('byAreas', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-categories">Por Categorías</Label>
              <Switch
                id="ticket-categories"
                checked={localConfig.ticketCharts.byCategories}
                onCheckedChange={(value) => updateTicketChart('byCategories', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ticket-productivity">Por Productividad</Label>
              <Switch
                id="ticket-productivity"
                checked={localConfig.ticketCharts.byProductivity}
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
                checked={localConfig.tiTaskCharts.byStatus}
                onCheckedChange={(value) => updateTiTaskChart('byStatus', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-priority">Por Prioridad</Label>
              <Switch
                id="ti-priority"
                checked={localConfig.tiTaskCharts.byPriority}
                onCheckedChange={(value) => updateTiTaskChart('byPriority', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-areas">Por Áreas</Label>
              <Switch
                id="ti-areas"
                checked={localConfig.tiTaskCharts.byAreas}
                onCheckedChange={(value) => updateTiTaskChart('byAreas', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-categories">Por Categorías</Label>
              <Switch
                id="ti-categories"
                checked={localConfig.tiTaskCharts.byCategories}
                onCheckedChange={(value) => updateTiTaskChart('byCategories', value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ti-productivity">Por Productividad</Label>
              <Switch
                id="ti-productivity"
                checked={localConfig.tiTaskCharts.byProductivity}
                onCheckedChange={(value) => updateTiTaskChart('byProductivity', value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2">
        {!hasValidConfiguration() && (
          <p className="text-sm text-muted-foreground text-center">
            Selecciona al menos un filtro o gráfico para guardar la configuración
          </p>
        )}
        <Button 
          onClick={saveConfig} 
          disabled={isSaving || loading || !hasValidConfiguration()} 
          className="w-full"
        >
          {isSaving ? "Guardando..." : "Guardar Configuración"}
        </Button>
      </div>
    </div>
  );
};