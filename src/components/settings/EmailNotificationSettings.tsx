import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Mail, Bell } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";

interface NotificationSetting {
  key: string;
  label: string;
  description: string;
}

const notificationSettings: NotificationSetting[] = [
  {
    key: "email_notifications_ticket_created",
    label: "Nuevo Ticket Creado",
    description: "Enviar notificación cuando se crea un nuevo ticket"
  },
  {
    key: "email_notifications_ticket_updated", 
    label: "Ticket Actualizado",
    description: "Enviar notificación cuando se actualiza un ticket"
  },
  {
    key: "email_notifications_activity_added",
    label: "Actividad Agregada", 
    description: "Enviar notificación cuando se agrega una nueva actividad"
  },
  {
    key: "email_notifications_activity_completed",
    label: "Actividad Completada",
    description: "Enviar notificación cuando se completa una actividad"
  },
  {
    key: "email_notifications_ticket_status_changed",
    label: "Estado del Ticket Cambiado",
    description: "Enviar notificación cuando cambia el estado del ticket"
  },
  {
    key: "email_notifications_ticket_resolved",
    label: "Ticket Resuelto",
    description: "Enviar notificación cuando el ticket se marca como resuelto"
  }
];

export function EmailNotificationSettings() {
  const { appSettings, getSettingValue, updateAppSetting } = useSettings();
  const { toast } = useToast();
  const [settings, setSettings] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const newSettings: Record<string, boolean> = {};
    notificationSettings.forEach(setting => {
      newSettings[setting.key] = getSettingValue(setting.key, true);
    });
    setSettings(newSettings);
  }, [appSettings, getSettingValue]);

  const handleToggleSetting = async (key: string, enabled: boolean) => {
    try {
      await updateAppSetting(key, enabled);
      setSettings(prev => ({ ...prev, [key]: enabled }));
      
      toast({
        title: "Configuración actualizada",
        description: `Las notificaciones por correo han sido ${enabled ? 'habilitadas' : 'deshabilitadas'}.`,
      });
    } catch (error) {
      console.error('Error updating email notification setting:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar la configuración.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Configuración de Notificaciones por Correo
          </CardTitle>
          <CardDescription>
            Configura cuándo el sistema debe enviar notificaciones por correo electrónico
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            {notificationSettings.map((setting, index) => (
              <div key={setting.key}>
                <div className="flex items-center justify-between space-x-2">
                  <div className="space-y-0.5">
                    <Label htmlFor={setting.key} className="text-base font-medium">
                      {setting.label}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {setting.description}
                    </p>
                  </div>
                  <Switch
                    id={setting.key}
                    checked={settings[setting.key] || false}
                    onCheckedChange={(checked) => handleToggleSetting(setting.key, checked)}
                  />
                </div>
                {index < notificationSettings.length - 1 && <Separator className="mt-4" />}
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-start gap-2">
              <Bell className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div className="text-sm text-muted-foreground">
                <p className="font-medium">Nota importante:</p>
                <p>
                  Las notificaciones se enviarán tanto al solicitante del ticket como al equipo de TI. 
                  Asegúrate de que la configuración de Resend esté correctamente establecida.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}