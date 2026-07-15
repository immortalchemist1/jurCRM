import { useState } from "react";
import { useLocation } from "wouter";
import { useListRequests } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { AppLayout as Layout } from "@/components/layout";
import { STATUS_LABELS, STATUS_DOT } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusCircle, Search, User, Calendar, ChevronRight } from "lucide-react";

export default function RequestsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data: requests, isLoading } = useListRequests(
    search ? { search } : undefined
  );

  const filtered = (requests || []).filter(r => {
    if (statusFilter && statusFilter !== "all" && r.status !== statusFilter) return false;
    return true;
  });

  const isOverdue = (r: (typeof filtered)[0]) => {
    if (r.status === "completed" || r.caseClosed) return false;
    if (!r.controlDate) return false;
    return new Date(r.controlDate) < new Date();
  };

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Журнал заявок</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Все юридические обращения</p>
          </div>
          {user?.role === "secretary" && (
            <Button size="sm" onClick={() => setLocation("/requests/new")}>
              <PlusCircle className="h-4 w-4 mr-2" />
              Новая заявка
            </Button>
          )}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск: ФИО, №, адрес, госорган..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] h-9">
              <SelectValue placeholder="Все статусы" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="new">Новые</SelectItem>
              <SelectItem value="in_progress">В работе</SelectItem>
              <SelectItem value="completed">Архив</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" /> Новая</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500 inline-block" /> В работе</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Архив</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Просрочена</span>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Заявки не найдены
          </div>
        ) : (
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  <th className="p-3 text-left font-medium text-muted-foreground w-12">№</th>
                  <th className="p-3 text-left font-medium text-muted-foreground w-8"></th>
                  <th className="p-3 text-left font-medium text-muted-foreground">От кого</th>
                  <th className="p-3 text-left font-medium text-muted-foreground">Краткое содержание</th>
                  <th className="p-3 text-left font-medium text-muted-foreground w-32">Юрист</th>
                  <th className="p-3 text-left font-medium text-muted-foreground w-28">Дата</th>
                  <th className="p-3 text-left font-medium text-muted-foreground w-28">Контроль</th>
                  <th className="p-3 w-6"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((req, i) => {
                  const overdue = isOverdue(req);
                  const dotColor = overdue ? "bg-red-500" : STATUS_DOT[req.status] || "bg-gray-400";
                  return (
                    <tr
                      key={req.id}
                      className={`border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer transition-colors ${overdue ? "bg-red-50/40" : ""}`}
                      onClick={() => setLocation(`/requests/${req.id}`)}
                    >
                      <td className="p-3 font-mono text-muted-foreground">{req.id}</td>
                      <td className="p-3">
                        <span className={`w-2.5 h-2.5 rounded-full inline-block ${dotColor}`} title={overdue ? "Просрочена" : STATUS_LABELS[req.status]} />
                      </td>
                      <td className="p-3 font-medium">{req.fromWhom}</td>
                      <td className="p-3 text-muted-foreground truncate max-w-[240px]">{req.briefContent}</td>
                      <td className="p-3 text-muted-foreground">
                        {req.assignedTo ? (
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />{req.assignedTo.name}
                          </span>
                        ) : <span className="text-muted-foreground/50">—</span>}
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">
                        {req.dateReceived ? new Date(req.dateReceived).toLocaleDateString("ru-RU") : "—"}
                      </td>
                      <td className={`p-3 text-xs font-medium ${overdue ? "text-red-600" : "text-muted-foreground"}`}>
                        {req.controlDate ? new Date(req.controlDate).toLocaleDateString("ru-RU") : "—"}
                      </td>
                      <td className="p-3"><ChevronRight className="h-4 w-4 text-muted-foreground" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
