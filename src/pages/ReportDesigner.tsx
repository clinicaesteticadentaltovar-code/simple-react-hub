import { useState } from "react";
import { FileText, Settings2, Monitor, Wrench } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GenericReportDesigner } from "@/components/reports/GenericReportDesigner";
import { defaultMaintenanceTemplate, defaultEquipmentListTemplate, defaultServiceOrderTemplate } from "@/types/reportDesigner";

type ReportType = "maintenance" | "equipment-list" | "service-order" | null;

const reportTemplates = [
  {
    id: "maintenance",
    title: "Informe de Mantenimiento de Equipos y Otros",
    description: "Plantilla para documentar el mantenimiento preventivo y correctivo de equipos",
    icon: Settings2,
  },
  {
    id: "equipment-list",
    title: "Lista de Equipos de Cómputo y Otros",
    description: "Plantilla para el inventario y registro de equipos de cómputo, telefonía y otros dispositivos",
    icon: Monitor,
  },
  {
    id: "service-order",
    title: "Orden de Servicio de Mantenimiento de Equipos",
    description: "Plantilla para órdenes de servicio con tipo y modalidad de mantenimiento",
    icon: Wrench,
  },
];

export default function ReportDesigner() {
  const [selectedReport, setSelectedReport] = useState<ReportType>(null);

  if (selectedReport === "maintenance") {
    return (
      <GenericReportDesigner
        onBack={() => setSelectedReport(null)}
        defaultTemplate={defaultMaintenanceTemplate}
        storageKey="maintenance_report_template"
      />
    );
  }

  if (selectedReport === "equipment-list") {
    return (
      <GenericReportDesigner
        onBack={() => setSelectedReport(null)}
        defaultTemplate={defaultEquipmentListTemplate}
        storageKey="equipment_list_report_template"
      />
    );
  }

  if (selectedReport === "service-order") {
    return (
      <GenericReportDesigner
        onBack={() => setSelectedReport(null)}
        defaultTemplate={defaultServiceOrderTemplate}
        storageKey="service_order_report_template"
      />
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
                  Personalizar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
