import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { TiTaskActivity } from '@/types/tiTask';
import { format, parseISO, differenceInDays, startOfDay, addDays, min, max } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Clock, CheckCircle, Circle, AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';

interface TiTaskGanttChartProps {
  activities: TiTaskActivity[];
  taskTitle?: string;
  onActivityUpdate?: (activityId: string, updates: Partial<TiTaskActivity>) => void;
}

export function TiTaskGanttChart({ 
  activities = [], 
  taskTitle,
  onActivityUpdate 
}: TiTaskGanttChartProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [hoveredActivity, setHoveredActivity] = useState<string | null>(null);

  const chartData = useMemo(() => {
    if (!activities.length) return null;

    // Parse dates and calculate timeline
    const activitiesWithDates = activities.map(activity => ({
      ...activity,
      dueDate: parseISO(activity.due_date),
      completedDate: activity.completed_at ? parseISO(activity.completed_at) : null
    }));

    // Find timeline bounds with 1-week buffer
    const dueDates = activitiesWithDates.map(a => a.dueDate);
    const minDate = startOfDay(min(dueDates));
    const maxDate = startOfDay(max(dueDates));
    
    // Add buffers
    const startDate = addDays(minDate, -7);
    const endDate = addDays(maxDate, 7);
    const totalDays = differenceInDays(endDate, startDate);

    // Calculate positions for each activity
    const activitiesWithPositions = activitiesWithDates.map(activity => {
      const dayFromStart = differenceInDays(activity.dueDate, startDate);
      const position = (dayFromStart / totalDays) * 100;
      
      return {
        ...activity,
        position: Math.max(0, Math.min(100, position)),
        dayFromStart,
        isOverdue: !activity.completed && activity.dueDate < new Date(),
        daysUntilDue: differenceInDays(activity.dueDate, new Date())
      };
    });

    return {
      startDate,
      endDate,
      totalDays,
      activities: activitiesWithPositions
    };
  }, [activities]);

  const overallProgress = useMemo(() => {
    if (!activities.length) return 0;
    const totalProgress = activities.reduce((sum, activity) => sum + activity.progress, 0);
    return Math.round(totalProgress / activities.length);
  }, [activities]);

  const getActivityStatusConfig = (activity: any) => {
    if (activity.completed) {
      return {
        icon: CheckCircle,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        borderColor: 'border-green-300',
        status: 'Completada'
      };
    }
    if (activity.isOverdue) {
      return {
        icon: AlertTriangle,
        color: 'text-red-600',
        bgColor: 'bg-red-100',
        borderColor: 'border-red-300',
        status: 'Vencida'
      };
    }
    if (activity.progress > 0) {
      return {
        icon: Clock,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100',
        borderColor: 'border-yellow-300',
        status: 'En progreso'
      };
    }
    return {
      icon: Circle,
      color: 'text-gray-600',
      bgColor: 'bg-gray-100',
      borderColor: 'border-gray-300',
      status: 'Pendiente'
    };
  };

  const getTimelineMarkers = () => {
    if (!chartData) return [];
    
    const markers = [];
    const { startDate, totalDays } = chartData;
    
    // Add weekly markers
    for (let i = 0; i <= totalDays; i += 7) {
      const date = addDays(startDate, i);
      const position = (i / totalDays) * 100;
      markers.push({
        date,
        position,
        label: format(date, 'dd MMM', { locale: es })
      });
    }
    
    return markers;
  };

  if (!activities.length) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-2">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground">No hay actividades para mostrar en el diagrama</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const completedActivities = activities.filter(a => a.completed).length;
  const totalActivities = activities.length;
  const overdueActivities = chartData?.activities.filter(a => a.isOverdue).length || 0;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
            <CardTitle className="text-lg">
              {taskTitle ? `Cronograma - ${taskTitle}` : 'Cronograma de Actividades'}
            </CardTitle>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="text-xs">
                {completedActivities}/{totalActivities} completadas
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {overallProgress}% progreso
              </Badge>
              {overdueActivities > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {overdueActivities} vencidas
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        {/* Overall Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progreso general</span>
            <span className="font-medium">{overallProgress}%</span>
          </div>
          <Progress value={overallProgress} className="h-2" />
        </div>
      </CardHeader>

      {isExpanded && chartData && (
        <CardContent className="space-y-4">
          {/* Timeline Header */}
          <div className="relative bg-muted/30 rounded-lg p-4">
            <div className="flex justify-between text-xs font-medium text-muted-foreground mb-2">
              <span>{format(chartData.startDate, 'dd MMM yyyy', { locale: es })}</span>
              <span>{format(chartData.endDate, 'dd MMM yyyy', { locale: es })}</span>
            </div>
            
            {/* Timeline markers */}
            <div className="relative h-4 bg-muted rounded">
              {getTimelineMarkers().map((marker, index) => (
                <div
                  key={index}
                  className="absolute top-0 bottom-0 border-l border-muted-foreground/30"
                  style={{ left: `${marker.position}%` }}
                >
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-muted-foreground whitespace-nowrap">
                    {marker.label}
                  </div>
                </div>
              ))}
              
              {/* Today marker */}
              {(() => {
                const todayPosition = (differenceInDays(new Date(), chartData.startDate) / chartData.totalDays) * 100;
                if (todayPosition >= 0 && todayPosition <= 100) {
                  return (
                    <div
                      className="absolute top-0 bottom-0 border-l-2 border-primary z-20"
                      style={{ left: `${todayPosition}%` }}
                    >
                      <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-medium text-primary whitespace-nowrap">
                        Hoy
                      </div>
                    </div>
                  );
                }
                return null;
              })()}
            </div>
          </div>

          {/* Activities List with Gantt Bars */}
          <ScrollArea className="h-96">
            <div className="space-y-3">
              {chartData.activities
                .sort((a, b) => a.activity_number - b.activity_number)
                .map((activity) => {
                  const statusConfig = getActivityStatusConfig(activity);
                  const StatusIcon = statusConfig.icon;
                  
                  return (
                    <div
                      key={activity.id}
                      className={`group relative border rounded-lg p-4 transition-all duration-200 hover:shadow-md ${
                        hoveredActivity === activity.id ? 'ring-2 ring-primary/20' : ''
                      }`}
                      onMouseEnter={() => setHoveredActivity(activity.id)}
                      onMouseLeave={() => setHoveredActivity(null)}
                    >
                      <div className="flex items-start space-x-4">
                        {/* Activity Info */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <Badge variant="outline" className="text-xs">
                                #{activity.activity_number}
                              </Badge>
                              <StatusIcon className={`h-4 w-4 ${statusConfig.color}`} />
                              <h4 className="font-medium text-sm line-clamp-2">
                                {activity.description}
                              </h4>
                            </div>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${statusConfig.bgColor} ${statusConfig.borderColor} ${statusConfig.color}`}
                            >
                              {statusConfig.status}
                            </Badge>
                          </div>

                          <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3" />
                              <span>
                                Vence: {format(activity.dueDate, 'dd MMM yyyy', { locale: es })}
                              </span>
                            </div>
                            
                            {activity.daysUntilDue >= 0 ? (
                              <span className="text-green-600">
                                {activity.daysUntilDue === 0 ? 'Vence hoy' : `${activity.daysUntilDue} días restantes`}
                              </span>
                            ) : (
                              <span className="text-red-600">
                                Vencida hace {Math.abs(activity.daysUntilDue)} días
                              </span>
                            )}
                            
                            {activity.end_time && (
                              <div className="flex items-center space-x-1">
                                <Clock className="h-3 w-3" />
                                <span>Hasta: {activity.end_time}</span>
                              </div>
                            )}
                          </div>

                          {/* Progress Bar */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span>Progreso</span>
                              <span className="font-medium">{activity.progress}%</span>
                            </div>
                            <Progress value={activity.progress} className="h-1.5" />
                          </div>

                          {/* Gantt Timeline Bar */}
                          <div className="relative bg-muted/50 rounded h-6 mt-3">
                            {/* Activity bar */}
                            <div
                              className={`absolute top-1 bottom-1 rounded transition-all duration-200 ${
                                activity.completed 
                                  ? 'bg-green-500' 
                                  : activity.isOverdue 
                                    ? 'bg-red-500' 
                                    : activity.progress > 0 
                                      ? 'bg-yellow-500' 
                                      : 'bg-gray-400'
                              }`}
                              style={{
                                left: `${Math.max(0, activity.position - 1)}%`,
                                width: '8px'
                              }}
                            >
                              {/* Progress indicator within the bar */}
                              {activity.progress > 0 && !activity.completed && (
                                <div
                                  className="absolute top-0 bottom-0 bg-white/30 rounded-r"
                                  style={{ width: `${100 - activity.progress}%`, right: 0 }}
                                />
                              )}
                            </div>
                            
                            {/* Activity label on hover */}
                            {hoveredActivity === activity.id && (
                              <div
                                className="absolute -top-8 bg-popover border rounded px-2 py-1 text-xs shadow-md z-30 whitespace-nowrap"
                                style={{ left: `${activity.position}%`, transform: 'translateX(-50%)' }}
                              >
                                {format(activity.dueDate, 'dd MMM', { locale: es })} - {activity.progress}%
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </ScrollArea>

          <Separator />
          
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="space-y-1">
              <div className="text-2xl font-bold text-primary">{totalActivities}</div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-green-600">{completedActivities}</div>
              <div className="text-xs text-muted-foreground">Completadas</div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-yellow-600">{totalActivities - completedActivities - overdueActivities}</div>
              <div className="text-xs text-muted-foreground">En progreso</div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-red-600">{overdueActivities}</div>
              <div className="text-xs text-muted-foreground">Vencidas</div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}