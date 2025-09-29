import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface GeneralReportConfig {
  filters: {
    dates: boolean;
    areas: boolean;
    categories: boolean;
    productivity: boolean;
  };
  ticketCharts: {
    byStatus: boolean;
    byPriority: boolean;
    byAreas: boolean;
    byCategories: boolean;
    byProductivity: boolean;
  };
  tiTaskCharts: {
    byStatus: boolean;
    byPriority: boolean;
    byAreas: boolean;
    byCategories: boolean;
    byProductivity: boolean;
  };
}

const defaultConfig: GeneralReportConfig = {
  filters: {
    dates: true,
    areas: true,
    categories: true,
    productivity: true,
  },
  ticketCharts: {
    byStatus: true,
    byPriority: true,
    byAreas: true,
    byCategories: true,
    byProductivity: true,
  },
  tiTaskCharts: {
    byStatus: true,
    byPriority: true,
    byAreas: true,
    byCategories: true,
    byProductivity: true,
  },
};

export const useGeneralReportConfig = () => {
  const { user } = useAuth();
  const [config, setConfig] = useState<GeneralReportConfig>(defaultConfig);
  const [loading, setLoading] = useState(false);

  const fetchConfig = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'general_report_config')
        .eq('module', 'reports')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data && data.value) {
        const savedConfig = data.value as any;
        setConfig({
          filters: { ...defaultConfig.filters, ...savedConfig.filters },
          ticketCharts: { ...defaultConfig.ticketCharts, ...savedConfig.ticketCharts },
          tiTaskCharts: { ...defaultConfig.tiTaskCharts, ...savedConfig.tiTaskCharts }
        });
      } else {
        setConfig(defaultConfig);
      }
    } catch (error) {
      console.error('Error fetching general report config:', error);
      setConfig(defaultConfig);
    }
  };

  const saveConfig = async (newConfig: GeneralReportConfig) => {
    if (!user) return false;

    setLoading(true);
    try {
      // First, try to check if record exists
      const { data: existingRecord } = await supabase
        .from('app_settings')
        .select('id')
        .eq('key', 'general_report_config')
        .eq('module', 'reports')
        .maybeSingle();

      let result;
      
      if (existingRecord) {
        // Update existing record
        result = await supabase
          .from('app_settings')
          .update({
            value: newConfig as any,
            description: 'Configuración general para reportes',
            updated_at: new Date().toISOString()
          })
          .eq('key', 'general_report_config')
          .eq('module', 'reports');
      } else {
        // Insert new record
        result = await supabase
          .from('app_settings')
          .insert({
            key: 'general_report_config',
            module: 'reports',
            value: newConfig as any,
            description: 'Configuración general para reportes'
          });
      }

      if (result.error) throw result.error;

      setConfig(newConfig);
      return true;
    } catch (error) {
      console.error('Error saving general report config:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, [user]);

  return { config, loading, refetch: fetchConfig, saveConfig };
};