import { useState, useRef } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar, Download, Eye, Printer, Upload, X, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { MaintenanceReportPreview } from "./MaintenanceReportPreview";

interface PhotoItem {
  id: string;
  file: File | null;
  url: string;
  description: string;
}

interface MaintenanceReportData {
  // Datos Generales
  fechaInforme: Date | undefined;
  nombreUsuario: string;
  areaUsuario: string;
  codigoEquipo: string;
  nombreEquipo: string;
  nroOrdenMantenimiento: string;
  tipoMantenimiento: string;
  // Historial del Servicio
  tituloInforme: string;
  reporteFalla: string;
  evaluacionAnalisis: string;
  causaRaiz: string;
  conclusionesRecomendaciones: string;
  // Panel Fotográfico
  fotos: PhotoItem[];
  // Firma
  nombreFirmante: string;
  cargoFirmante: string;
  // Metadata
  codigoDocumento: string;
  version: string;
  fechaDocumento: string;
}

const initialReportData: MaintenanceReportData = {
  fechaInforme: new Date(),
  nombreUsuario: "",
  areaUsuario: "",
  codigoEquipo: "",
  nombreEquipo: "",
  nroOrdenMantenimiento: "",
  tipoMantenimiento: "Preventivo – Interno",
  tituloInforme: "",
  reporteFalla: "",
  evaluacionAnalisis: "No Aplica",
  causaRaiz: "No Aplica",
  conclusionesRecomendaciones: "",
  fotos: [
    { id: "1", file: null, url: "", description: "" },
    { id: "2", file: null, url: "", description: "" },
    { id: "3", file: null, url: "", description: "" },
    { id: "4", file: null, url: "", description: "" },
    { id: "5", file: null, url: "", description: "" },
    { id: "6", file: null, url: "", description: "" },
  ],
  nombreFirmante: "Ronald Meza Lazo",
  cargoFirmante: "Supervisor de TI",
  codigoDocumento: "L-TI-FOR-005",
  version: "1.0",
  fechaDocumento: "20/04/2023",
};

const tiposMantenimiento = [
  "Preventivo – Interno",
  "Preventivo – Externo",
  "Correctivo – Interno",
  "Correctivo – Externo",
];

