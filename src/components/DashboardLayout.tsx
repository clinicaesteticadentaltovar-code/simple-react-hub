import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { NotificationBar } from "@/components/NotificationBar";
import { useIsMobile } from "@/hooks/use-mobile";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const isMobile = useIsMobile();
  
  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <div className="min-h-screen flex w-full relative">
        <AppSidebar />
        
        {/* Mobile sidebar trigger - always visible as a tab */}
        {isMobile && (
          <div className="fixed left-0 top-1/2 -translate-y-1/2 z-50">
            <SidebarTrigger asChild>
              <Button 
                size="sm" 
                className="rounded-l-none rounded-r-lg shadow-lg bg-primary/90 hover:bg-primary text-primary-foreground border-0 h-12 w-8 p-0"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </SidebarTrigger>
          </div>
        )}
        
        <div className="flex-1 flex flex-col">
          <NotificationBar />
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}