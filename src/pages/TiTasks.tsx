import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, Filter, LayoutGrid, Inbox, Table, Kanban } from 'lucide-react';
import { TiTaskWithActivities, TiTaskStats } from '@/types/tiTask';
import { useTiTasks } from '@/hooks/useTiTasks';
import { CreateTiTaskModal } from '@/components/CreateTiTaskModal';
import { TiTaskCardsView } from '@/components/TiTaskCardsView';
import { TiTaskTableView } from '@/components/TiTaskTableView';
import { TiTaskInboxView } from '@/components/TiTaskInboxView';
import { TiTaskKanbanView } from '@/components/TiTaskKanbanView';
import { TiTaskManagementModal } from '@/components/titask/TiTaskManagementModal';
import { DateFilter, DateFilterType } from '@/components/DateFilter';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { PermissionProtectedRoute } from '@/components/PermissionProtectedRoute';
import { useViewSettings, ViewMode } from '@/hooks/useViewSettings';

type StatusFilter = 'all' | 'open' | 'in_progress' | 'resolved' | 'closed';

export default function TiTasks() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedTask, setSelectedTask] = useState<TiTaskWithActivities | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [dateFilter, setDateFilter] = useState<{ value: DateFilterType; range: { from: Date | undefined; to: Date | undefined } }>({
    value: 'all',
    range: { from: undefined, to: undefined }
  });

  const { tiTasks, loading, refreshTiTasks } = useTiTasks();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hasAccess } = useUserPermissions();
  const { enabledTiTaskViews, isViewEnabled, getDefaultView, loading: viewSettingsLoading } = useViewSettings();

  // Redirect if user doesn't have access
  useEffect(() => {
    if (!hasAccess('ti-tasks')) {
      navigate('/');
    }
  }, [hasAccess, navigate]);

  // Stats calculation
  const stats = useMemo((): TiTaskStats => {
    return tiTasks.reduce((acc, task) => {
      const effectiveStatus = task.conformidad_status ? 'closed' : task.status;
      acc.total++;
      switch (effectiveStatus) {
        case 'open':
          acc.open++;
          break;
        case 'in_progress':
          acc.inProgress++;
          break;
        case 'resolved':
          acc.resolved++;
          break;
        case 'closed':
          acc.closed++;
          break;
      }
      return acc;
    }, { total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0 });
  }, [tiTasks]);

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tiTasks.filter(task => {
      // Search filter
      const matchesSearch = searchTerm === '' || 
        task.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.description?.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const effectiveStatus = task.conformidad_status ? 'closed' : task.status;
      const matchesStatus = statusFilter === 'all' || effectiveStatus === statusFilter;
      
      // Date filter
      let matchesDate = true;
      if (dateFilter.range.from && dateFilter.range.to) {
        const taskDate = new Date(task.created_at);
        matchesDate = taskDate >= dateFilter.range.from && taskDate <= dateFilter.range.to;
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [tiTasks, searchTerm, statusFilter, dateFilter]);

  // Initialize view mode from settings
  useEffect(() => {
    if (!viewSettingsLoading && enabledTiTaskViews.length > 0) {
      const defaultView = getDefaultView('ti-tasks');
      if (viewMode !== defaultView && !searchParams.get('view')) {
        setViewMode(defaultView);
      }
    }
  }, [viewSettingsLoading, enabledTiTaskViews, getDefaultView]);

  // URL parameter synchronization
  useEffect(() => {
    const filter = searchParams.get('filter') as StatusFilter;
    const view = searchParams.get('view') as ViewMode;
    
    if (filter && filter !== statusFilter) {
      setStatusFilter(filter);
    }
    if (view && view !== viewMode && isViewEnabled('ti-tasks', view)) {
      setViewMode(view);
    }
  }, [searchParams, isViewEnabled]);

  const handleStatusFilterChange = (status: StatusFilter) => {
    setStatusFilter(status);
    const newParams = new URLSearchParams(searchParams);
    if (status === 'all') {
      newParams.delete('filter');
    } else {
      newParams.set('filter', status);
    }
    setSearchParams(newParams);
  };

  const handleViewModeChange = (mode: ViewMode) => {
    if (!isViewEnabled('ti-tasks', mode)) return;
    
    setViewMode(mode);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('view', mode);
    setSearchParams(newParams);
  };

  const handleTaskView = (task: TiTaskWithActivities) => {
    setSelectedTask(task);
    setShowDetailsModal(true);
  };

  const displayTasks = filteredTasks;

  const getStatusLabel = (status: StatusFilter) => {
    const labels = {
      all: 'Todas',
      open: 'Ingresadas',
      in_progress: 'En Proceso', 
      resolved: 'Resueltas',
      closed: 'Cerradas'
    };
    return labels[status];
  };

  return (
    <PermissionProtectedRoute requiredPermission="ti-tasks">
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tareas de TI</h1>
            <p className="text-muted-foreground">
              Gestiona y monitorea las tareas del equipo de tecnología
            </p>
          </div>
          
          <CreateTiTaskModal />
        </div>


        {/* Filters and Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-1">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Buscar tareas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      <Filter className="h-4 w-4" />
                      {getStatusLabel(statusFilter)}
                      {statusFilter !== 'all' && (
                        <Badge variant="secondary" className="ml-1">
                          {statusFilter === 'open' && stats.open}
                          {statusFilter === 'in_progress' && stats.inProgress}
                          {statusFilter === 'resolved' && stats.resolved}
                          {statusFilter === 'closed' && stats.closed}
                        </Badge>
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => handleStatusFilterChange('all')}>
                      Todas ({stats.total})
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleStatusFilterChange('open')}>
                      Ingresadas ({stats.open})
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleStatusFilterChange('in_progress')}>
                      En Progreso ({stats.inProgress})
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleStatusFilterChange('resolved')}>
                      Resueltas ({stats.resolved})
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleStatusFilterChange('closed')}>
                      Cerradas ({stats.closed})
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <DateFilter
                  value={dateFilter.value}
                  dateRange={dateFilter.range}
                  onValueChange={(value) => setDateFilter(prev => ({ ...prev, value }))}
                  onDateRangeChange={(range) => setDateFilter(prev => ({ ...prev, range }))}
                />
              </div>

              {/* View Mode Buttons - Only show if views are enabled */}
              {!viewSettingsLoading && enabledTiTaskViews.length > 1 && (
                <div className="flex gap-1 bg-muted p-1 rounded-lg">
                  {isViewEnabled('ti-tasks', 'cards') && (
                    <Button
                      variant={viewMode === 'cards' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => handleViewModeChange('cards')}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                  )}
                  {isViewEnabled('ti-tasks', 'table') && (
                    <Button
                      variant={viewMode === 'table' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => handleViewModeChange('table')}
                    >
                      <Table className="h-4 w-4" />
                    </Button>
                  )}
                  {isViewEnabled('ti-tasks', 'inbox') && (
                    <Button
                      variant={viewMode === 'inbox' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => handleViewModeChange('inbox')}
                    >
                      <Inbox className="h-4 w-4" />  
                    </Button>
                  )}
                  {isViewEnabled('ti-tasks', 'kanban') && (
                    <Button
                      variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => handleViewModeChange('kanban')}
                    >
                      <Kanban className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tasks Display */}
        {loading || viewSettingsLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : enabledTiTaskViews.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8 text-muted-foreground">
                <p className="mb-2">No hay vistas habilitadas para las tareas TI</p>
                <p className="text-sm">Contacta al administrador para habilitar al menos una vista</p>
              </div>
            </CardContent>
          </Card>
        ) : displayTasks.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8 text-muted-foreground">
                No se encontraron tareas que coincidan con los filtros seleccionados
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {viewMode === 'cards' && isViewEnabled('ti-tasks', 'cards') && (
              <TiTaskCardsView 
                tiTasks={displayTasks} 
                onViewTask={handleTaskView}
              />
            )}
            {viewMode === 'table' && isViewEnabled('ti-tasks', 'table') && (
              <TiTaskTableView 
                tiTasks={displayTasks} 
                onViewTask={handleTaskView}
              />
            )}
            {viewMode === 'inbox' && isViewEnabled('ti-tasks', 'inbox') && (
              <TiTaskInboxView 
                tiTasks={displayTasks} 
                onViewTask={handleTaskView}
              />
            )}
            {viewMode === 'kanban' && isViewEnabled('ti-tasks', 'kanban') && (
              <TiTaskKanbanView 
                tiTasks={displayTasks} 
                onViewTask={handleTaskView}
              />
            )}
          </>
        )}

        {/* Task Management Modal */}
        <TiTaskManagementModal
          task={selectedTask}
          isOpen={showDetailsModal}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedTask(null);
          }}
          onTaskUpdated={refreshTiTasks}
        />
      </div>
    </PermissionProtectedRoute>
  );
}