import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Briefcase, LayoutDashboard, FileText, PlusCircle, LogOut, UserRound, Users } from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const navItems = user?.role === "secretary"
    ? [
        { icon: PlusCircle, label: "Новая заявка", path: "/requests/new" },
        { icon: FileText, label: "Журнал заявок", path: "/requests" },
        { icon: Users, label: "Юристы", path: "/lawyers" },
      ]
    : [
        { icon: LayoutDashboard, label: "Дашборд", path: "/dashboard" },
        { icon: FileText, label: "Журнал заявок", path: "/requests" },
      ];

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-56 flex-shrink-0 bg-sidebar text-sidebar-foreground flex flex-col">
        <div className="p-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="bg-sidebar-primary/20 p-1.5 rounded-lg">
              <Briefcase className="h-5 w-5 text-sidebar-primary" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-sidebar-foreground">ЮрCRM</h1>
              <p className="text-xs text-sidebar-foreground/50">Юридический отдел</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path || (item.path === "/requests" && location.startsWith("/requests") && location !== "/requests/new");
            return (
              <button
                key={item.path}
                onClick={() => setLocation(item.path)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center gap-2 px-2 mb-2">
            <div className={`p-1 rounded-full ${user?.role === "lawyer" ? "bg-blue-900/40" : "bg-emerald-900/40"}`}>
              <UserRound className="h-3.5 w-3.5 text-sidebar-foreground/70" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.name}</p>
              <p className="text-xs text-sidebar-foreground/50">{user ? ROLE_LABELS[user.role] : ""}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-xs text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 h-8"
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5 mr-2" />
            Выйти
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
