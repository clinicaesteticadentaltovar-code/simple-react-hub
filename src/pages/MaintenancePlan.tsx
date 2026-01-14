import { useState, useRef, useMemo, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Printer, 
  Download, 
  Search, 
  Filter,
  Calendar,
  Check,
  X,
  Save,
  ChevronsUpDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useMaintenancePlan, MaintenanceItem } from "@/hooks/useMaintenancePlan";
import { useEquipos } from "@/hooks/useInventario";
import { useSettings } from "@/hooks/useSettings";
import { useUsers } from "@/hooks/useUsers";
import { cn } from "@/lib/utils";
import logoHoriz from "@/assets/logo_horiz.jpg";

const MONTHS = [
  { num: 1, label: "ENE" },
  { num: 2, label: "FEB" },
  { num: 3, label: "MAR" },
  { num: 4, label: "ABR" },
  { num: 5, label: "MAY" },
  { num: 6, label: "JUN" },
  { num: 7, label: "JUL" },
  { num: 8, label: "AGO" },
  { num: 9, label: "SET" },
  { num: 10, label: "OCT" },
  { num: 11, label: "NOV" },
  { num: 12, label: "DIC" },
];

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

export default function MaintenancePlan() {
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [searchQuery, setSearchQuery] = useState("");
  const [tipoFilter, setTipoFilter] = useState<string>("all");
  const [areaFilter, setAreaFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MaintenanceItem | null>(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const {
    items,
    config,
    loading,
    createItem,
    updateItem,
    deleteItem,
    updateSchedule,
    upsertConfig,
    getSchedule,
  } = useMaintenancePlan(selectedYear);

  const { equipos } = useEquipos();
  const { systemAreas } = useSettings();
  const { users, fetchUsers } = useUsers();

  // Fetch users on mount
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Popover states for searchable dropdowns
  const [codigoOpen, setCodigoOpen] = useState(false);
  const [responsableOpen, setResponsableOpen] = useState(false);
  const [areaOpen, setAreaOpen] = useState(false);
  const [codigoSearch, setCodigoSearch] = useState("");
  const [responsableSearch, setResponsableSearch] = useState("");
  const [areaSearch, setAreaSearch] = useState("");

  // Get unique values for filters
  const uniqueAreas = Array.from(new Set(items.map((i) => i.area))).sort();
  const uniqueTipos = Array.from(new Set(equipos.map((e) => e.tipo).filter(Boolean))).sort();

  // Active system areas for dropdown
  const activeSystemAreas = useMemo(() => 
    systemAreas.filter(area => area.is_active).sort((a, b) => a.name.localeCompare(b.name)),
    [systemAreas]
  );

  // Filter equipos by code or type for searchable dropdown
  const filteredEquipos = useMemo(() => {
    if (!codigoSearch) return equipos;
    const search = codigoSearch.toLowerCase();
    return equipos.filter(e => 
      e.codigo?.toLowerCase().includes(search) || 
      e.tipo?.toLowerCase().includes(search)
    );
  }, [equipos, codigoSearch]);

  // Filter users for searchable dropdown
  const filteredUsers = useMemo(() => {
    if (!responsableSearch) return users;
    const search = responsableSearch.toLowerCase();
    return users.filter(u => 
      u.full_name.toLowerCase().includes(search) || 
      u.email.toLowerCase().includes(search) ||
      u.area?.toLowerCase().includes(search)
    );
  }, [users, responsableSearch]);

  // Filter areas for searchable dropdown
  const filteredAreas = useMemo(() => {
    if (!areaSearch) return activeSystemAreas;
    const search = areaSearch.toLowerCase();
    return activeSystemAreas.filter(a => a.name.toLowerCase().includes(search));
  }, [activeSystemAreas, areaSearch]);

  // Form state for add/edit
  const [formData, setFormData] = useState({
    area: "",
    tipo_equipo: "",
    cargo_responsable: "",
    codigo_equipo: "",
    actividad: "",
    tipo: "Interno" as "Interno" | "Externo",
    observaciones: "",
  });

  // Config form state
  const [configForm, setConfigForm] = useState({
    code: config?.code || "L-TI-PRG-001",
    version: config?.version || "1.0",
    date: config?.date || new Date().toLocaleDateString("es-PE"),
    elaborado_por: config?.elaborado_por || "",
    puesto_trabajo: config?.puesto_trabajo || "",
  });

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      searchQuery === "" ||
      item.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tipo_equipo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.actividad.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.codigo_equipo?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (item.cargo_responsable?.toLowerCase() || "").includes(searchQuery.toLowerCase());

    const matchesTipo = tipoFilter === "all" || item.tipo === tipoFilter;
    const matchesArea = areaFilter === "all" || item.area === areaFilter;

    return matchesSearch && matchesTipo && matchesArea;
  });

  const handleAddItem = () => {
    setFormData({
      area: "",
      tipo_equipo: "",
      cargo_responsable: "",
      codigo_equipo: "",
      actividad: "",
      tipo: "Interno",
      observaciones: "",
    });
    setEditingItem(null);
    setIsAddModalOpen(true);
  };

  const handleEditItem = (item: MaintenanceItem) => {
    setFormData({
      area: item.area,
      tipo_equipo: item.tipo_equipo,
      cargo_responsable: item.cargo_responsable || "",
      codigo_equipo: item.codigo_equipo || "",
      actividad: item.actividad,
      tipo: item.tipo,
      observaciones: item.observaciones || "",
    });
    setEditingItem(item);
    setIsAddModalOpen(true);
  };

  const handleSaveItem = async () => {
    if (!formData.area || !formData.tipo_equipo || !formData.actividad) {
      toast.error("Área, Tipo de Equipo y Actividad son requeridos");
      return;
    }

    if (editingItem) {
      await updateItem.mutateAsync({
        id: editingItem.id,
        ...formData,
      });
    } else {
      await createItem.mutateAsync({
        year: selectedYear,
        ...formData,
      });
    }

    setIsAddModalOpen(false);
  };

  const handleDeleteItem = async (id: string) => {
    if (window.confirm("¿Está seguro de eliminar este ítem?")) {
      await deleteItem.mutateAsync(id);
    }
  };

  const handleToggleProgramado = async (itemId: string, month: number) => {
    const schedule = getSchedule(itemId, month);
    await updateSchedule.mutateAsync({
      itemId,
      month,
      isProgramado: !schedule?.is_programado,
    });
  };

  const handleToggleEjecutado = async (itemId: string, month: number) => {
    const schedule = getSchedule(itemId, month);
    await updateSchedule.mutateAsync({
      itemId,
      month,
      isEjecutado: !schedule?.is_ejecutado,
    });
  };

  const handleSaveConfig = async () => {
    await upsertConfig.mutateAsync(configForm);
    setIsConfigModalOpen(false);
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
      pdf.save(`Plan_Mantenimiento_${selectedYear}.pdf`);

      toast.success("PDF descargado correctamente", { id: "pdf-generation" });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF", { id: "pdf-generation" });
    }
  };

  const displayConfig = config || {
    code: "L-TI-PRG-001",
    version: "1.0",
    date: new Date().toLocaleDateString("es-PE"),
    elaborado_por: "",
    puesto_trabajo: "",
    fecha_actualizacion: new Date().toLocaleDateString("es-PE"),
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold">Plan de Mantenimiento</h1>
          <p className="text-muted-foreground">
            Gestiona el programa anual de mantenimiento de equipos
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-[120px]">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => {
            setConfigForm({
              code: config?.code || "L-TI-PRG-001",
              version: config?.version || "1.0",
              date: config?.date || new Date().toLocaleDateString("es-PE"),
              elaborado_por: config?.elaborado_por || "",
              puesto_trabajo: config?.puesto_trabajo || "",
            });
            setIsConfigModalOpen(true);
          }}>
            <Edit2 className="h-4 w-4 mr-2" />
            Configurar
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
          <Button variant="outline" onClick={handleDownloadPDF}>
            <Download className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button onClick={handleAddItem}>
            <Plus className="h-4 w-4 mr-2" />
            Agregar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="print:hidden">
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por área, equipo, actividad, código..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={areaFilter} onValueChange={setAreaFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Área" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las Áreas</SelectItem>
                {uniqueAreas.map((area) => (
                  <SelectItem key={area} value={area}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={tipoFilter} onValueChange={setTipoFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los Tipos</SelectItem>
                <SelectItem value="Interno">Interno</SelectItem>
                <SelectItem value="Externo">Externo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 print:hidden">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{items.length}</div>
            <div className="text-sm text-muted-foreground">Total Equipos</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-yellow-600">
              {items.reduce((acc, item) => {
                return acc + MONTHS.filter((m) => getSchedule(item.id, m.num)?.is_programado).length;
              }, 0)}
            </div>
            <div className="text-sm text-muted-foreground">Programados (P)</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-green-600">
              {items.reduce((acc, item) => {
                return acc + MONTHS.filter((m) => getSchedule(item.id, m.num)?.is_ejecutado).length;
              }, 0)}
            </div>
            <div className="text-sm text-muted-foreground">Ejecutados (E)</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">
              {items.filter((i) => i.tipo === "Interno").length} / {items.filter((i) => i.tipo === "Externo").length}
            </div>
            <div className="text-sm text-muted-foreground">Interno / Externo</div>
          </CardContent>
        </Card>
      </div>

      {/* Printable Report */}
      <div ref={printRef} className="bg-white print:block">
        {/* Report Header */}
        <div className="border-2 border-black mb-0 print:mb-0">
          <div className="flex">
            <div className="w-36 border-r-2 border-black p-2 flex items-center justify-center">
              <img src={logoHoriz} alt="Logo" className="h-14 object-contain" />
            </div>
            <div className="flex-1 flex items-center justify-center border-r-2 border-black">
              <h1 className="text-lg font-bold text-center px-4">
                PROGRAMA ANUAL DE MANTENIMIENTO DE EQUIPOS DE CÓMPUTO Y OTROS
              </h1>
            </div>
            <div className="w-44 text-xs">
              <div className="border-b border-black p-1">
                <span className="font-semibold">Código:</span> {displayConfig.code}
              </div>
              <div className="border-b border-black p-1">
                <span className="font-semibold">Versión:</span> {displayConfig.version}
              </div>
              <div className="p-1">
                <span className="font-semibold">Fecha:</span> {displayConfig.date}
              </div>
            </div>
          </div>
        </div>

        {/* Elaborado por section */}
        <div className="border-x-2 border-b-2 border-black mb-4 print:mb-2">
          <div className="flex text-sm">
            <div className="flex items-center border-r-2 border-black px-3 py-1">
              <span className="font-semibold">Elaborado por:</span>
              <span className="ml-2">{displayConfig.elaborado_por || "—"}</span>
            </div>
            <div className="flex items-center border-r-2 border-black px-3 py-1">
              <span className="font-semibold italic">Puesto de trabajo</span>
              <span className="ml-2">{displayConfig.puesto_trabajo || "—"}</span>
            </div>
            <div className="flex-1" />
            <div className="flex items-center px-3 py-1">
              <span className="font-semibold">Fecha Actualización:</span>
              <span className="ml-2">{displayConfig.fecha_actualizacion || config?.fecha_actualizacion || "—"}</span>
            </div>
          </div>
        </div>

        {/* Main Table */}
        <div className="overflow-x-auto">
          <Table className="border-2 border-black text-xs">
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="border border-black text-center font-bold w-10" rowSpan={2}>
                  N°
                </TableHead>
                <TableHead className="border border-black text-center font-bold w-20" rowSpan={2}>
                  ÁREA
                </TableHead>
                <TableHead className="border border-black text-center font-bold" rowSpan={2}>
                  TIPO DE EQUIPO
                </TableHead>
                <TableHead className="border border-black text-center font-bold" rowSpan={2}>
                  CARGO DEL RESPONSABLE
                </TableHead>
                <TableHead className="border border-black text-center font-bold" rowSpan={2}>
                  CODIGO DEL EQUIPO
                </TableHead>
                <TableHead className="border border-black text-center font-bold" rowSpan={2}>
                  ACTIVIDAD
                </TableHead>
                <TableHead className="border border-black text-center font-bold w-20" rowSpan={2}>
                  TIPO<br />(Interno o Externo)
                </TableHead>
                <TableHead className="border border-black text-center font-bold" colSpan={12}>
                  AÑO {selectedYear}
                </TableHead>
                <TableHead className="border border-black text-center font-bold" rowSpan={2}>
                  OBSERVACIONES
                </TableHead>
                <TableHead className="border border-black text-center font-bold w-20 print:hidden" rowSpan={2}>
                  ACCIONES
                </TableHead>
              </TableRow>
              <TableRow className="bg-muted/50">
                {MONTHS.map((m) => (
                  <TableHead key={m.num} className="border border-black text-center font-bold w-8 p-1">
                    {m.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={21} className="text-center py-8">
                    Cargando...
                  </TableCell>
                </TableRow>
              ) : filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={21} className="text-center py-8 text-muted-foreground">
                    No hay equipos en el plan. Haga clic en "Agregar" para comenzar.
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell className="border border-black text-center">{index + 1}</TableCell>
                    <TableCell className="border border-black text-center">{item.area}</TableCell>
                    <TableCell className="border border-black text-center">{item.tipo_equipo}</TableCell>
                    <TableCell className="border border-black text-center">{item.cargo_responsable || "—"}</TableCell>
                    <TableCell className="border border-black text-center font-mono">{item.codigo_equipo || "—"}</TableCell>
                    <TableCell className="border border-black text-center">{item.actividad}</TableCell>
                    <TableCell className="border border-black text-center">{item.tipo}</TableCell>
                    {MONTHS.map((m) => {
                      const schedule = getSchedule(item.id, m.num);
                      return (
                        <TableCell
                          key={m.num}
                          className="border border-black p-0 text-center cursor-pointer print:cursor-default"
                        >
                          <div className="flex flex-col">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  onClick={() => handleToggleProgramado(item.id, m.num)}
                                  className={`text-xs font-bold py-0.5 hover:bg-yellow-200 transition-colors print:hover:bg-transparent ${
                                    schedule?.is_programado ? "bg-yellow-300" : ""
                                  }`}
                                >
                                  {schedule?.is_programado ? "P" : ""}
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{schedule?.is_programado ? "Quitar Programado" : "Marcar Programado"}</p>
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  onClick={() => handleToggleEjecutado(item.id, m.num)}
                                  className={`text-xs font-bold py-0.5 hover:bg-green-200 transition-colors print:hover:bg-transparent ${
                                    schedule?.is_ejecutado ? "bg-green-300" : ""
                                  }`}
                                >
                                  {schedule?.is_ejecutado ? "E" : ""}
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{schedule?.is_ejecutado ? "Quitar Ejecutado" : "Marcar Ejecutado"}</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </TableCell>
                      );
                    })}
                    <TableCell className="border border-black text-center text-xs">
                      {item.observaciones || ""}
                    </TableCell>
                    <TableCell className="border border-black text-center print:hidden">
                      <div className="flex justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleEditItem(item)}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-destructive"
                          onClick={() => handleDeleteItem(item.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Legend */}
        <div className="mt-4 flex gap-6 text-sm print:text-xs">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-yellow-300 border border-black flex items-center justify-center font-bold">
              P
            </div>
            <span>= Programado</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-300 border border-black flex items-center justify-center font-bold">
              E
            </div>
            <span>= Ejecutado</span>
          </div>
        </div>
      </div>

      {/* Add/Edit Item Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={(open) => {
        setIsAddModalOpen(open);
        if (!open) {
          setCodigoSearch("");
          setResponsableSearch("");
          setAreaSearch("");
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Editar Ítem" : "Agregar Ítem al Plan de Mantenimiento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Código del Equipo - Searchable by code or type */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Código del Equipo</Label>
                <Popover open={codigoOpen} onOpenChange={setCodigoOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={codigoOpen}
                      className="w-full justify-between font-normal"
                    >
                      {formData.codigo_equipo || "Buscar código o tipo..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command>
                      <CommandInput 
                        placeholder="Buscar por código o tipo..." 
                        value={codigoSearch}
                        onValueChange={setCodigoSearch}
                      />
                      <CommandList>
                        <CommandEmpty>No se encontró equipo</CommandEmpty>
                        <CommandGroup>
                          {filteredEquipos.slice(0, 50).map((equipo) => (
                            <CommandItem
                              key={equipo.id}
                              value={`${equipo.codigo}-${equipo.tipo}`}
                              onSelect={() => {
                                setFormData({ 
                                  ...formData, 
                                  codigo_equipo: equipo.codigo,
                                  tipo_equipo: equipo.tipo || formData.tipo_equipo
                                });
                                setCodigoOpen(false);
                                setCodigoSearch("");
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.codigo_equipo === equipo.codigo ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex flex-col">
                                <span className="font-medium">{equipo.codigo}</span>
                                <span className="text-xs text-muted-foreground">
                                  {equipo.tipo} - {equipo.nombre}
                                </span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label>Tipo de Equipo *</Label>
                <Input
                  value={formData.tipo_equipo}
                  onChange={(e) => setFormData({ ...formData, tipo_equipo: e.target.value })}
                  placeholder="Se llena al seleccionar código"
                  className="bg-muted/50"
                />
              </div>
            </div>

            {/* Responsable - Searchable, auto-fills area */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Responsable</Label>
                <Popover open={responsableOpen} onOpenChange={setResponsableOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={responsableOpen}
                      className="w-full justify-between font-normal"
                    >
                      <span className="truncate">
                        {formData.cargo_responsable || "Buscar responsable..."}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command>
                      <CommandInput 
                        placeholder="Buscar por nombre o área..." 
                        value={responsableSearch}
                        onValueChange={setResponsableSearch}
                      />
                      <CommandList>
                        <CommandEmpty>No se encontró usuario</CommandEmpty>
                        <CommandGroup>
                          {filteredUsers.slice(0, 50).map((user) => (
                            <CommandItem
                              key={user.user_id}
                              value={`${user.full_name}-${user.area}`}
                              onSelect={() => {
                                setFormData({ 
                                  ...formData, 
                                  cargo_responsable: user.full_name,
                                  area: user.area || formData.area
                                });
                                setResponsableOpen(false);
                                setResponsableSearch("");
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.cargo_responsable === user.full_name ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex flex-col">
                                <span className="font-medium">{user.full_name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {user.area} - {user.email}
                                </span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label>Área *</Label>
                <Popover open={areaOpen} onOpenChange={setAreaOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={areaOpen}
                      className="w-full justify-between font-normal"
                    >
                      {formData.area || "Seleccionar área..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[250px] p-0" align="start">
                    <Command>
                      <CommandInput 
                        placeholder="Buscar área..." 
                        value={areaSearch}
                        onValueChange={setAreaSearch}
                      />
                      <CommandList>
                        <CommandEmpty>No se encontró área</CommandEmpty>
                        <CommandGroup>
                          {filteredAreas.map((area) => (
                            <CommandItem
                              key={area.id}
                              value={area.name}
                              onSelect={() => {
                                setFormData({ ...formData, area: area.name });
                                setAreaOpen(false);
                                setAreaSearch("");
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.area === area.name ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex items-center gap-2">
                                <div 
                                  className="w-3 h-3 rounded-full" 
                                  style={{ backgroundColor: area.color }}
                                />
                                <span>{area.name}</span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div>
              <Label>Actividad *</Label>
              <Input
                value={formData.actividad}
                onChange={(e) => setFormData({ ...formData, actividad: e.target.value })}
                placeholder="Ej: Limpieza y cambio de pasta térmica"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Tipo</Label>
                <Select
                  value={formData.tipo}
                  onValueChange={(v) => setFormData({ ...formData, tipo: v as "Interno" | "Externo" })}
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
              <div>
                <Label>Observaciones</Label>
                <Input
                  value={formData.observaciones}
                  onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                  placeholder="Opcional"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveItem} disabled={createItem.isPending || updateItem.isPending}>
                <Save className="h-4 w-4 mr-2" />
                Guardar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Config Modal */}
      <Dialog open={isConfigModalOpen} onOpenChange={setIsConfigModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configuración del Documento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Código</Label>
                <Input
                  value={configForm.code}
                  onChange={(e) => setConfigForm({ ...configForm, code: e.target.value })}
                />
              </div>
              <div>
                <Label>Versión</Label>
                <Input
                  value={configForm.version}
                  onChange={(e) => setConfigForm({ ...configForm, version: e.target.value })}
                />
              </div>
              <div>
                <Label>Fecha</Label>
                <Input
                  value={configForm.date}
                  onChange={(e) => setConfigForm({ ...configForm, date: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Elaborado por</Label>
              <Input
                value={configForm.elaborado_por}
                onChange={(e) => setConfigForm({ ...configForm, elaborado_por: e.target.value })}
                placeholder="Nombre del elaborador"
              />
            </div>
            <div>
              <Label>Puesto de trabajo</Label>
              <Input
                value={configForm.puesto_trabajo}
                onChange={(e) => setConfigForm({ ...configForm, puesto_trabajo: e.target.value })}
                placeholder="Ej: Supervisor T.I."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsConfigModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveConfig} disabled={upsertConfig.isPending}>
                <Save className="h-4 w-4 mr-2" />
                Guardar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
