import { useState, useRef, useCallback } from "react";
import { Check, X, Pencil, Trash2, ClipboardPaste, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Equipo, TipoEquipo, TIPOS_EQUIPO, SEDES, useEquipos } from "@/hooks/useInventario";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface EquipoEditableTableProps {
  equipos: Equipo[];
  inventarioId: string;
  onEditModal: (equipo: Equipo) => void;
  isLoading: boolean;
}

interface EditingCell {
  equipoId: string;
  field: keyof Equipo;
}

interface PastedEquipo {
  sede: string;
  tipo: TipoEquipo;
  nombre: string;
  marca: string;
  modelo: string;
  nro_serie: string;
  fecha_alta: string;
  fecha_baja: string;
  operativo: boolean;
  red_linea: string;
  tarjeta_sim: string;
}

export function EquipoEditableTable({ equipos, inventarioId, onEditModal, isLoading }: EquipoEditableTableProps) {
  const { updateEquipo, deleteEquipo, createEquipo } = useEquipos(inventarioId);
  const { toast } = useToast();
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [deleteEquipoId, setDeleteEquipoId] = useState<string | null>(null);
  const [pastedData, setPastedData] = useState<PastedEquipo[]>([]);
  const [showPastePreview, setShowPastePreview] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const handleStartEdit = (equipo: Equipo, field: keyof Equipo) => {
    setEditingCell({ equipoId: equipo.id, field });
    setEditValue(String(equipo[field] ?? ""));
  };

  const handleSaveEdit = useCallback((equipo: Equipo) => {
    if (!editingCell) return;
    
    const { field } = editingCell;
    let updateData: Partial<Equipo> = { id: equipo.id };
    
    if (field === "operativo") {
      updateData[field] = editValue === "true";
    } else if (field === "fecha_alta" || field === "fecha_baja") {
      updateData[field] = editValue || null;
    } else {
      (updateData as any)[field] = editValue || null;
    }
    
    updateEquipo.mutate(updateData as Partial<Equipo> & { id: string });
    setEditingCell(null);
  }, [editingCell, editValue, updateEquipo]);

  const handleCancelEdit = () => {
    setEditingCell(null);
    setEditValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent, equipo: Equipo) => {
    if (e.key === "Enter") {
      handleSaveEdit(equipo);
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  const parseTipoFromName = (nombre: string): TipoEquipo => {
    const lowerName = nombre.toLowerCase();
    if (lowerName.includes("laptop") || lowerName.includes("portatil")) return "LAPTOP";
    if (lowerName.includes("computadora") || lowerName.includes("pc") || lowerName.includes("desktop")) return "COMPUTADORA";
    if (lowerName.includes("celular") || lowerName.includes("telefono") || lowerName.includes("movil")) return "CELULAR";
    if (lowerName.includes("camara") || lowerName.includes("cámara")) return "CAMARA";
    if (lowerName.includes("impresora") || lowerName.includes("printer")) return "IMPRESORA";
    if (lowerName.includes("monitor") || lowerName.includes("pantalla")) return "MONITOR";
    if (lowerName.includes("tablet") || lowerName.includes("ipad")) return "TABLET";
    if (lowerName.includes("router")) return "ROUTER";
    if (lowerName.includes("switch")) return "SWITCH";
    if (lowerName.includes("servidor") || lowerName.includes("server")) return "SERVIDOR";
    return "OTRO";
  };

  const parseDate = (dateStr: string): string => {
    if (!dateStr || dateStr.trim() === "" || dateStr === "-") return "";
    
    // Try different date formats
    const cleanDate = dateStr.trim();
    
    // DD/MM/YYYY format
    const ddmmyyyy = cleanDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (ddmmyyyy) {
      const [, day, month, year] = ddmmyyyy;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
    
    // YYYY-MM-DD format (already correct)
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      return cleanDate;
    }
    
    // MM/DD/YYYY format
    const mmddyyyy = cleanDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (mmddyyyy) {
      const [, month, day, year] = mmddyyyy;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
    
    return "";
  };

  const parseOperativo = (value: string): boolean => {
    const lower = value.toLowerCase().trim();
    return lower === "si" || lower === "sí" || lower === "yes" || lower === "true" || lower === "1" || lower === "x";
  };

  const parseSede = (value: string): string => {
    const lower = value.toLowerCase().trim();
    if (lower.includes("lima")) return "Lima";
    if (lower.includes("arequipa")) return "Arequipa";
    return SEDES.find(s => s.toLowerCase() === lower) || "Arequipa";
  };

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const clipboardData = e.clipboardData.getData("text");
    if (!clipboardData) return;

    const rows = clipboardData.split("\n").filter(row => row.trim());
    if (rows.length === 0) return;

    // Skip header row if it contains column names
    const startIndex = rows[0].toLowerCase().includes("nombre") || rows[0].toLowerCase().includes("sede") ? 1 : 0;
    
    const parsed: PastedEquipo[] = [];
    
    for (let i = startIndex; i < rows.length; i++) {
      const cols = rows[i].split("\t");
      if (cols.length < 2) continue; // Need at least sede and nombre
      
      // Expected order: Sede, Nombre, Marca, Modelo, Nro. Serie, Fecha Alta, Fecha Baja, Operativo, Red/Línea, Tarjeta SIM
      const sede = parseSede(cols[0] || "");
      const nombre = cols[1]?.trim() || "";
      
      if (!nombre) continue;
      
      const equipo: PastedEquipo = {
        sede,
        tipo: parseTipoFromName(nombre),
        nombre,
        marca: cols[2]?.trim() || "",
        modelo: cols[3]?.trim() || "",
        nro_serie: cols[4]?.trim() || "",
        fecha_alta: parseDate(cols[5] || ""),
        fecha_baja: parseDate(cols[6] || ""),
        operativo: cols[7] ? parseOperativo(cols[7]) : true,
        red_linea: cols[8]?.trim() || "",
        tarjeta_sim: cols[9]?.trim() || "",
      };
      
      parsed.push(equipo);
    }
    
    if (parsed.length > 0) {
      setPastedData(parsed);
      setShowPastePreview(true);
      e.preventDefault();
    }
  }, []);

  const handleConfirmPaste = async () => {
    let successCount = 0;
    let errorCount = 0;
    
    for (const equipo of pastedData) {
      try {
        await createEquipo.mutateAsync({
          inventario_id: inventarioId,
          sede: equipo.sede,
          tipo: equipo.tipo,
          nombre: equipo.nombre,
          marca: equipo.marca || null,
          modelo: equipo.modelo || null,
          nro_serie: equipo.nro_serie || null,
          fecha_alta: equipo.fecha_alta || null,
          fecha_baja: equipo.fecha_baja || null,
          operativo: equipo.operativo,
          red_linea: equipo.red_linea || null,
          tarjeta_sim: equipo.tarjeta_sim || null,
        });
        successCount++;
      } catch (error) {
        errorCount++;
        console.error("Error creating equipo:", error);
      }
    }
    
    if (successCount > 0) {
      toast({
        title: `${successCount} equipo(s) importados`,
        description: errorCount > 0 ? `${errorCount} equipo(s) fallaron` : undefined,
      });
    }
    
    setPastedData([]);
    setShowPastePreview(false);
  };

  const renderEditableCell = (equipo: Equipo, field: keyof Equipo, displayValue: React.ReactNode) => {
    const isEditing = editingCell?.equipoId === equipo.id && editingCell?.field === field;
    
    if (isEditing) {
      if (field === "operativo") {
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={editValue === "true"}
              onCheckedChange={(checked) => setEditValue(String(checked))}
            />
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleSaveEdit(equipo)}>
              <Save className="h-3 w-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleCancelEdit}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        );
      }
      
      if (field === "sede") {
        return (
          <div className="flex items-center gap-1">
            <Select value={editValue} onValueChange={(v) => { setEditValue(v); }}>
              <SelectTrigger className="h-8 w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEDES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleSaveEdit(equipo)}>
              <Save className="h-3 w-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleCancelEdit}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        );
      }
      
      if (field === "fecha_alta" || field === "fecha_baja") {
        return (
          <div className="flex items-center gap-1">
            <Input
              type="date"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-8 w-32"
              onKeyDown={(e) => handleKeyDown(e, equipo)}
              autoFocus
            />
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleSaveEdit(equipo)}>
              <Save className="h-3 w-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleCancelEdit}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        );
      }
      
      return (
        <div className="flex items-center gap-1">
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="h-8"
            onKeyDown={(e) => handleKeyDown(e, equipo)}
            autoFocus
          />
          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleSaveEdit(equipo)}>
            <Save className="h-3 w-3" />
          </Button>
          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleCancelEdit}>
            <X className="h-3 w-3" />
          </Button>
        </div>
      );
    }
    
    return (
      <div 
        className="cursor-pointer hover:bg-muted/50 px-2 py-1 rounded -mx-2 -my-1 min-h-[28px] flex items-center"
        onClick={() => handleStartEdit(equipo, field)}
      >
        {displayValue}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Haga clic en cualquier celda para editar directamente. Puede pegar datos desde Excel (Ctrl+V).
          </p>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={() => tableRef.current?.focus()}>
                <ClipboardPaste className="h-4 w-4 mr-2" />
                Pegar desde Excel
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Copie datos desde Excel (Sede, Nombre, Marca, Modelo, Nro. Serie, F. Alta, F. Baja, Operativo, Red/Línea, SIM)</p>
            </TooltipContent>
          </Tooltip>
        </div>
        
        <div 
          ref={tableRef}
          tabIndex={0}
          onPaste={handlePaste}
          className="rounded-md border overflow-x-auto focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          {equipos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No hay equipos en este inventario. Agregue equipos o pegue datos desde Excel.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Sede</TableHead>
                  <TableHead>Marca</TableHead>
                  <TableHead>Modelo</TableHead>
                  <TableHead>Nro. Serie</TableHead>
                  <TableHead>F. Alta</TableHead>
                  <TableHead>F. Baja</TableHead>
                  <TableHead>Operativo</TableHead>
                  <TableHead>Red/Línea</TableHead>
                  <TableHead>Tarjeta SIM</TableHead>
                  <TableHead className="w-[100px]">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {equipos.map((equipo) => (
                  <TableRow key={equipo.id}>
                    <TableCell className="font-mono font-medium">{equipo.codigo}</TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "nombre", equipo.nombre)}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "sede", equipo.sede)}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "marca", equipo.marca || "-")}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "modelo", equipo.modelo || "-")}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "nro_serie", equipo.nro_serie || "-")}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(
                        equipo, 
                        "fecha_alta", 
                        equipo.fecha_alta ? format(new Date(equipo.fecha_alta), "dd/MM/yyyy") : "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(
                        equipo, 
                        "fecha_baja", 
                        equipo.fecha_baja ? format(new Date(equipo.fecha_baja), "dd/MM/yyyy") : "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(
                        equipo, 
                        "operativo", 
                        equipo.operativo ? (
                          <Check className="h-4 w-4 text-green-500" />
                        ) : (
                          <X className="h-4 w-4 text-destructive" />
                        )
                      )}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "red_linea", equipo.red_linea || "-")}
                    </TableCell>
                    <TableCell>
                      {renderEditableCell(equipo, "tarjeta_sim", equipo.tarjeta_sim || "-")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={() => onEditModal(equipo)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Editar en modal</TooltipContent>
                        </Tooltip>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteEquipoId(equipo.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Delete Equipo Confirmation */}
        <AlertDialog open={!!deleteEquipoId} onOpenChange={() => setDeleteEquipoId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar equipo?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => {
                  if (deleteEquipoId) deleteEquipo.mutate(deleteEquipoId);
                  setDeleteEquipoId(null);
                }}
                className="bg-destructive text-destructive-foreground"
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Paste Preview Dialog */}
        <AlertDialog open={showPastePreview} onOpenChange={setShowPastePreview}>
          <AlertDialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
            <AlertDialogHeader>
              <AlertDialogTitle>Vista previa de datos a importar</AlertDialogTitle>
              <AlertDialogDescription>
                Se importarán {pastedData.length} equipos. El código se generará automáticamente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="rounded-md border overflow-x-auto max-h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sede</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Marca</TableHead>
                    <TableHead>Modelo</TableHead>
                    <TableHead>Nro. Serie</TableHead>
                    <TableHead>F. Alta</TableHead>
                    <TableHead>F. Baja</TableHead>
                    <TableHead>Operativo</TableHead>
                    <TableHead>Red/Línea</TableHead>
                    <TableHead>SIM</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pastedData.map((eq, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{eq.sede}</TableCell>
                      <TableCell>{TIPOS_EQUIPO.find(t => t.value === eq.tipo)?.label || eq.tipo}</TableCell>
                      <TableCell>{eq.nombre}</TableCell>
                      <TableCell>{eq.marca || "-"}</TableCell>
                      <TableCell>{eq.modelo || "-"}</TableCell>
                      <TableCell>{eq.nro_serie || "-"}</TableCell>
                      <TableCell>{eq.fecha_alta || "-"}</TableCell>
                      <TableCell>{eq.fecha_baja || "-"}</TableCell>
                      <TableCell>{eq.operativo ? "Sí" : "No"}</TableCell>
                      <TableCell>{eq.red_linea || "-"}</TableCell>
                      <TableCell>{eq.tarjeta_sim || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setPastedData([])}>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmPaste}>
                Importar {pastedData.length} equipos
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
