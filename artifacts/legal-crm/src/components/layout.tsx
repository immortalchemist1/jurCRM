import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { LayoutDashboard, FileText, PlusCircle, LogOut, Briefcase, Users, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return <>{children}</>;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar className="border-r border-border bg-sidebar">
          <SidebarHeader className="p-4 flex flex-row items-center gap-2">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
              <Briefcase className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight">ЮрCRM</span>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/dashboard"}
                      tooltip="Дашборд"
                    >
                      <Link href="/dashboard">
                        <LayoutDashboard className="h-4 w-4" />
                        <span>Дашборд</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/requests"}
                      tooltip="Заявки"
                    >
                      <Link href="/requests">
                        <FileText className="h-4 w-4" />
                        <span>Заявки</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  {user.role === "secretary" && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        isActive={location === "/requests/new"}
                        tooltip="Новая заявка"
                      >
                        <Link href="/requests/new">
                          <PlusCircle className="h-4 w-4" />
                          <span>Новая заявка</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}

                  {(user.role === "secretary" || user.role === "admin") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        isActive={location === "/lawyers"}
                        tooltip="Управление юристами"
                      >
                        <Link href="/lawyers">
                          <Users className="h-4 w-4" />
                          <span>Юристы</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}

                  {user.role === "admin" && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        isActive={location === "/admin"}
                        tooltip="Админка"
                      >
                        <Link href="/admin">
                          <Settings className="h-4 w-4" />
                          <span>Админка</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="p-4 border-t border-border">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col">
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-xs text-sidebar-foreground/60">
                  {user.role === "secretary" ? "Секретарь" : "Юрист"}
                </span>
              </div>
              <Button
                variant="outline"
                className="w-full justify-start text-muted-foreground border-sidebar-border bg-sidebar hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                onClick={logout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Выйти
              </Button>
            </div>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col min-h-screen overflow-hidden bg-background">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
