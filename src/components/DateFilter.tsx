import { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Calendar as CalendarLucide } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

export type DateFilterType = 'all' | 'custom' | 'three_months' | 'last_month' | 'current_month';

interface DateFilterProps {
  value: DateFilterType;
  dateRange: DateRange;
  onValueChange: (value: DateFilterType) => void;
  onDateRangeChange: (range: DateRange) => void;
}

export const DateFilter = ({ value, dateRange, onValueChange, onDateRangeChange }: DateFilterProps) => {
  const [isCustomOpen, setIsCustomOpen] = useState(false);

  const getThreeMonthsAgo = () => {
    const date = new Date();
    date.setMonth(date.getMonth() - 3);
    return date;
  };

  const getLastMonth = () => {
    const start = new Date();
    start.setMonth(start.getMonth() - 1);
    start.setDate(1);
    
    const end = new Date();
    end.setDate(0);
    
    return { from: start, to: end };
  };

  const getCurrentMonth = () => {
    const start = new Date();
    start.setDate(1);
    
    const end = new Date();
    end.setMonth(end.getMonth() + 1);
    end.setDate(0);
    
    return { from: start, to: end };
  };

  const handleFilterSelect = (filterType: DateFilterType) => {
    onValueChange(filterType);
    
    switch (filterType) {
      case 'all':
        onDateRangeChange({ from: undefined, to: undefined });
        break;
      case 'three_months':
        onDateRangeChange({ from: getThreeMonthsAgo(), to: new Date() });
        break;
      case 'last_month':
        onDateRangeChange(getLastMonth());
        break;
      case 'current_month':
        onDateRangeChange(getCurrentMonth());
        break;
      case 'custom':
        setIsCustomOpen(true);
        break;
    }
  };

  const getFilterLabel = () => {
    switch (value) {
      case 'all':
        return 'Todas las fechas';
      case 'three_months':
        return 'Hace tres meses';
      case 'last_month':
        return 'Mes anterior';
      case 'current_month':
        return 'Mes actual';
      case 'custom':
        if (dateRange.from && dateRange.to) {
          return `${format(dateRange.from, 'dd/MM/yyyy', { locale: es })} - ${format(dateRange.to, 'dd/MM/yyyy', { locale: es })}`;
        } else if (dateRange.from) {
          return `Desde ${format(dateRange.from, 'dd/MM/yyyy', { locale: es })}`;
        } else if (dateRange.to) {
          return `Hasta ${format(dateRange.to, 'dd/MM/yyyy', { locale: es })}`;
        }
        return 'Especifique fechas';
      default:
        return 'Filtrar por fecha';
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2">
            <CalendarLucide className="h-4 w-4" />
            {getFilterLabel()}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="bg-background border border-border shadow-lg z-50">
          <DropdownMenuItem onClick={() => handleFilterSelect('all')}>
            Todas las fechas
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleFilterSelect('custom')}>
            Especifique fechas
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleFilterSelect('three_months')}>
            Hace tres meses
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleFilterSelect('last_month')}>
            Mes anterior
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleFilterSelect('current_month')}>
            Mes actual
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Custom Date Range Popover */}
      <Popover open={isCustomOpen} onOpenChange={setIsCustomOpen}>
        <PopoverTrigger asChild>
          <div />
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 bg-background border border-border shadow-lg z-50 pointer-events-auto" align="start">
          <div className="p-4">
            <h4 className="font-medium mb-4">Seleccionar rango de fechas</h4>
            <div className="space-y-4">
              {/* From Date */}
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-2">
                  Fecha de inicio
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-[200px] justify-start text-left font-normal",
                        !dateRange.from && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange.from ? (
                        format(dateRange.from, "dd/MM/yyyy", { locale: es })
                      ) : (
                        <span>Seleccionar fecha</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-background z-50 pointer-events-auto" align="start">
                    <Calendar
                      mode="single"
                      selected={dateRange.from}
                      onSelect={(date) =>
                        onDateRangeChange({ ...dateRange, from: date })
                      }
                      initialFocus
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* To Date */}
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-2">
                  Fecha de fin
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-[200px] justify-start text-left font-normal",
                        !dateRange.to && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange.to ? (
                        format(dateRange.to, "dd/MM/yyyy", { locale: es })
                      ) : (
                        <span>Seleccionar fecha</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-background z-50 pointer-events-auto" align="start">
                    <Calendar
                      mode="single"
                      selected={dateRange.to}
                      onSelect={(date) =>
                        onDateRangeChange({ ...dateRange, to: date })
                      }
                      initialFocus
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  onClick={() => {
                    onValueChange('custom');
                    setIsCustomOpen(false);
                  }}
                >
                  Aplicar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onDateRangeChange({ from: undefined, to: undefined });
                    setIsCustomOpen(false);
                  }}
                >
                  Limpiar
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
};