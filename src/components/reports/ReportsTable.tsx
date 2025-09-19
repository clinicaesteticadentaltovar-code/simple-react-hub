import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ArrowUpDown, Eye } from "lucide-react";
import { useState, useMemo } from "react";

interface ReportsTableData {
  id: string;
  code: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  requester: string;
  area: string;
}

interface ReportsTableProps {
  data: ReportsTableData[];
}

export function ReportsTable({ data }: ReportsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<keyof ReportsTableData>("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const filteredAndSortedData = useMemo(() => {
    let filtered = data.filter(item =>
      item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.requester.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.area.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      
      if (sortDirection === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
  }, [data, searchTerm, sortField, sortDirection]);

  const handleSort = (field: keyof ReportsTableData) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      "Abierto": "bg-primary/10 text-primary border-primary/20",
      "En Progreso": "bg-warning/10 text-warning border-warning/20",
      "Resuelto": "bg-success/10 text-success border-success/20",
      "Cerrado": "bg-muted text-muted-foreground border-muted/20"
    };
    return colors[status as keyof typeof colors] || "bg-muted text-muted-foreground";
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      "Baja": "bg-success/10 text-success border-success/20",
      "Media": "bg-warning/10 text-warning border-warning/20", 
      "Alta": "bg-destructive/10 text-destructive border-destructive/20",
      "Crítica": "bg-red-600/10 text-red-600 border-red-600/20"
    };
    return colors[priority as keyof typeof colors] || "bg-muted text-muted-foreground";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Detalle de Tickets</span>
          <Badge variant="secondary" className="ml-2">
            {filteredAndSortedData.length} de {data.length}
          </Badge>
        </CardTitle>
        <CardDescription>
          Lista detallada de todos los tickets en el período seleccionado
        </CardDescription>
        
        {/* Search */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por código, asunto, solicitante o área..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("code")}
                    className="h-auto p-0 font-semibold"
                  >
                    Código
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("subject")}
                    className="h-auto p-0 font-semibold"
                  >
                    Asunto
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("status")}
                    className="h-auto p-0 font-semibold"
                  >
                    Estado
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("priority")}
                    className="h-auto p-0 font-semibold"
                  >
                    Prioridad
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("created_at")}
                    className="h-auto p-0 font-semibold"
                  >
                    Fecha
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("requester")}
                    className="h-auto p-0 font-semibold"
                  >
                    Solicitante
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("area")}
                    className="h-auto p-0 font-semibold"
                  >
                    Área
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="w-[100px]">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    {searchTerm ? "No se encontraron tickets que coincidan con la búsqueda" : "No hay datos disponibles"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSortedData.map((ticket) => (
                  <TableRow key={ticket.id} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-sm">
                      {ticket.code}
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <div className="truncate" title={ticket.subject}>
                        {ticket.subject}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getStatusColor(ticket.status)}>
                        {ticket.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getPriorityColor(ticket.priority)}>
                        {ticket.priority}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {ticket.created_at}
                    </TableCell>
                    <TableCell>
                      <div className="truncate max-w-[150px]" title={ticket.requester}>
                        {ticket.requester}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {ticket.area}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        {filteredAndSortedData.length > 0 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-muted-foreground">
              Mostrando {filteredAndSortedData.length} de {data.length} tickets
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}