import React, { useState, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { Bar, Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { DatePickerWithRange } from "@/components/DatePickerWithRange";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileBarChart, Wrench, Ticket } from "lucide-react";
import { useTickets } from "@/hooks/useTickets";
import { useTiTasks } from "@/hooks/useTiTasks";
import { Badge } from "@/components/ui/badge";
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, isWithinInterval } from "date-fns";
import { es } from "date-fns/locale";
import { ColDef } from "ag-grid-community";
import { DateRange } from "react-day-picker";

import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function DataReports() {
  const { tickets } = useTickets();
  const { tiTasks } = useTiTasks();
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  // Function to get date range based on selected period
  const getDateRangeFromPeriod = (period: string) => {
    const now = new Date();
    switch (period) {
      case 'today':
        return { from: startOfDay(now), to: endOfDay(now) };
      case 'week':
        return { from: startOfWeek(now), to: endOfWeek(now) };
      case 'month':
        return { from: startOfMonth(now), to: endOfMonth(now) };
      case 'quarter':
        return { from: startOfQuarter(now), to: endOfQuarter(now) };
      case 'year':
        return { from: startOfYear(now), to: endOfYear(now) };
      default:
        return null;
    }
  };

  // Function to filter data by date
  const filterByDate = (items: any[], dateField: string) => {
    if (!items) return [];
    
    let effectiveDateRange = dateRange;
    
    // If no custom date range is selected, use period-based range
    if (!effectiveDateRange && selectedPeriod !== 'all') {
      effectiveDateRange = getDateRangeFromPeriod(selectedPeriod);
    }
    
    if (!effectiveDateRange || !effectiveDateRange.from) {
      return items;
    }
    
    return items.filter(item => {
      const itemDate = new Date(item[dateField]);
      const from = effectiveDateRange!.from!;
      const to = effectiveDateRange!.to || effectiveDateRange!.from!;
      
      return isWithinInterval(itemDate, { start: from, end: to });
    });
  };

  // Apply filters to tickets and tiTasks
  const filteredTickets = filterByDate(tickets || [], 'createdAt');
  const filteredTiTasks = filterByDate(tiTasks || [], 'created_at');

  // Procesar datos de tickets filtrados
  const ticketRowData = filteredTickets?.map(ticket => ({
    codigo: ticket.code,
    titulo: ticket.subject,
    estado: ticket.status,
    prioridad: ticket.priority,
    categoria: ticket.category,
    solicitante: ticket.requester,
    area: ticket.requesterArea,
    sede: ticket.requesterSede,
    fechaCreacion: format(new Date(ticket.createdAt), 'dd/MM/yyyy', { locale: es }),
    progreso: ticket.activitiesProgressAvg || 0
  })) || [];

  const ticketColumns: ColDef[] = [
    { 
      field: 'codigo', 
      headerName: 'Código', 
      width: 120,
      filter: 'agTextColumnFilter',
      pinned: 'left'
    },
    { 
      field: 'titulo', 
      headerName: 'Título', 
      width: 250,
      filter: 'agTextColumnFilter'
    },
    { 
      field: 'estado', 
      headerName: 'Estado', 
      width: 120,
      filter: 'agSetColumnFilter',
      cellRenderer: (params: any) => {
        const statusColors = {
          'open': 'bg-blue-100 text-blue-800',
          'in_progress': 'bg-yellow-100 text-yellow-800',
          'resolved': 'bg-green-100 text-green-800',
          'closed': 'bg-gray-100 text-gray-800'
        };
        const statusLabels = {
          'open': 'Abierto',
          'in_progress': 'En Progreso',
          'resolved': 'Resuelto',
          'closed': 'Cerrado'
        };
        return `<span class="px-2 py-1 rounded-full text-xs ${statusColors[params.value as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}">${statusLabels[params.value as keyof typeof statusLabels] || params.value}</span>`;
      }
    },
    { 
      field: 'prioridad', 
      headerName: 'Prioridad', 
      width: 120,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'categoria', 
      headerName: 'Categoría', 
      width: 150,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'solicitante', 
      headerName: 'Solicitante', 
      width: 180,
      filter: 'agTextColumnFilter'
    },
    { 
      field: 'area', 
      headerName: 'Área', 
      width: 120,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'sede', 
      headerName: 'Sede', 
      width: 120,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'fechaCreacion', 
      headerName: 'Fecha Creación', 
      width: 140,
      filter: 'agDateColumnFilter',
      filterParams: {
        comparator: (filterDate: Date, cellValue: string) => {
          const cellDate = new Date(cellValue.split('/').reverse().join('-'));
          if (cellDate < filterDate) return -1;
          if (cellDate > filterDate) return 1;
          return 0;
        },
      }
    },
    { 
      field: 'progreso', 
      headerName: 'Progreso %', 
      width: 120,
      filter: 'agNumberColumnFilter',
      cellRenderer: (params: any) => {
        return `<div class="flex items-center">
          <div class="w-full bg-gray-200 rounded-full h-2 mr-2">
            <div class="bg-blue-600 h-2 rounded-full" style="width: ${params.value}%"></div>
          </div>
          <span class="text-xs">${params.value}%</span>
        </div>`;
      }
    }
  ];

  // Procesar datos de TI Tasks filtrados
  const tiTaskRowData = filteredTiTasks?.map(task => ({
    codigo: task.code,
    titulo: task.subject,
    estado: task.status,
    prioridad: task.priority,
    categoria: task.category,
    asignado: task.assignee,
    area: task.area,
    sede: task.sede,
    fechaCreacion: format(new Date(task.created_at), 'dd/MM/yyyy', { locale: es }),
    progreso: task.activities_progress_avg || 0
  })) || [];

  const tiTaskColumns: ColDef[] = [
    { 
      field: 'codigo', 
      headerName: 'Código', 
      width: 120,
      filter: 'agTextColumnFilter',
      pinned: 'left'
    },
    { 
      field: 'titulo', 
      headerName: 'Título', 
      width: 250,
      filter: 'agTextColumnFilter'
    },
    { 
      field: 'estado', 
      headerName: 'Estado', 
      width: 120,
      filter: 'agSetColumnFilter',
      cellRenderer: (params: any) => {
        const statusColors = {
          'open': 'bg-blue-100 text-blue-800',
          'in_progress': 'bg-yellow-100 text-yellow-800',
          'resolved': 'bg-green-100 text-green-800',
          'closed': 'bg-gray-100 text-gray-800'
        };
        const statusLabels = {
          'open': 'Abierto',
          'in_progress': 'En Progreso',
          'resolved': 'Resuelto',
          'closed': 'Cerrado'
        };
        return `<span class="px-2 py-1 rounded-full text-xs ${statusColors[params.value as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}">${statusLabels[params.value as keyof typeof statusLabels] || params.value}</span>`;
      }
    },
    { 
      field: 'prioridad', 
      headerName: 'Prioridad', 
      width: 120,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'categoria', 
      headerName: 'Categoría', 
      width: 150,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'asignado', 
      headerName: 'Asignado', 
      width: 200,
      filter: 'agTextColumnFilter'
    },
    { 
      field: 'area', 
      headerName: 'Área', 
      width: 120,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'sede', 
      headerName: 'Sede', 
      width: 120,
      filter: 'agSetColumnFilter'
    },
    { 
      field: 'fechaCreacion', 
      headerName: 'Fecha Creación', 
      width: 140,
      filter: 'agDateColumnFilter',
      filterParams: {
        comparator: (filterDate: Date, cellValue: string) => {
          const cellDate = new Date(cellValue.split('/').reverse().join('-'));
          if (cellDate < filterDate) return -1;
          if (cellDate > filterDate) return 1;
          return 0;
        },
      }
    },
    { 
      field: 'progreso', 
      headerName: 'Progreso %', 
      width: 120,
      filter: 'agNumberColumnFilter',
      cellRenderer: (params: any) => {
        return `<div class="flex items-center">
          <div class="w-full bg-gray-200 rounded-full h-2 mr-2">
            <div class="bg-green-600 h-2 rounded-full" style="width: ${params.value}%"></div>
          </div>
          <span class="text-xs">${params.value}%</span>
        </div>`;
      }
    }
  ];

  // Datos para gráficos de tickets filtrados
  const ticketStatusData = {
    labels: ['Abierto', 'En Progreso', 'Resuelto', 'Cerrado'],
    datasets: [
      {
        label: 'Tickets por Estado',
        data: [
          filteredTickets?.filter(t => t.status === 'open').length || 0,
          filteredTickets?.filter(t => t.status === 'in_progress').length || 0,
          filteredTickets?.filter(t => t.status === 'resolved').length || 0,
          filteredTickets?.filter(t => t.status === 'closed').length || 0
        ],
        backgroundColor: [
          'rgba(59, 130, 246, 0.6)',
          'rgba(245, 158, 11, 0.6)',
          'rgba(16, 185, 129, 0.6)',
          'rgba(107, 114, 128, 0.6)'
        ]
      }
    ]
  };

  const ticketPriorityData = {
    labels: ['Baja', 'Media', 'Alta', 'Crítica'],
    datasets: [
      {
        label: 'Tickets por Prioridad',
        data: [
          filteredTickets?.filter(t => t.priority === 'low').length || 0,
          filteredTickets?.filter(t => t.priority === 'medium').length || 0,
          filteredTickets?.filter(t => t.priority === 'high').length || 0,
          filteredTickets?.filter(t => t.priority === 'critical').length || 0
        ],
        backgroundColor: [
          'rgba(34, 197, 94, 0.6)',
          'rgba(251, 191, 36, 0.6)',
          'rgba(249, 115, 22, 0.6)',
          'rgba(239, 68, 68, 0.6)'
        ]
      }
    ]
  };

  // Datos para gráficos de TI Tasks
  const tiTaskStatusData = {
    labels: ['Abierto', 'En Progreso', 'Resuelto', 'Cerrado'],
    datasets: [
      {
        label: 'Tareas TI por Estado',
        data: [
          filteredTiTasks?.filter(t => t.status === 'open').length || 0,
          filteredTiTasks?.filter(t => t.status === 'in_progress').length || 0,
          filteredTiTasks?.filter(t => t.status === 'resolved').length || 0,
          filteredTiTasks?.filter(t => t.status === 'closed').length || 0
        ],
        backgroundColor: [
          'rgba(59, 130, 246, 0.6)',
          'rgba(245, 158, 11, 0.6)',
          'rgba(16, 185, 129, 0.6)',
          'rgba(107, 114, 128, 0.6)'
        ]
      }
    ]
  };

  const exportToCSV = (data: any[], filename: string) => {
    const headers = Object.keys(data[0] || {});
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1
        }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'right' as const,
      },
    },
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <FileBarChart className="h-8 w-8 text-primary" />
            Reportes de Datos
          </h1>
          <p className="text-muted-foreground mt-1">
            Análisis detallado de tickets y tareas de TI
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros de Reporte</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Seleccionar período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo el tiempo</SelectItem>
              <SelectItem value="today">Hoy</SelectItem>
              <SelectItem value="week">Esta semana</SelectItem>
              <SelectItem value="month">Este mes</SelectItem>
              <SelectItem value="quarter">Este trimestre</SelectItem>
              <SelectItem value="year">Este año</SelectItem>
            </SelectContent>
          </Select>

          <DatePickerWithRange
            date={dateRange}
            setDate={setDateRange}
          />

          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar Todo
          </Button>
        </CardContent>
      </Card>

      <Tabs defaultValue="tickets" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="tickets" className="flex items-center gap-2">
            <Ticket className="h-4 w-4" />
            Reportes de Tickets
          </TabsTrigger>
          <TabsTrigger value="titasks" className="flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            Reportes de TI Tasks
          </TabsTrigger>
        </TabsList>

        {/* Tickets Tab */}
        <TabsContent value="tickets" className="space-y-6">
          {/* Estadísticas de Tickets */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">
                    {filteredTickets?.length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Total Tickets</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {filteredTickets?.filter(t => t.status === 'open').length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Abiertos</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {filteredTickets?.filter(t => t.status === 'in_progress').length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">En Progreso</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {filteredTickets?.filter(t => t.status === 'resolved').length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Resueltos</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Gráficos de Tickets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Tickets por Estado</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ height: '300px' }}>
                  <Bar data={ticketStatusData} options={chartOptions} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tickets por Prioridad</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ height: '300px' }}>
                  <Pie data={ticketPriorityData} options={pieOptions} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabla de Tickets */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Detalle de Tickets</CardTitle>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => exportToCSV(ticketRowData, 'tickets-report')}
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="ag-theme-alpine" style={{ height: 500, width: '100%' }}>
                <AgGridReact
                  rowData={ticketRowData}
                  columnDefs={ticketColumns}
                  pagination={true}
                  paginationPageSize={20}
                  defaultColDef={{
                    sortable: true,
                    filter: true,
                    resizable: true,
                    floatingFilter: true,
                  }}
                  enableRangeSelection={true}
                  rowSelection="multiple"
                  suppressMovableColumns={false}
                  animateRows={true}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TI Tasks Tab */}
        <TabsContent value="titasks" className="space-y-6">
          {/* Estadísticas de TI Tasks */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">
                    {filteredTiTasks?.length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Total Tareas TI</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {filteredTiTasks?.filter(t => t.status === 'open').length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Abiertas</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {filteredTiTasks?.filter(t => t.status === 'in_progress').length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">En Progreso</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {filteredTiTasks?.filter(t => t.status === 'resolved').length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Resueltas</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Gráfico de TI Tasks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Tareas TI por Estado</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ height: '300px' }}>
                  <Bar data={tiTaskStatusData} options={chartOptions} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Progreso de Tareas TI</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground">
                    Promedio de progreso por tarea
                  </div>
                  <div className="space-y-2">
                    {filteredTiTasks?.slice(0, 5).map((task, index) => (
                      <div key={task.id} className="flex items-center justify-between">
                        <span className="text-sm truncate max-w-[200px]">{task.subject}</span>
                        <Badge variant="outline">{task.activities_progress_avg || 0}%</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabla de TI Tasks */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Detalle de Tareas TI</CardTitle>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => exportToCSV(tiTaskRowData, 'titasks-report')}
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="ag-theme-alpine" style={{ height: 500, width: '100%' }}>
                <AgGridReact
                  rowData={tiTaskRowData}
                  columnDefs={tiTaskColumns}
                  pagination={true}
                  paginationPageSize={20}
                  defaultColDef={{
                    sortable: true,
                    filter: true,
                    resizable: true,
                    floatingFilter: true,
                  }}
                  enableRangeSelection={true}
                  rowSelection="multiple"
                  suppressMovableColumns={false}
                  animateRows={true}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}