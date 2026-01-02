import { useState } from "react";
import { FileText, Plus, Eye, Download, Settings2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MaintenanceReportDesigner } from "@/components/reports/MaintenanceReportDesigner";

type ReportType = "maintenance" | null;

const reportTemplates = [
  {
    id: "maintenance",
    title: "Informe de Mantenimiento de Equipos y Otros",
    description: "Plantilla para documentar el mantenimiento preventivo y correctivo de equipos",
    icon: Settings2,
  },
];

export default function ReportDesigner() {
  const [selectedReport, setSelectedReport] = useState<ReportType>(null);

  if (selectedReport === "maintenance") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => setSelectedReport(null)}>
            ← Volver a plantillas
          </Button>
          <h1 className="text-2xl font-bold">Diseñador de Informe de Mantenimiento</h1>
        </div>
        <MaintenanceReportDesigner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6" />
            Diseñador de Reportes
          </h1>
          <p className="text-muted-foreground mt-1">
            Selecciona una plantilla para crear y personalizar reportes
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reportTemplates.map((template) => (
          <Card 
            key={template.id} 
            className="hover:shadow-lg transition-shadow cursor-pointer group"
            onClick={() => setSelectedReport(template.id as ReportType)}
          >
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                  <template.icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-lg">{template.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription>{template.description}</CardDescription>
              <div className="flex gap-2 mt-4">
                <Button variant="secondary" size="sm" className="flex-1">
                  <Plus className="h-4 w-4 mr-1" />
                  Crear
                </Button>
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
