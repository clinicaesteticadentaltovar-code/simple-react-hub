import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings as SettingsIcon, MessageCircle, Ticket, Users, Palette, Shield, Eye, UserCog, Mail, FileText, Laptop } from "lucide-react";
import { ChatSettings } from "@/components/settings/ChatSettings";
import { TicketSettings } from "@/components/settings/TicketSettings";
import { TiTaskSettings } from "@/components/settings/TiTaskSettings";
import { SystemAreasSettings } from "@/components/settings/SystemAreasSettings";
import { UserPermissions } from "@/components/settings/UserPermissions";
import { ViewSettings } from "@/components/settings/ViewSettings";
import { UserTicketPreferences } from "@/components/settings/UserTicketPreferences";
import { EmailNotificationSettings } from "@/components/settings/EmailNotificationSettings";
import { AutomaticReportSettings } from "@/components/settings/AutomaticReportSettings";
import { GeneralReportSettings } from "@/components/settings/GeneralReportSettings";

export default function Settings() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center space-x-4">
        <div className="flex items-center justify-center w-12 h-12 bg-gradient-primary rounded-lg">
          <SettingsIcon className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Configuración del Sistema</h1>
          <p className="text-muted-foreground">
            Gestiona los parámetros y configuraciones del sistema
          </p>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-10">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            Chat de Soporte
          </TabsTrigger>
          <TabsTrigger value="tickets" className="flex items-center gap-2">
            <Ticket className="h-4 w-4" />
            Tickets
          </TabsTrigger>
          <TabsTrigger value="titasks" className="flex items-center gap-2">
            <Laptop className="h-4 w-4" />
            Tareas TI
          </TabsTrigger>
          <TabsTrigger value="areas" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Áreas
          </TabsTrigger>
          <TabsTrigger value="email" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Notificaciones
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Reportes
          </TabsTrigger>
          <TabsTrigger value="views" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Vistas
          </TabsTrigger>
          <TabsTrigger value="preferences" className="flex items-center gap-2">
            <UserCog className="h-4 w-4" />
            Preferencias
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Usuarios
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <GeneralReportSettings />
        </TabsContent>

        <TabsContent value="chat" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Configuración del Chat de Soporte
              </CardTitle>
              <CardDescription>
                Configura las opciones de archivos adjuntos y funcionalidades del chat
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChatSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tickets" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="h-5 w-5" />
                Configuración de Tickets
              </CardTitle>
              <CardDescription>
                Gestiona categorías, prioridades y estados de los tickets
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TicketSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="titasks" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Laptop className="h-5 w-5" />
                Configuración de Tareas TI
              </CardTitle>
              <CardDescription>
                Gestiona categorías, prioridades y estados de las tareas de TI
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TiTaskSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="areas" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Configuración de Áreas del Sistema
              </CardTitle>
              <CardDescription>
                Gestiona las áreas disponibles para tickets y tareas TI
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SystemAreasSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-6">
          <EmailNotificationSettings />
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Configuración de Reportes Automáticos
              </CardTitle>
              <CardDescription>
                Configura el envío automático de reportes diarios a contactos de gerencia
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AutomaticReportSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="views" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Configuración de Vistas
              </CardTitle>
              <CardDescription>
                Controla qué vistas estarán disponibles para tickets y tareas TI
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ViewSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCog className="h-5 w-5" />
                Preferencias de Usuario
              </CardTitle>
              <CardDescription>
                Configura las preferencias de visualización de tickets para cada usuario
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UserTicketPreferences />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Permisos de Usuario
              </CardTitle>
              <CardDescription>
                Establece qué páginas puede ver cada usuario del sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UserPermissions />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}