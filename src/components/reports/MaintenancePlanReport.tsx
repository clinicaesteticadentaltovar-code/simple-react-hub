import { useState, useRef } from "react";
import { ArrowLeft, Eye, Printer, Download, Plus, Trash2, Edit2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useEquipos } from "@/hooks/useInventario";

interface MaintenanceItem {
  id: string;
  numero: number;
  area: string;
  tipoEquipo: string;
  cargoResponsable: string;
  codigoEquipo: string;
  actividad: string;
  tipo: "Interno" | "Externo";
  meses: { [key: string]: boolean };
  observaciones: string;
}

interface MaintenancePlanConfig {
  code: string;
  version: string;
  date: string;
  elaboradoPor: string;
  puestoTrabajo: string;
  fechaActualizacion: string;
  year: number;
  items: MaintenanceItem[];
}

const MONTHS = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SET", "OCT", "NOV", "DIC"];

const defaultConfig: MaintenancePlanConfig = {
  code: "L-TI-PRG-001",
  version: "1.2",
  date: new Date().toLocaleDateString('es-PE'),
  elaboradoPor: "",
  puestoTrabajo: "",
  fechaActualizacion: new Date().toLocaleDateString('es-PE'),
  year: new Date().getFullYear(),
  items: [],
};

interface MaintenancePlanReportProps {
  onBack: () => void;
}

