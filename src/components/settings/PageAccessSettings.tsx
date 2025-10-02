import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/hooks/useSettings";
import { Database, Lock } from "lucide-react";

interface PageConfig {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
}

const PAGE_CONFIGS: PageConfig[] = [
  {
    id: 'database',
    name: 'Base de Datos',
    icon: <Database className="h-4 w-4" />,
    description: 'Permite a los administradores acceder y editar tablas directamente'
  }
];

export function PageAccessSettings() {
  const { loading, getSettingValue, updateAppSetting } = useSettings();
  
  const [enabledPages, setEnabledPages] = useState<Record<string, boolean>>({});

  // Load current settings
  useEffect(() => {
    if (!loading) {
      const pageSettings = getSettingValue('enabled_pages', {
        database: true
      });
      
      setEnabledPages(pageSettings);
    }
  }, [loading, getSettingValue]);

  const handlePageChange = async (pageId: string, enabled: boolean) => {
    const newSettings = { ...enabledPages, [pageId]: enabled };
    setEnabledPages(newSettings);
    await updateAppSetting('enabled_pages', newSettings);
  };

  const getEnabledCount = () => {
    return Object.values(enabledPages).filter(Boolean).length;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Páginas Habilitadas
            </CardTitle>
            <CardDescription>
              Controla qué páginas administrativas están disponibles en el sistema
            </CardDescription>
          </div>
          <Badge variant="outline">
            {getEnabledCount()} de {PAGE_CONFIGS.length} habilitadas
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {PAGE_CONFIGS.map((page) => (
          <div key={page.id} className="flex items-center justify-between space-x-4 p-4 border rounded-lg">
            <div className="flex items-start space-x-3 flex-1">
              <div className="mt-1">
                {page.icon}
              </div>
              <div className="space-y-1">
                <Label htmlFor={`page-${page.id}`} className="text-sm font-medium">
                  {page.name}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {page.description}
                </p>
              </div>
            </div>
            <Switch
              id={`page-${page.id}`}
              checked={enabledPages[page.id] || false}
              onCheckedChange={(checked) => handlePageChange(page.id, checked)}
            />
          </div>
        ))}
        
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            ℹ️ Solo los usuarios con permisos de administrador (TI o Gerencia) pueden acceder a estas páginas, independientemente de esta configuración.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
