import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useSidebar } from "./sidebar-context";
import { CalendarCheck, CalendarPlus, List, Users, BarChart3, ClipboardList, Calendar, UserX, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  currentRole?: 'patient' | 'admin' | 'doctor';
}

export default function Sidebar({ currentRole = 'patient' }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const { isOpen, close } = useSidebar();

  const getNavigationItems = () => {
    const isActive = (path: string) => {
      // Check if current location matches the path
      if (path === '/') return location === '/';
      if (path === '/patient') return location === '/' || location === '/patient';
      if (path === '/admin') return location === '/' || location === '/admin';
      if (path === '/doctor') return location === '/' || location === '/doctor';
      return location === path;
    };

    switch (currentRole) {
      case 'admin':
        return [
          { path: '/admin', icon: CalendarPlus, label: 'Crear Citas', active: isActive('/admin') },
          { path: '/admin/manage', icon: List, label: 'Gestionar Citas', active: isActive('/admin/manage') },
          { path: '/admin/patients', icon: Users, label: 'Pacientes', active: isActive('/admin/patients') },
          { path: '/admin/reports', icon: BarChart3, label: 'Reportes', active: isActive('/admin/reports') },
        ];
      case 'doctor':
        return [
          { path: '/doctor', icon: ClipboardList, label: 'Cola de Citas', active: isActive('/doctor') },
          { path: '/doctor/schedule', icon: Calendar, label: 'Mi Agenda', active: isActive('/doctor/schedule') },
          { path: '/doctor/patients', icon: UserX, label: 'Pacientes', active: isActive('/doctor/patients') },
        ];
      default:
        return [
          { path: '/patient', icon: CalendarCheck, label: 'Mi Cita', active: isActive('/patient') },
          { path: '/patient/history', icon: List, label: 'Historial', active: isActive('/patient/history') },
          { path: '/patient/profile', icon: Users, label: 'Mi Perfil', active: isActive('/patient/profile') },
        ];
    }
  };

  const navigationItems = getNavigationItems();

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={close}
          data-testid="sidebar-overlay"
        />
      )}
      
      {/* Sidebar */}
      <aside className={`fixed lg:static top-0 left-0 z-50 w-64 h-full bg-card border-r border-border flex flex-col transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`} data-testid="sidebar">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <CalendarCheck className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">MediCitas</h1>
            <p className="text-sm text-muted-foreground">Sistema Médico</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.path} href={item.path}>
                <div 
                  className={`flex items-center space-x-3 p-3 rounded-lg transition-colors cursor-pointer ${
                    item.active 
                      ? 'bg-accent text-accent-foreground' 
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                >
                  <Icon className={`h-5 w-5 ${item.active ? 'text-primary' : ''}`} />
                  <span className={item.active ? 'font-medium' : ''}>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <span className="text-primary-foreground text-sm font-medium" data-testid="text-user-initials">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate" data-testid="text-user-name">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-muted-foreground truncate" data-testid="text-user-role">
              {currentRole === 'patient' ? 'Paciente' : 
               currentRole === 'admin' ? 'Administrador' : 'Médico'}
            </p>
          </div>
          <button 
            className="text-muted-foreground hover:text-foreground"
            onClick={() => window.location.href = '/api/logout'}
            data-testid="button-logout"
          >
            <i className="fas fa-sign-out-alt"></i>
          </button>
        </div>
      </div>
      
      {/* Close button for mobile */}
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-4 right-4 lg:hidden"
        onClick={close}
        data-testid="button-close-sidebar"
      >
        <X className="h-5 w-5" />
      </Button>
    </aside>
    </>
  );
}
