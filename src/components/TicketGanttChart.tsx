import { useMemo } from "react";
import { format, differenceInDays, min, max } from "date-fns";
import { TicketActivity } from "@/hooks/useTicketActivities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart } from "lucide-react";

interface TicketGanttChartProps {
  activities: TicketActivity[];
}

export const TicketGanttChart = ({ activities }: TicketGanttChartProps) => {
  const chartData = useMemo(() => {
    if (activities.length === 0) return null;

    const dates = activities.map(activity => new Date(activity.due_date));
    const startDate = min(dates.map(date => new Date(date.getTime() - 7 * 24 * 60 * 60 * 1000))); // 1 week before earliest
    const endDate = max(dates.map(date => new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000))); // 1 week after latest
    const totalDays = differenceInDays(endDate, startDate);

    return {
      startDate,
      endDate,
      totalDays,
      activities: activities.map(activity => {
        const activityDate = new Date(activity.due_date);
        const daysFromStart = differenceInDays(activityDate, startDate);
        const position = (daysFromStart / totalDays) * 100;
        
        return {
          ...activity,
          position,
          activityDate
        };
      })
    };
  }, [activities]);

  if (!chartData || activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart className="w-5 h-5" />
            Cronograma de Actividades
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            No hay actividades para mostrar
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart className="w-5 h-5" />
          Cronograma de Actividades
        </CardTitle>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{format(chartData.startDate, "dd/MM/yyyy")}</span>
          <span>{format(chartData.endDate, "dd/MM/yyyy")}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {chartData.activities.map((activity) => (
            <div key={activity.id} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm min-w-[3rem]">
                  {activity.activity_number.toString().padStart(3, '0')}
                </span>
                <span className="flex-1 text-sm truncate">{activity.description}</span>
                <Badge variant={activity.completed ? "default" : "secondary"}>
                  {activity.progress}%
                </Badge>
              </div>
              
              <div className="relative h-6 bg-muted rounded-md overflow-hidden">
                {/* Timeline bar */}
                <div 
                  className="absolute top-0 h-full bg-primary/20 rounded-md"
                  style={{ 
                    left: '0%', 
                    width: '100%' 
                  }}
                />
                
                {/* Activity marker */}
                <div 
                  className="absolute top-1 h-4 w-1 bg-primary rounded-sm"
                  style={{ left: `${activity.position}%` }}
                />
                
                {/* Progress bar */}
                <div 
                  className="absolute top-0 h-full bg-primary/60 rounded-md transition-all duration-300"
                  style={{ 
                    left: '0%', 
                    width: `${Math.min(activity.progress, 100)}%` 
                  }}
                />
                
                {/* Due date label */}
                <div 
                  className="absolute -bottom-5 text-xs text-muted-foreground transform -translate-x-1/2"
                  style={{ left: `${activity.position}%` }}
                >
                  {format(activity.activityDate, "dd/MM")}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Total de actividades: {activities.length}</span>
            <span>
              Completadas: {activities.filter(a => a.completed).length} 
              ({Math.round((activities.filter(a => a.completed).length / activities.length) * 100)}%)
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};