export function MaintenancePlanReport({ onBack }: MaintenancePlanReportProps) {
  const [config, setConfig] = useState<MaintenancePlanConfig>(() => {
    try {
      const saved = localStorage.getItem("maintenance_plan_config");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error loading config:', e);
    }
    return defaultConfig;
  });
  
  const [showPreview, setShowPreview] = useState(false);
  const [editingItem, setEditingItem] = useState<MaintenanceItem | null>(null);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  
  const { equipos } = useEquipos();

  // Get unique areas and tipos from equipos
  const uniqueAreas: string[] = Array.from(new Set(equipos.map(eq => eq.sede).filter((s): s is string => Boolean(s)))).sort();
  const uniqueTipos: string[] = Array.from(new Set(equipos.map(eq => eq.tipo).filter((t): t is string => Boolean(t)))).sort();
  const uniqueCodigos: string[] = equipos.map(eq => eq.codigo).filter((c): c is string => Boolean(c)).sort();

  const saveConfig = (newConfig: MaintenancePlanConfig) => {
    setConfig(newConfig);
    localStorage.setItem("maintenance_plan_config", JSON.stringify(newConfig));
  };

  const handleAddItem = () => {
    const newItem: MaintenanceItem = {
      id: `item_${Date.now()}`,
      numero: config.items.length + 1,
      area: "",
      tipoEquipo: "",
      cargoResponsable: "",
      codigoEquipo: "",
      actividad: "",
      tipo: "Interno",
      meses: {},
      observaciones: "",
    };
    setEditingItem(newItem);
    setIsAddingItem(true);
  };

  const handleSaveItem = () => {
    if (!editingItem) return;
    
    if (!editingItem.area || !editingItem.tipoEquipo) {
      toast.error("Área y Tipo de Equipo son requeridos");
      return;
    }

    if (isAddingItem) {
      saveConfig({
        ...config,
        items: [...config.items, editingItem],
      });
    } else {
      saveConfig({
        ...config,
        items: config.items.map(item => 
          item.id === editingItem.id ? editingItem : item
        ),
      });
    }
    
    setEditingItem(null);
    setIsAddingItem(false);
    toast.success(isAddingItem ? "Ítem agregado" : "Ítem actualizado");
  };

  const handleDeleteItem = (id: string) => {
    saveConfig({
      ...config,
      items: config.items
        .filter(item => item.id !== id)
        .map((item, index) => ({ ...item, numero: index + 1 })),
    });
    toast.success("Ítem eliminado");
  };

  const handleMonthToggle = (month: string) => {
    if (!editingItem) return;
    setEditingItem({
      ...editingItem,
      meses: {
        ...editingItem.meses,
        [month]: !editingItem.meses[month],
      },
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    
    try {
      toast.loading("Generando PDF...", { id: "pdf-generation" });
      
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 5;
      
      pdf.addImage(imgData, "PNG", imgX, imgY, imgWidth * ratio, imgHeight * ratio);
      pdf.save(`Plan_Mantenimiento_${config.year}.pdf`);
      
      toast.success("PDF descargado correctamente", { id: "pdf-generation" });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF", { id: "pdf-generation" });
    }
  };

  const handleReset = () => {
    setConfig(defaultConfig);
    localStorage.removeItem("maintenance_plan_config");
    toast.info("Configuración restaurada");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Plan de Mantenimiento de Equipos</h1>
            <p className="text-sm text-muted-foreground">
              Programa anual de mantenimiento de equipos de cómputo y otros
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            Restaurar
          </Button>
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                Vista Previa
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-auto p-0">
              <div className="p-4">
                <div className="flex justify-end gap-2 mb-4">
                  <Button variant="outline" onClick={handlePrint}>
                    <Printer className="h-4 w-4 mr-2" />
                    Imprimir
                  </Button>
                  <Button onClick={handleDownloadPDF}>
                    <Download className="h-4 w-4 mr-2" />
                    Descargar PDF
                  </Button>
                </div>
                <MaintenancePlanPreview config={config} ref={printRef} />
              </div>
            </DialogContent>
          </Dialog>
          <Button onClick={() => {
            localStorage.setItem("maintenance_plan_config", JSON.stringify(config));
            toast.success("Configuración guardada");
          }}>
            <Save className="h-4 w-4 mr-2" />
            Guardar
          </Button>
        </div>
      </div>

      {/* Configuration Form */}
      <div className="grid gap-6 md:grid-cols-2 print:hidden">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Información del Documento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Código</Label>
                <Input
                  value={config.code}
                  onChange={(e) => saveConfig({ ...config, code: e.target.value })}
                />
              </div>
              <div>
                <Label>Versión</Label>
                <Input
                  value={config.version}
                  onChange={(e) => saveConfig({ ...config, version: e.target.value })}
                />
              </div>
              <div>
                <Label>Fecha</Label>
                <Input
                  value={config.date}
                  onChange={(e) => saveConfig({ ...config, date: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Año del Plan</Label>
              <Input
                type="number"
                value={config.year}
                onChange={(e) => saveConfig({ ...config, year: parseInt(e.target.value) || new Date().getFullYear() })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Datos del Elaborador</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Elaborado por</Label>
              <Input
                value={config.elaboradoPor}
                onChange={(e) => saveConfig({ ...config, elaboradoPor: e.target.value })}
                placeholder="Nombre del elaborador"
              />
            </div>
            <div>
              <Label>Puesto de trabajo</Label>
              <Input
                value={config.puestoTrabajo}
                onChange={(e) => saveConfig({ ...config, puestoTrabajo: e.target.value })}
                placeholder="Ej: Supervisor T.I."
              />
            </div>
            <div>
              <Label>Fecha de Actualización</Label>
              <Input
                value={config.fechaActualizacion}
                onChange={(e) => saveConfig({ ...config, fechaActualizacion: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Items Table */}
      <Card className="print:hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Equipos en el Plan</CardTitle>
          <Button onClick={handleAddItem} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Equipo
          </Button>
        </CardHeader>
        <CardContent>
          {config.items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No hay equipos en el plan. Haga clic en "Agregar Equipo" para comenzar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">N°</TableHead>
                    <TableHead>Área</TableHead>
                    <TableHead>Tipo Equipo</TableHead>
                    <TableHead>Cargo Responsable</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Actividad</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Meses Programados</TableHead>
                    <TableHead className="w-24">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {config.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.numero}</TableCell>
                      <TableCell>{item.area}</TableCell>
                      <TableCell>{item.tipoEquipo}</TableCell>
                      <TableCell>{item.cargoResponsable}</TableCell>
                      <TableCell>{item.codigoEquipo}</TableCell>
                      <TableCell>{item.actividad}</TableCell>
                      <TableCell>{item.tipo}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {MONTHS.filter(m => item.meses[m]).map(m => (
                            <span key={m} className="text-xs bg-yellow-200 px-1 rounded">{m}</span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditingItem(item);
                              setIsAddingItem(false);
                            }}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit/Add Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isAddingItem ? "Agregar Equipo" : "Editar Equipo"}</DialogTitle>
          </DialogHeader>
          {editingItem && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Área</Label>
                  <Select
                    value={editingItem.area}
                    onValueChange={(value) => setEditingItem({ ...editingItem, area: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione área" />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueAreas.map(area => (
                        <SelectItem key={area} value={area}>{area}</SelectItem>
                      ))}
                      <SelectItem value="TI">TI</SelectItem>
                      <SelectItem value="Logística">Logística</SelectItem>
                      <SelectItem value="Administración">Administración</SelectItem>
                      <SelectItem value="Operaciones">Operaciones</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tipo de Equipo</Label>
                  <Select
                    value={editingItem.tipoEquipo}
                    onValueChange={(value) => setEditingItem({ ...editingItem, tipoEquipo: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueTipos.map(tipo => (
                        <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Cargo del Responsable</Label>
                  <Input
                    value={editingItem.cargoResponsable}
                    onChange={(e) => setEditingItem({ ...editingItem, cargoResponsable: e.target.value })}
                    placeholder="Ej: Supervisor de TI"
                  />
                </div>
                <div>
                  <Label>Código del Equipo</Label>
                  <Select
                    value={editingItem.codigoEquipo}
                    onValueChange={(value) => setEditingItem({ ...editingItem, codigoEquipo: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione código" />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueCodigos.map(codigo => (
                        <SelectItem key={codigo} value={codigo}>{codigo}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Actividad</Label>
                  <Input
                    value={editingItem.actividad}
                    onChange={(e) => setEditingItem({ ...editingItem, actividad: e.target.value })}
                    placeholder="Ej: Limpieza y cambio de pasta térmica"
                  />
                </div>
                <div>
                  <Label>Tipo (Interno/Externo)</Label>
                  <Select
                    value={editingItem.tipo}
                    onValueChange={(value: "Interno" | "Externo") => setEditingItem({ ...editingItem, tipo: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Interno">Interno</SelectItem>
                      <SelectItem value="Externo">Externo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Meses Programados</Label>
                <div className="grid grid-cols-6 gap-2 mt-2">
                  {MONTHS.map((month) => (
                    <div key={month} className="flex items-center space-x-2">
                      <Checkbox
                        id={month}
                        checked={editingItem.meses[month] || false}
                        onCheckedChange={() => handleMonthToggle(month)}
                      />
                      <Label htmlFor={month} className="text-sm cursor-pointer">{month}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label>Observaciones</Label>
                <Input
                  value={editingItem.observaciones}
                  onChange={(e) => setEditingItem({ ...editingItem, observaciones: e.target.value })}
                  placeholder="Observaciones adicionales"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingItem(null)}>
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button onClick={handleSaveItem}>
                  <Save className="h-4 w-4 mr-2" />
                  Guardar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Preview Component
import { forwardRef } from "react";

interface MaintenancePlanPreviewProps {
  config: MaintenancePlanConfig;
}

const MaintenancePlanPreview = forwardRef<HTMLDivElement, MaintenancePlanPreviewProps>(
  ({ config }, ref) => {
    return (
      <div 
        ref={ref} 
        className="bg-white p-4 min-w-[1100px]"
        style={{ fontFamily: "Arial, sans-serif" }}
      >
        {/* Header */}
        <table className="w-full border-collapse border border-black mb-0">
          <tbody>
            <tr>
              {/* Logo */}
              <td className="border border-black p-2 w-[120px]" rowSpan={2}>
                <img 
                  src="/lovable-uploads/0ad48902-f38c-4c48-8a2b-8ab374774068.png" 
                  alt="Logo" 
                  className="h-14 object-contain"
                />
              </td>
              {/* Title */}
              <td className="border border-black p-2 text-center font-bold text-base" rowSpan={2}>
                PROGRAMA ANUAL DE MANTENIMIENTO DE EQUIPOS DE CÓMPUTO Y OTROS
              </td>
              {/* Metadata */}
              <td className="border border-black p-1 text-xs w-[150px]">
                <div className="flex justify-between">
                  <span className="font-semibold">Código:</span>
                  <span>{config.code}</span>
                </div>
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1 text-xs">
                <div className="flex justify-between">
                  <span>Versión:</span>
                  <span>{config.version}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fecha:</span>
                  <span>{config.date}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Elaborado por row */}
        <table className="w-full border-collapse border border-black border-t-0 mb-2">
          <tbody>
            <tr>
              <td className="border border-black p-2 bg-gray-100 font-semibold text-sm w-[120px]">
                Elaborado por:
              </td>
              <td className="border border-black p-2 text-sm w-[180px]">
                {config.elaboradoPor}
              </td>
              <td className="border border-black p-2 bg-gray-100 font-semibold italic text-sm w-[120px]">
                Puesto de trabajo
              </td>
              <td className="border border-black p-2 text-sm w-[150px]">
                {config.puestoTrabajo}
              </td>
              <td className="border-0 w-[200px]"></td>
              <td className="border border-black p-2 bg-gray-100 font-semibold text-sm w-[150px]">
                Fecha Actualización:
              </td>
              <td className="border border-black p-2 text-sm w-[100px]">
                {config.fechaActualizacion}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Main Data Table */}
        <table className="w-full border-collapse border border-black text-xs">
          <thead>
            <tr className="bg-yellow-300">
              <th className="border border-black p-1 w-8" rowSpan={2}>N°</th>
              <th className="border border-black p-1 w-[80px]" rowSpan={2}>ÁREA</th>
              <th className="border border-black p-1 w-[120px]" rowSpan={2}>TIPO DE EQUIPO</th>
              <th className="border border-black p-1 w-[120px]" rowSpan={2}>CARGO DEL RESPONSABLE</th>
              <th className="border border-black p-1 w-[90px]" rowSpan={2}>CODIGO DEL EQUIPO</th>
              <th className="border border-black p-1 w-[120px]" rowSpan={2}>ACTIVIDAD</th>
              <th className="border border-black p-1 w-[70px]" rowSpan={2}>
                <div>TIPO</div>
                <div className="text-[10px] font-normal">(Interno o Externo)</div>
              </th>
              <th className="border border-black p-1 text-center" colSpan={12}>
                AÑO {config.year}
              </th>
              <th className="border border-black p-1 w-[100px]" rowSpan={2}>OBSERVACIONES</th>
            </tr>
            <tr className="bg-yellow-300">
              {MONTHS.map(month => (
                <th key={month} className="border border-black p-1 w-7 text-[10px]">{month}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {config.items.length === 0 ? (
              // Empty rows for template
              Array.from({ length: 10 }).map((_, index) => (
                <tr key={index}>
                  <td className="border border-black p-1 text-center">{index + 1}</td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1"></td>
                  {MONTHS.map(month => (
                    <td key={month} className="border border-black p-1"></td>
                  ))}
                  <td className="border border-black p-1"></td>
                </tr>
              ))
            ) : (
              config.items.map((item) => (
                <tr key={item.id}>
                  <td className="border border-black p-1 text-center">{item.numero}</td>
                  <td className="border border-black p-1 text-center">{item.area}</td>
                  <td className="border border-black p-1 text-center">{item.tipoEquipo}</td>
                  <td className="border border-black p-1 text-center">{item.cargoResponsable}</td>
                  <td className="border border-black p-1 text-center">{item.codigoEquipo}</td>
                  <td className="border border-black p-1 text-center">{item.actividad}</td>
                  <td className="border border-black p-1 text-center">{item.tipo}</td>
                  {MONTHS.map(month => (
                    <td 
                      key={month} 
                      className={`border border-black p-1 text-center ${item.meses[month] ? 'bg-yellow-200' : ''}`}
                    >
                      {item.meses[month] ? 'P' : ''}
                    </td>
                  ))}
                  <td className="border border-black p-1">{item.observaciones}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Legend */}
        <div className="mt-2 text-xs">
          <span className="font-semibold">Leyenda: </span>
          <span className="inline-flex items-center gap-1">
            <span className="bg-yellow-200 px-2 py-0.5 border border-black">P</span>
            <span>= Programado</span>
          </span>
        </div>
      </div>
    );
  }
);

MaintenancePlanPreview.displayName = "MaintenancePlanPreview";
