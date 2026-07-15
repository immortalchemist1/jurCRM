import { useGetDashboardStats, useListRequests } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { AppLayout as Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS, STATUS_DOT } from "@/lib/constants";
import { FileText, Clock, Archive, AlertCircle, AlertTriangle, ChevronRight } from "lucide-react";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: requests, isLoading: requestsLoading } = useListRequests();

  const recentRequests = (requests || []).slice(0, 8);

  const statCards = [
    { label: "Всего заявок", value: stats?.totalRequests ?? 0, icon: FileText, color: "text-slate-600", bg: "bg-slate-100" },
    { label: "Новые", value: stats?.newRequests ?? 0, icon: AlertCircle, color: "text-green-700", bg: "bg-green-100" },
    { label: "В работе", value: stats?.inProgressRequests ?? 0, icon: Clock, color: "text-yellow-700", bg: "bg-yellow-100" },
    { label: "Архив", value: stats?.completedRequests ?? 0, icon: Archive, color: "text-blue-700", bg: "bg-blue-100" },
    { label: "Просрочено", value: stats?.overdueRequests ?? 0, icon: AlertTriangle, color: "text-red-700", bg: "bg-red-100" },
  ];

  const isOverdue = (r: NonNullable<typeof requests>[0]) => {
    if (r.status === "completed" || r.caseClosed) return false;
    if (!r.controlDate) return false;
    return new Date(r.controlDate) < new Date();
  };

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Дашборд</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Добро пожаловать, {user?.name}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {statsLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <Card key={i}><CardContent className="p-4"><Skeleton className="h-8 w-10 mb-1" /><Skeleton className="h-3 w-20" /></CardContent></Card>
              ))
            : statCards.map(card => {
                const Icon = card.icon;
                return (
                  <Card key={card.label} className="hover:shadow-sm transition-shadow">
                    <CardContent className="p-4">
                      <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center mb-2`}>
                        <Icon className={`h-4 w-4 ${card.color}`} />
                      </div>
                      <div className="text-2xl font-bold text-foreground">{card.value}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{card.label}</div>
                    </CardContent>
                  </Card>
                );
              })}
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Последние заявки</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {requestsLoading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recentRequests.length === 0 ? (
              <p className="text-muted-foreground text-sm p-4 text-center">Заявок пока нет</p>
            ) : (
              <div className="divide-y divide-border">
                {recentRequests.map(req => {
                  const overdue = isOverdue(req);
                  const dotColor = overdue ? "bg-red-500" : STATUS_DOT[req.status] || "bg-gray-400";
                  return (
                    <div
                      key={req.id}
                      className={`flex items-center gap-3 px-4 py-3 hover:bg-muted/30 cursor-pointer transition-colors ${overdue ? "bg-red-50/30" : ""}`}
                      onClick={() => setLocation(`/requests/${req.id}`)}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`} />
                      <span className="font-mono text-xs text-muted-foreground w-8">{req.id}</span>
                      <span className="text-sm font-medium flex-1 truncate">{req.fromWhom}</span>
                      <span className="text-xs text-muted-foreground flex-1 truncate hidden sm:block">{req.briefContent}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {req.assignedTo ? req.assignedTo.name : "—"}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
