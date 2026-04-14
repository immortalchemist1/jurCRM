import { useGetDashboardStats, useGetStatsByStatus, useListRequests } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, PRIORITY_LABELS } from "@/lib/constants";
import { FileText, Clock, CheckCircle, AlertCircle, User } from "lucide-react";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    new: "bg-blue-100 text-blue-800 border-blue-200",
    in_progress: "bg-amber-100 text-amber-800 border-amber-200",
    completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[status] || "bg-gray-100 text-gray-800"}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    high: "bg-red-100 text-red-800 border-red-200",
    medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
    low: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${colors[priority] || "bg-gray-100 text-gray-800"}`}>
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: requests, isLoading: requestsLoading } = useListRequests();

  const recentRequests = requests?.slice().reverse().slice(0, 5) || [];

  const statCards = [
    { label: "Всего заявок", value: stats?.totalRequests ?? 0, icon: FileText, color: "text-slate-600" },
    { label: "Новые", value: stats?.newRequests ?? 0, icon: AlertCircle, color: "text-blue-600" },
    { label: "В работе", value: stats?.inProgressRequests ?? 0, icon: Clock, color: "text-amber-600" },
    { label: "Завершены", value: stats?.completedRequests ?? 0, icon: CheckCircle, color: "text-emerald-600" },
  ];

  return (
    <Layout>
      <div className="p-8 max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Дашборд</h1>
          <p className="text-muted-foreground mt-1">Добро пожаловать, {user?.name}</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-8 w-12 mb-2" />
                    <Skeleton className="h-4 w-24" />
                  </CardContent>
                </Card>
              ))
            : statCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.label} className="border hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-3">
                        <Icon className={`h-5 w-5 ${card.color}`} />
                      </div>
                      <div className="text-3xl font-bold text-foreground">{card.value}</div>
                      <div className="text-sm text-muted-foreground mt-1">{card.label}</div>
                    </CardContent>
                  </Card>
                );
              })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Последние заявки</CardTitle>
          </CardHeader>
          <CardContent>
            {requestsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : recentRequests.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4 text-center">Заявок пока нет</p>
            ) : (
              <div className="space-y-2">
                {recentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors border border-transparent hover:border-border"
                    onClick={() => setLocation(`/requests/${req.id}`)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm text-foreground truncate">{req.title}</span>
                        <PriorityBadge priority={req.priority} />
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{req.clientName}</span>
                        {req.assignedTo && (
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {req.assignedTo.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="ml-4 flex-shrink-0">
                      <StatusBadge status={req.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