export function MaintenanceReportDesigner() {
  const [reportData, setReportData] = useState<MaintenanceReportData>(initialReportData);
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const handleInputChange = (field: keyof MaintenanceReportData, value: any) => {
    setReportData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = (photoId: string, file: File) => {
    const url = URL.createObjectURL(file);
    setReportData(prev => ({
      ...prev,
      fotos: prev.fotos.map(foto => 
        foto.id === photoId ? { ...foto, file, url } : foto
      ),
    }));
  };

  const handlePhotoDescriptionChange = (photoId: string, description: string) => {
    setReportData(prev => ({
      ...prev,
      fotos: prev.fotos.map(foto => 
        foto.id === photoId ? { ...foto, description } : foto
      ),
    }));
  };

  const handleRemovePhoto = (photoId: string) => {
    setReportData(prev => ({
      ...prev,
      fotos: prev.fotos.map(foto => 
        foto.id === photoId ? { ...foto, file: null, url: "", description: "" } : foto
      ),
    }));
  };

  const addMorePhotos = () => {
    const newId = String(reportData.fotos.length + 1);
    setReportData(prev => ({
      ...prev,
      fotos: [...prev.fotos, { id: newId, file: null, url: "", description: "" }],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                Vista Previa
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-5xl max-h-[95vh] overflow-auto p-0">
              <MaintenanceReportPreview data={reportData} />
            </DialogContent>
          </Dialog>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exportar PDF
          </Button>
          <Button variant="outline">
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">1. Datos Generales</TabsTrigger>
          <TabsTrigger value="historial">2. Historial del Servicio</TabsTrigger>
          <TabsTrigger value="fotos">3. Panel Fotográfico</TabsTrigger>
          <TabsTrigger value="firma">4. Firma</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Datos Generales</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Fecha del Informe</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !reportData.fechaInforme && "text-muted-foreground"
                      )}
                    >
                      <Calendar className="mr-2 h-4 w-4" />
                      {reportData.fechaInforme ? (
                        format(reportData.fechaInforme, "dd/MM/yyyy", { locale: es })
                      ) : (
                        "Seleccionar fecha"
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={reportData.fechaInforme}
                      onSelect={(date) => handleInputChange("fechaInforme", date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="nombreUsuario">Nombre del Usuario</Label>
                <Input
                  id="nombreUsuario"
                  value={reportData.nombreUsuario}
                  onChange={(e) => handleInputChange("nombreUsuario", e.target.value)}
                  placeholder="Ej: Maciel Apaza"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="areaUsuario">Área del Usuario</Label>
                <Input
                  id="areaUsuario"
                  value={reportData.areaUsuario}
                  onChange={(e) => handleInputChange("areaUsuario", e.target.value)}
                  placeholder="Ej: SSOMA"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="codigoEquipo">Código del Equipo</Label>
                <Input
                  id="codigoEquipo"
                  value={reportData.codigoEquipo}
                  onChange={(e) => handleInputChange("codigoEquipo", e.target.value)}
                  placeholder="Ej: LA-LAP-015"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nombreEquipo">Nombre del Equipo</Label>
                <Input
                  id="nombreEquipo"
                  value={reportData.nombreEquipo}
                  onChange={(e) => handleInputChange("nombreEquipo", e.target.value)}
                  placeholder="Ej: Laptop"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nroOrdenMantenimiento">Nro. Orden de Mantenimiento</Label>
                <Input
                  id="nroOrdenMantenimiento"
                  value={reportData.nroOrdenMantenimiento}
                  onChange={(e) => handleInputChange("nroOrdenMantenimiento", e.target.value)}
                  placeholder="Ej: 035"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="tipoMantenimiento">Tipo de Mantenimiento</Label>
                <Select
                  value={reportData.tipoMantenimiento}
                  onValueChange={(value) => handleInputChange("tipoMantenimiento", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {tiposMantenimiento.map((tipo) => (
                      <SelectItem key={tipo} value={tipo}>
                        {tipo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historial" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Historial del Servicio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tituloInforme">JJ. Título del Informe</Label>
                <Textarea
                  id="tituloInforme"
                  value={reportData.tituloInforme}
                  onChange={(e) => handleInputChange("tituloInforme", e.target.value)}
                  placeholder="Ej: Mantenimiento Preventivo Programado para limpieza y aplicación de pasta térmica"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reporteFalla">KK. Reporte de la Falla</Label>
                <Textarea
                  id="reporteFalla"
                  value={reportData.reporteFalla}
                  onChange={(e) => handleInputChange("reporteFalla", e.target.value)}
                  placeholder="Ej: Mantenimiento Preventivo Programado"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="evaluacionAnalisis">LL. Evaluación y Análisis</Label>
                <Textarea
                  id="evaluacionAnalisis"
                  value={reportData.evaluacionAnalisis}
                  onChange={(e) => handleInputChange("evaluacionAnalisis", e.target.value)}
                  placeholder="Ej: No Aplica"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="causaRaiz">MM. Causa Raíz de la Falla</Label>
                <Textarea
                  id="causaRaiz"
                  value={reportData.causaRaiz}
                  onChange={(e) => handleInputChange("causaRaiz", e.target.value)}
                  placeholder="Ej: No Aplica"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="conclusionesRecomendaciones">NN. Conclusiones / Recomendaciones</Label>
                <Textarea
                  id="conclusionesRecomendaciones"
                  value={reportData.conclusionesRecomendaciones}
                  onChange={(e) => handleInputChange("conclusionesRecomendaciones", e.target.value)}
                  placeholder="Ej: Renovar la pasta termica periódicamente cada 6 meses"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fotos" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Panel Fotográfico (Fotos, descripción)</CardTitle>
                <Button variant="outline" size="sm" onClick={addMorePhotos}>
                  <Plus className="h-4 w-4 mr-1" />
                  Agregar Foto
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {reportData.fotos.map((foto, index) => (
                  <div key={foto.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="font-semibold">Foto {index + 1}</Label>
                      {foto.url && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemovePhoto(foto.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                    
                    {foto.url ? (
                      <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                        <img
                          src={foto.url}
                          alt={`Foto ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className="aspect-video rounded-lg border-2 border-dashed border-muted-foreground/25 flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors"
                        onClick={() => fileInputRefs.current[foto.id]?.click()}
                      >
                        <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                        <span className="text-sm text-muted-foreground">
                          Clic para subir imagen
                        </span>
                        <input
                          ref={(el) => (fileInputRefs.current[foto.id] = el)}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handlePhotoUpload(foto.id, file);
                          }}
                        />
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor={`desc-${foto.id}`}>Descripción</Label>
                      <Input
                        id={`desc-${foto.id}`}
                        value={foto.description}
                        onChange={(e) => handlePhotoDescriptionChange(foto.id, e.target.value)}
                        placeholder="Descripción de la imagen"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="firma" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Información de Firma</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nombreFirmante">Nombre del Firmante</Label>
                <Input
                  id="nombreFirmante"
                  value={reportData.nombreFirmante}
                  onChange={(e) => handleInputChange("nombreFirmante", e.target.value)}
                  placeholder="Ej: Ronald Meza Lazo"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cargoFirmante">Cargo del Firmante</Label>
                <Input
                  id="cargoFirmante"
                  value={reportData.cargoFirmante}
                  onChange={(e) => handleInputChange("cargoFirmante", e.target.value)}
                  placeholder="Ej: Supervisor de TI"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="codigoDocumento">Código del Documento</Label>
                <Input
                  id="codigoDocumento"
                  value={reportData.codigoDocumento}
                  onChange={(e) => handleInputChange("codigoDocumento", e.target.value)}
                  placeholder="Ej: L-TI-FOR-005"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="version">Versión</Label>
                <Input
                  id="version"
                  value={reportData.version}
                  onChange={(e) => handleInputChange("version", e.target.value)}
                  placeholder="Ej: 1.0"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="fechaDocumento">Fecha del Documento</Label>
                <Input
                  id="fechaDocumento"
                  value={reportData.fechaDocumento}
                  onChange={(e) => handleInputChange("fechaDocumento", e.target.value)}
                  placeholder="Ej: 20/04/2023"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
