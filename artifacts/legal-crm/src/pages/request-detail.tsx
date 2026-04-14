import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetRequest,
  useAssignRequest,
  useCompleteRequest,
  useUpdateRequest,
  getListRequestsQueryKey,
  getGetRequestQueryKey,
  getGetDashboardStatsQueryKey,
  getGetStatsByStatusQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABELS, PRIORITY_LABELS, REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/constants";
import { ArrowLeft, ExternalLink, User, Calendar, Phone, Mail, FileText, CheckCircle2, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    new: "bg-blue-100 text-blue-800 border-blue-200",
    in_progress: "bg-amber-100 text-amber-800 border-amber-200",
    completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${colors[status] || "bg-gray-100 text-gray-800"}`}>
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
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border ${colors[priority] || "bg-gray-100 text-gray-800"}`}>
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}

export default function RequestDetailPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/requests/:id");
  const id = match ? parseInt(params!.id, 10) : 0;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: request, isLoading } = useGetRequest(id, { query: { enabled: !!id } });

  const assignMutation = useAssignRequest();
  const completeMutation = useCompleteRequest();
  const updateMutation = useUpdateRequest();

  const [lawyerNotes, setLawyerNotes] = useState("");
  const [resolution, setResolution] = useState("");
  const [notesInitialized, setNotesInitialized] = useState(false);

  if (request && !notesInitialized) {
    setLawyerNotes(request.notes || "");
    setResolution(request.resolution || "");
    setNotesInitialized(true);
  }

  const canTakeWork =
    user?.role === "lawyer" && request?.status === "new";

  const canComplete =
    user?.role === "lawyer" &&
    request?.status === "in_progress" &&
    request?.assignedToId === user?.id;

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListRequestsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRequestQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsByStatusQueryKey() });
  };

  const handleTakeWork = () => {
    if (!user) return;
    assignMutation.mutate(
      { id, data: { lawyerId: user.id } },
      {
        onSuccess: () => {
          invalidateAll();
          toast({ title: "Заявка взята в работу", description: "Вы назначены ответственным юристом." });
        },
        onError: () => {
          toast({ title: "Ошибка", description: "Не удалось взять заявку.", variant: "destructive" });
        },
      }
    );
  };

  const handleComplete = () => {
    updateMutation.mutate(
      { id, data: { notes: lawyerNotes || null, resolution: resolution || null } },
      {
        onSuccess: () => {
          completeMutation.mutate(
            { id },
            {
              onSuccess: () => {
                invalidateAll();
                toast({ title: "Заявка завершена", description: "Заявка успешно закрыта." });
              },
              onError: () => {
                toast({ title: "Ошибка", description: "Не удалось завершить заявку.", variant: "destructive" });
              },
            }
          );
        },
      }
    );
  };

  return (
    <Layout>
      <div className="p-8 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/requests")}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Назад к заявкам
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : !request ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">Заявка не найдена</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <StatusBadge status={request.status} />
                  <PriorityBadge priority={request.priority} />
                  {request.requestType && (
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {REQUEST_TYPE_LABELS[request.requestType] || request.requestType}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-bold text-foreground">{request.title}</h1>
              </div>
              {canTakeWork && (
                <Button onClick={handleTakeWork} disabled={assignMutation.isPending}>
                  <Briefcase className="h-4 w-4 mr-2" />
                  {assignMutation.isPending ? "Загрузка..." : "Взять в работу"}
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Описание заявки</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{request.description}</p>
                  </CardContent>
                </Card>

                {request.fileUrl || request.fileName ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Прикреплённый документ</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border border-border">
                        <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{request.fileName || "Документ"}</p>
                          {request.fileUrl && (
                            <p className="text-xs text-muted-foreground truncate">{request.fileUrl}</p>
                          )}
                        </div>
                        {request.fileUrl && (
                          <a href={request.fileUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="sm">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : null}

                {request.notes && !canComplete ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Заметки юриста</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-foreground whitespace-pre-wrap">{request.notes}</p>
                    </CardContent>
                  </Card>
                ) : null}

                {request.resolution && (
                  <Card className="border-emerald-200 bg-emerald-50/50">
                    <CardHeader>
                      <CardTitle className="text-base text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Решение
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-emerald-900 whitespace-pre-wrap">{request.resolution}</p>
                    </CardContent>
                  </Card>
                )}

                {canComplete && (
                  <Card className="border-primary/20">
                    <CardHeader>
                      <CardTitle className="text-base">Заполнить результат</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="lawyerNotes">Заметки по делу</Label>
                        <Textarea
                          id="lawyerNotes"
                          placeholder="Опишите проделанную работу, важные детали..."
                          value={lawyerNotes}
                          onChange={(e) => setLawyerNotes(e.target.value)}
                          className="mt-1 min-h-[100px]"
                        />
                      </div>
                      <div>
                        <Label htmlFor="resolution">Итоговое решение *</Label>
                        <Textarea
                          id="resolution"
                          placeholder="Опишите принятое решение по заявке..."
                          value={resolution}
                          onChange={(e) => setResolution(e.target.value)}
                          className="mt-1 min-h-[100px]"
                        />
                      </div>
                      <Button
                        onClick={handleComplete}
                        disabled={completeMutation.isPending || updateMutation.isPending || !resolution.trim()}
                        className="w-full"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        {completeMutation.isPending || updateMutation.isPending ? "Сохранение..." : "Завершить заявку"}
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Клиент</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-start gap-2">
                      <User className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <span className="text-sm font-medium">{request.clientName}</span>
                    </div>
                    {request.clientPhone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="text-sm text-muted-foreground">{request.clientPhone}</span>
                      </div>
                    )}
                    {request.clientEmail && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="text-sm text-muted-foreground break-all">{request.clientEmail}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Информация</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Создал</p>
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{request.createdBy?.name}</span>
                        <span className="text-xs text-muted-foreground">({ROLE_LABELS[request.createdBy?.role || ""] || request.createdBy?.role})</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Ответственный юрист</p>
                      {request.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-primary" />
                          <span className="font-medium">{request.assignedTo.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">Не назначен</span>
                      )}
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Дата создания</p>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{new Date(request.createdAt).toLocaleDateString("ru-RU", { year: "numeric", month: "long", day: "numeric" })}</span>
                      </div>
                    </div>
                    {request.updatedAt !== request.createdAt && (
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Обновлено</p>
                        <span>{new Date(request.updatedAt).toLocaleDateString("ru-RU", { year: "numeric", month: "long", day: "numeric" })}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
