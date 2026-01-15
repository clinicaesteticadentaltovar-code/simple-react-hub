import { useState, useEffect } from "react";
import { Laptop, Plus, FileText, Pencil, Trash2, Search, Check, ChevronsUpDown, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  useEquipmentAssignments, 
  useAssignmentItems,
  useAssignedEquipment,
  ASSIGNMENT_REASONS, 
  RETURN_REASONS, 
  EQUIPMENT_CONDITIONS,
  EquipmentAssignment 
} from "@/hooks/useEquipmentAssignments";
import { useEquipos, Equipo } from "@/hooks/useInventario";
import { useUsers } from "@/hooks/useUsers";
import { EquipmentAssignmentReport } from "@/components/equipmentAssignments/EquipmentAssignmentReport";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export default function EquipmentAssignments() {
  const { assignments, isLoading, createAssignment, deleteAssignment } = useEquipmentAssignments();
  const { equipos } = useEquipos();
  const { users, fetchUsers } = useUsers();
  const { assignedItems, isEquipmentAssigned } = useAssignedEquipment();

  const [showNewModal, setShowNewModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<EquipmentAssignment | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Form states
  const [workerOpen, setWorkerOpen] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<any>(null);
  const [assignerName, setAssignerName] = useState("Ronald Meza");
  const [assignerPosition, setAssignerPosition] = useState("Responsable de TI");
  const [workerDni, setWorkerDni] = useState("");
  const [observations, setObservations] = useState("");

  // Equipment items for new assignment
  const [tempItems, setTempItems] = useState<any[]>([]);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState<Equipo | null>(null);
  const [assignmentReason, setAssignmentReason] = useState("");
  const [equipmentCondition, setEquipmentCondition] = useState("Usado");

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Load assigner info from current user
  useEffect(() => {
    const loadAssignerInfo = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, cargo')
          .eq('user_id', user.id)
          .single();
        
        if (profile) {
          // Keep default if Ronald Meza, otherwise use current user
          if (profile.full_name !== "Ronald Meza") {
            setAssignerName(profile.full_name);
            setAssignerPosition(profile.cargo || "Responsable de TI");
          }
        }
      }
    };
    loadAssignerInfo();
  }, []);

  const filteredAssignments = assignments.filter(a => 
    a.worker_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.assigner_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredEquipos = equipos.filter(e => {
    const search = equipmentSearch.toLowerCase();
    return (
      e.codigo.toLowerCase().includes(search) ||
      e.tipo.toLowerCase().includes(search) ||
      e.nombre.toLowerCase().includes(search)
    );
  });

  const handleAddEquipmentItem = () => {
    if (!selectedEquipment || !assignmentReason) return;

    const newItem = {
      equipo_id: selectedEquipment.id,
      equipo_codigo: selectedEquipment.codigo,
      equipo_nombre: selectedEquipment.nombre,
      equipo_marca: selectedEquipment.marca,
      equipo_modelo: selectedEquipment.modelo,
      equipo_serie: selectedEquipment.nro_serie,
      assignment_reason: assignmentReason,
      equipment_condition: equipmentCondition,
      delivery_date: format(new Date(), "yyyy-MM-dd"),
    };

    setTempItems([...tempItems, newItem]);
    setSelectedEquipment(null);
    setAssignmentReason("");
    setEquipmentCondition("Usado");
    setEquipmentSearch("");
  };

  const handleRemoveTempItem = (index: number) => {
    setTempItems(tempItems.filter((_, i) => i !== index));
  };

  const handleCreateAssignment = async () => {
    if (!selectedWorker || tempItems.length === 0) return;

    const assignment = await createAssignment.mutateAsync({
      worker_id: selectedWorker.user_id,
      worker_name: selectedWorker.full_name,
      worker_position: selectedWorker.cargo || null,
      worker_dni: workerDni || null,
      assigner_name: assignerName,
      assigner_position: assignerPosition,
      assignment_date: format(new Date(), "yyyy-MM-dd"),
      status: "active",
      observations: observations || null,
    });

    // Create all items
    for (const item of tempItems) {
      await supabase.from("equipment_assignment_items").insert({
        assignment_id: assignment.id,
        ...item,
      });
    }

    // Reset form
    setSelectedWorker(null);
    setWorkerDni("");
    setObservations("");
    setTempItems([]);
    setShowNewModal(false);
  };

  const handleShowReport = (assignment: EquipmentAssignment) => {
    setSelectedAssignment(assignment);
    setShowReportModal(true);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm) {
      deleteAssignment.mutate(deleteConfirm);
      setDeleteConfirm(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Laptop className="h-6 w-6" />
            Equipos Asignados
          </h1>
          <p className="text-muted-foreground mt-1">
            Gestión de asignación y devolución de equipos
          </p>
        </div>
        <Button onClick={() => setShowNewModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nueva Asignación
        </Button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por trabajador o responsable..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Assignments List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Laptop className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No hay asignaciones registradas</p>
            <Button onClick={() => setShowNewModal(true)} className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Crear primera asignación
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              onShowReport={() => handleShowReport(assignment)}
              onDelete={() => setDeleteConfirm(assignment.id)}
            />
          ))}
        </div>
      )}

      {/* New Assignment Modal */}
      <Dialog open={showNewModal} onOpenChange={setShowNewModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Nueva Asignación de Equipos</DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6 py-4">
              {/* Worker Selection */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Trabajador *</Label>
                  <Popover open={workerOpen} onOpenChange={setWorkerOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={workerOpen}
                        className="w-full justify-between"
                      >
                        {selectedWorker ? selectedWorker.full_name : "Seleccionar trabajador..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command>
                        <CommandInput placeholder="Buscar por nombre o área..." />
                        <CommandList>
                          <CommandEmpty>No se encontraron usuarios.</CommandEmpty>
                          <CommandGroup>
                            {users.map((user) => (
                              <CommandItem
                                key={user.user_id}
                                value={`${user.full_name} ${user.area}`}
                                onSelect={() => {
                                  setSelectedWorker(user);
                                  setWorkerOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedWorker?.user_id === user.user_id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span>{user.full_name}</span>
                                  <span className="text-xs text-muted-foreground">{user.area}</span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Puesto del Trabajador</Label>
                  <Input
                    value={selectedWorker?.cargo || ""}
                    disabled
                    placeholder="Se mostrará al seleccionar trabajador"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>DNI/CE N°</Label>
                  <Input
                    value={workerDni}
                    onChange={(e) => setWorkerDni(e.target.value)}
                    placeholder="Número de documento"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fecha de Asignación</Label>
                  <Input
                    value={format(new Date(), "dd/MM/yyyy")}
                    disabled
                  />
                </div>
              </div>

              {/* Assigner Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nombre del que Asigna</Label>
                  <Input
                    value={assignerName}
                    onChange={(e) => setAssignerName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Puesto de Trabajo</Label>
                  <Input
                    value={assignerPosition}
                    onChange={(e) => setAssignerPosition(e.target.value)}
                  />
                </div>
              </div>

              {/* Equipment Selection */}
              <div className="space-y-4">
                <Label className="text-base font-semibold">Agregar Equipos</Label>
                
                <div className="grid grid-cols-4 gap-4 p-4 border rounded-lg bg-muted/30">
                  <div className="space-y-2">
                    <Label>Código de Equipo *</Label>
                    <Popover open={equipmentOpen} onOpenChange={setEquipmentOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={equipmentOpen}
                          className="w-full justify-between text-left"
                        >
                          {selectedEquipment ? selectedEquipment.codigo : "Buscar equipo..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput 
                            placeholder="Buscar por código, tipo o nombre..." 
                            value={equipmentSearch}
                            onValueChange={setEquipmentSearch}
                          />
                          <CommandList>
                            <CommandEmpty>No se encontraron equipos.</CommandEmpty>
                            <CommandGroup>
                              {filteredEquipos.map((equipo) => {
                                const assignedTo = isEquipmentAssigned(equipo.id);
                                const isAlreadyInTemp = tempItems.some(t => t.equipo_id === equipo.id);
                                const isDisabled = !!assignedTo || isAlreadyInTemp;

                                return (
                                  <CommandItem
                                    key={equipo.id}
                                    value={`${equipo.codigo} ${equipo.tipo} ${equipo.nombre}`}
                                    onSelect={() => {
                                      if (!isDisabled) {
                                        setSelectedEquipment(equipo);
                                        setEquipmentOpen(false);
                                      }
                                    }}
                                    disabled={isDisabled}
                                    className={cn(isDisabled && "opacity-50")}
                                  >
                                    <div className="flex flex-col flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono font-medium">{equipo.codigo}</span>
                                        {!isDisabled && (
                                          <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                                            Disponible
                                          </Badge>
                                        )}
                                        {assignedTo && (
                                          <Badge variant="secondary" className="text-xs">
                                            Asignado a: {(assignedTo as any).equipment_assignments?.worker_name}
                                          </Badge>
                                        )}
                                        {isAlreadyInTemp && (
                                          <Badge variant="secondary" className="text-xs">
                                            Ya agregado
                                          </Badge>
                                        )}
                                      </div>
                                      <span className="text-sm">{equipo.nombre}</span>
                                      <span className="text-xs text-muted-foreground">{equipo.tipo}</span>
                                    </div>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label>Motivo de Asignación *</Label>
                    <Select value={assignmentReason} onValueChange={setAssignmentReason}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar motivo" />
                      </SelectTrigger>
                      <SelectContent>
                        {ASSIGNMENT_REASONS.map((reason) => (
                          <SelectItem key={reason} value={reason}>{reason}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Estado</Label>
                    <Select value={equipmentCondition} onValueChange={setEquipmentCondition}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EQUIPMENT_CONDITIONS.map((cond) => (
                          <SelectItem key={cond} value={cond}>{cond}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-end">
                    <Button 
                      onClick={handleAddEquipmentItem}
                      disabled={!selectedEquipment || !assignmentReason}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Agregar
                    </Button>
                  </div>
                </div>

                {/* Selected Equipment Preview */}
                {selectedEquipment && (
                  <div className="p-3 border rounded-lg bg-blue-50 dark:bg-blue-950/20">
                    <p className="font-medium">{selectedEquipment.nombre}</p>
                    <p className="text-sm text-muted-foreground">
                      {[selectedEquipment.marca, selectedEquipment.modelo, selectedEquipment.nro_serie].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                )}

                {/* Items Table */}
                {tempItems.length > 0 && (
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Código</TableHead>
                          <TableHead>Nombre del Equipo</TableHead>
                          <TableHead>Motivo</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead className="w-[80px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tempItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-mono">{item.equipo_codigo}</TableCell>
                            <TableCell>
                              <div>
                                <p>{item.equipo_nombre}</p>
                                <p className="text-xs text-muted-foreground">
                                  {[item.equipo_marca, item.equipo_modelo, item.equipo_serie].filter(Boolean).join(" • ")}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>{item.assignment_reason}</TableCell>
                            <TableCell>
                              <Badge variant={item.equipment_condition === "Nuevo" ? "default" : "secondary"}>
                                {item.equipment_condition}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveTempItem(index)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {/* Observations */}
              <div className="space-y-2">
                <Label>Observaciones</Label>
                <Textarea
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Observaciones adicionales..."
                  rows={3}
                />
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setShowNewModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleCreateAssignment}
              disabled={!selectedWorker || tempItems.length === 0 || createAssignment.isPending}
            >
              {createAssignment.isPending ? "Guardando..." : "Crear Asignación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Modal */}
      {selectedAssignment && (
        <EquipmentAssignmentReport
          open={showReportModal}
          onOpenChange={setShowReportModal}
          assignment={selectedAssignment}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la asignación y todos los equipos asociados. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Assignment Card Component
function AssignmentCard({
  assignment,
  onShowReport,
  onDelete,
}: {
  assignment: EquipmentAssignment;
  onShowReport: () => void;
  onDelete: () => void;
}) {
  const { items } = useAssignmentItems(assignment.id);

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">{assignment.worker_name}</CardTitle>
              <p className="text-sm text-muted-foreground">{assignment.worker_position || "Sin puesto"}</p>
            </div>
          </div>
          <Badge variant={assignment.status === "active" ? "default" : "secondary"}>
            {assignment.status === "active" ? "Activo" : "Cerrado"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm space-y-1">
          <p><span className="text-muted-foreground">Asignado por:</span> {assignment.assigner_name}</p>
          <p><span className="text-muted-foreground">Fecha:</span> {format(new Date(assignment.assignment_date), "dd/MM/yyyy")}</p>
          <p><span className="text-muted-foreground">Equipos:</span> {items.length}</p>
        </div>

        {items.length > 0 && (
          <div className="space-y-1">
            {items.slice(0, 3).map((item) => (
              <div key={item.id} className="text-xs bg-muted/50 px-2 py-1 rounded">
                <span className="font-mono">{item.equipo_codigo}</span> - {item.equipo_nombre}
              </div>
            ))}
            {items.length > 3 && (
              <p className="text-xs text-muted-foreground">+{items.length - 3} más...</p>
            )}
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={onShowReport}>
            <FileText className="h-4 w-4 mr-1" />
            Ver Formato
          </Button>
          <Button variant="ghost" size="icon" onClick={onDelete}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
