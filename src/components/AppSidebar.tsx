import { useState } from "react";
import { useLocation, NavLink } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { 
  Home, 
  Ticket, 
  BarChart3, 
  Settings, 
  Users, 
  Bell,
  Headphones,
  MessageCircle
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";

const menuItems = [
  { title: "Dashboard", url: "/", icon: Home },
  { title: "Chat de Soporte", url: "/chatsupport", icon: MessageCircle },
  { title: "Tickets", url: "/tickets", icon: Ticket },
  { title: "Analíticas", url: "/analytics", icon: BarChart3 },
  { title: "Usuarios", url: "/users", icon: Users },
  { title: "Notificaciones", url: "/notifications", icon: Bell },
  { title: "Configuración", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const isMobile = useIsMobile();
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path: string) => currentPath === path;
  const getNavCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
      isActive 
        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
        : "text-sidebar-foreground hover:bg-sidebar-accent/50"
    }`;

  return (
    <Sidebar 
      className={collapsed && !isMobile ? "w-14" : "w-64"} 
      collapsible={isMobile ? "offcanvas" : "icon"}
      variant={isMobile ? "sidebar" : "sidebar"}
    >
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 bg-gradient-primary rounded-lg">
            <Headphones className="h-5 w-5 text-primary-foreground" />
          </div>
          {(!collapsed || isMobile) && (
            <div>
              <h2 className="font-semibold text-sidebar-foreground">TicketDesk Pro</h2>
              <p className="text-xs text-sidebar-foreground/70">Sistema de Gestión</p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegación Principal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end={item.url === "/"}
                      className={getNavCls}
                     >
                       <item.icon className="h-4 w-4 shrink-0" />
                       {(!collapsed || isMobile) && <span>{item.title}</span>}
                     </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}