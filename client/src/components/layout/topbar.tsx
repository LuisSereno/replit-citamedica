import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import NotificationModal from "@/components/notifications/notification-modal";
import { useSidebar } from "./sidebar-context";

interface TopBarProps {
  title: string;
  subtitle: string;
  currentTime: Date;
  notificationCount: number;
}

export default function TopBar({ title, subtitle, currentTime, notificationCount }: TopBarProps) {
  const { toggle } = useSidebar();
  
  return (
    <header className="bg-card border-b border-border p-4 lg:px-6" data-testid="topbar">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={toggle}
            data-testid="button-toggle-sidebar"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-page-title">
              {title}
            </h2>
            <p className="text-sm text-muted-foreground" data-testid="text-page-subtitle">
              {subtitle}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <NotificationModal notificationCount={notificationCount} />
          
          <div className="hidden sm:block text-right">
            <p className="text-sm font-medium text-foreground" data-testid="text-current-time">
              {currentTime.toLocaleTimeString('es-ES', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </p>
            <p className="text-xs text-muted-foreground">Hora actual</p>
          </div>
        </div>
      </div>
    </header>
  );
}
