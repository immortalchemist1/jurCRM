import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetRequest,
  useUpdateRequest,
  useCloseRequest,
  useAddAttachment,
  useDeleteAttachment,
  useListUsers,
  getListRequestsQueryKey,
  getGetRequestQueryKey,
  getGetDashboardStatsQueryKey,
  getGetStatsByStatusQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { AppLayout as Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { STATUS_LABELS, STATUS_COLORS, DOCUMENT_TYPES, DIRECTION_TYPES, GUARANTOR_OPTIONS } from "@/lib/constants";
import { uploadFile } from "@/lib/upload";
import { ArrowLeft, ExternalLink, X, Loader2, FileText, Image, File, Save, CheckSquare, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (ext === "pdf") return <FileText className="h-4 w-4 text-red-500 shrink-0" />;
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext))
    return <Image className="h-4 w-4 text-blue-500 shrink-0" />;
  return <File className="h-4 w-4 text-muted-foreground shrink-0" />;
}

export default function RequestDetailPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/requests/:id");
  const id = match ? parseInt(params!.id, 10) : 0;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: request, isLoading } = useGetRequest(id, { query: { enabled: !!id } });
  const { data: users } = useListUsers();
  const lawyers = users?.filter(u => u.role === "lawyer") || [];

  const updateMutation = useUpdateRequest();
  const closeMutation = useCloseRequest();
  const addAttMutation = useAddAttachment();
  const deleteAttMutation = useDeleteAttachment();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string | number | boolean | null>>({});
  const [closeNotes, setCloseNotes] = useState("");
  const [uploadingAtt, setUploadingAtt] = useState(false);

  useEffect(() => {
    if (request && !editing) {
      setForm({
        fromWhom: request.fromWhom || "",
        documentNumber: request.documentNumber || "",
        guarantor: request.guarantor || "",
        assignedToId: request.assignedToId ?? "",
        documentType: request.documentType || "",
        directionType: request.directionType || "",
        replyToDepartment: request.replyToDepartment || "",
        replyToName: request.replyToName || "",
        briefContent: request.briefContent || "",
        controlDate: request.controlDate || "",
        sentAt: request.sentAt || "",
        dateReceived: request.dateReceived || "",
        objectAddress: request.objectAddress || "",
        governmentAuthority: request.governmentAuthority || "",
        notes: request.notes || "",
      });
    }
  }, [request]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListRequestsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRequestQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsByStatusQueryKey() });
  };

  const setField = (field: string, value: string | number | boolean | null) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const handleSave = () => {
    const assignedToId = form.assignedToId ? parseInt(form.assignedToId as string) : null;
    updateMutation.mutate(
      {
        id,
        data: {
          fromWhom: form.fromWhom as string,
          documentNumber: (form.documentNumber as string) || null,
          guarantor: (form.guarantor as string) || null,
          assignedToId,
          documentType: (form.documentType as string) || null,
          directionType: (form.directionType as string) || null,
          replyToDepartment: (form.replyToDepartment as string) || null,
          replyToName: (form.replyToName as string) || null,
          briefContent: form.briefContent as string,
          controlDate: (form.controlDate as string) || null,
          sentAt: (form.sentAt as string) || null,
          dateReceived: (form.dateReceived as string) || null,
          objectAddress: (form.objectAddress as string) || null,
          governmentAuthority: (form.governmentAuthority as string) || null,
          notes: (form.notes as string) || null,
        },
      },
      {
        onSuccess: () => {
          invalidateAll();
          setEditing(false);
          toast({ title: "Сохранено" });
        },
        onError: () => toast({ title: "Ошибка", variant: "destructive" }),
      }
    );
  };

  const handleClose = () => {
    closeMutation.mutate(
      { id, data: { notes: closeNotes || null, sentAt: new Date().toISOString().split("T")[0] } },
      {
        onSuccess: () => {
          invalidateAll();
          toast({ title: "Дело закрыто", description: "Заявка переведена в архив." });
        },
        onError: () => toast({ title: "Ошибка", variant: "destructive" }),
      }
    );
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingAtt(true);
    try {
      for (const file of Array.from(files)) {
        const res = await uploadFile(file);
        await addAttMutation.mutateAsync({ id, data: { fileName: res.fileName, fileUrl: res.fileUrl } });
      }
      invalidateAll();
    } catch (err) {
      toast({ title: "Ошибка загрузки", description: (err as Error).message, variant: "destructive" });
    } finally {
      setUploadingAtt(false);
    }
  };

  const handleDeleteAtt = (attId: number) => {
    deleteAttMutation.mutate(
      { id: attId },
      { onSuccess: () => invalidateAll() }
    );
  };

  const isLawyer = user?.role === "lawyer";
  const isSecretary = user?.role === "secretary";
  const canEdit = isSecretary || (isLawyer && request?.assignedToId === user?.id);
  const isClosed = request?.status === "completed";

  const F = (field: string) =>
    editing && canEdit ? (
      <Input
        value={form[field] as string || ""}
        onChange={e => setField(field, e.target.value)}
        className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 w-full"
      />
    ) : (
      <span className="text-sm">{(request as Record<string, unknown>)?.[field] as string || "—"}</span>
    );

  return (
    <Layout>
      <div className="p-4 max-w-3xl mx-auto space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/requests")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Назад
            </Button>
            {!isLoading && request && (
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLORS[request.status] || ""}`}>
                {STATUS_LABELS[request.status] || request.status}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {canEdit && !isClosed && (
              editing ? (
                <>
                  <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Отмена</Button>
                  <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Сохранить
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  Редактировать
                </Button>
              )
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !request ? (
          <p className="text-muted-foreground text-center py-12">Заявка не найдена</p>
        ) : (
          <>
            <Card>
              <CardContent className="p-0">
                <table className="w-full border-collapse text-sm">
                  <tbody>
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium w-36 border-r border-border">Код</td>
                      <td className="p-3 border-r border-border font-mono font-bold">{request.id}</td>
                      <td className="p-3 bg-muted/30 font-medium w-36 border-r border-border">Дата поступления</td>
                      <td className="p-3">
                        {editing && canEdit ? (
                          <Input type="date" value={form.dateReceived as string || ""} onChange={e => setField("dateReceived", e.target.value)} className="h-7 border-0 shadow-none focus-visible:ring-0 p-0" />
                        ) : request.dateReceived ? new Date(request.dateReceived).toLocaleDateString("ru-RU") : "—"}
                      </td>
                    </tr>
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">От кого</td>
                      <td className="p-3 border-r border-border">{F("fromWhom")}</td>
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Номер</td>
                      <td className="p-3">{F("documentNumber")}</td>
                    </tr>
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Поручитель</td>
                      <td className="p-3 border-r border-border">
                        {editing && canEdit ? (
                          <Select value={form.guarantor as string || ""} onValueChange={v => setField("guarantor", v)}>
                            <SelectTrigger className="h-7 border-0 shadow-none focus:ring-0 p-0">
                              <SelectValue placeholder="Выбрать поручителя" />
                            </SelectTrigger>
                            <SelectContent>
                              {GUARANTOR_OPTIONS.map(g => (
                                <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-sm">{(request as Record<string, unknown>)?.guarantor as string || "—"}</span>
                        )}
                      </td>
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Юрист</td>
                      <td className="p-3">
                        {editing && canEdit ? (
                          <Select value={form.assignedToId ? String(form.assignedToId) : "none"} onValueChange={v => setField("assignedToId", v === "none" ? "" : v)}>
                            <SelectTrigger className="h-7 border-0 shadow-none focus:ring-0 p-0">
                              <SelectValue placeholder="Не назначен" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">— не назначен —</SelectItem>
                              {lawyers.map(l => <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        ) : request.assignedTo ? (
                          <span className="font-medium">{request.assignedTo.name}</span>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                    </tr>
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Вид документа</td>
                      <td className="p-3 border-r border-border">
                        {editing && canEdit ? (
                          <Select value={form.documentType as string || ""} onValueChange={v => setField("documentType", v)}>
                            <SelectTrigger className="h-7 border-0 shadow-none focus:ring-0 p-0">
                              <SelectValue placeholder="Выбрать" />
                            </SelectTrigger>
                            <SelectContent>
                              {DOCUMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        ) : DOCUMENT_TYPES.find(t => t.value === request.documentType)?.label || request.documentType || "—"}
                      </td>
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Тип</td>
                      <td className="p-3">
                        {editing && canEdit ? (
                          <Select value={form.directionType as string || ""} onValueChange={v => setField("directionType", v)}>
                            <SelectTrigger className="h-7 border-0 shadow-none focus:ring-0 p-0">
                              <SelectValue placeholder="Выбрать" />
                            </SelectTrigger>
                            <SelectContent>
                              {DIRECTION_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        ) : DIRECTION_TYPES.find(t => t.value === request.directionType)?.label || request.directionType || "—"}
                      </td>
                    </tr>
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Ответить кому</td>
                      <td className="p-3" colSpan={3}>
                        {editing && canEdit ? (
                          <div className="space-y-1">
                            <Input
                              value={form.replyToDepartment as string || ""}
                              onChange={e => setField("replyToDepartment", e.target.value)}
                              className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 w-full"
                              placeholder="Отделение"
                            />
                            <Input
                              value={form.replyToName as string || ""}
                              onChange={e => setField("replyToName", e.target.value)}
                              className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 w-full"
                              placeholder="ФИО"
                            />
                          </div>
                        ) : (
                          <div className="text-sm space-y-0.5">
                            {request.replyToDepartment && <span>{request.replyToDepartment}</span>}
                            {request.replyToName && <span>{request.replyToName}</span>}
                            {!request.replyToDepartment && !request.replyToName && <span className="text-muted-foreground">—</span>}
                          </div>
                        )}
                      </td>
                    </tr>
                    {(request.objectAddress || request.governmentAuthority || editing) && (
                      <tr className="border-b border-border">
                        <td className="p-3 bg-muted/30 font-medium border-r border-border">Адрес объекта</td>
                        <td className="p-3 border-r border-border">{F("objectAddress")}</td>
                        <td className="p-3 bg-muted/30 font-medium border-r border-border">Гос. орган</td>
                        <td className="p-3">{F("governmentAuthority")}</td>
                      </tr>
                    )}
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border align-top pt-3">Краткое содержание</td>
                      <td className="p-3" colSpan={3}>
                        {editing && canEdit ? (
                          <Textarea value={form.briefContent as string || ""} onChange={e => setField("briefContent", e.target.value)} className="border-0 shadow-none focus-visible:ring-0 p-0 min-h-[80px] resize-none w-full" />
                        ) : <p className="whitespace-pre-wrap text-sm">{request.briefContent || "—"}</p>}
                      </td>
                    </tr>

                    {/* Attachments */}
                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border align-top pt-3">
                        Оригинальные документы
                      </td>
                      <td className="p-3" colSpan={3}>
                        <div className="space-y-2">
                          {/* Existing files */}
                          {request.attachments.map(att => (
                            <div key={att.id} className="flex items-center gap-2 group bg-muted/40 rounded px-2.5 py-1.5">
                              <FileIcon name={att.fileName} />
                              {att.fileUrl ? (
                                <a
                                  href={att.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm flex-1 truncate text-primary hover:underline flex items-center gap-1"
                                >
                                  {att.fileName}
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              ) : (
                                <span className="text-sm flex-1 truncate">{att.fileName}</span>
                              )}
                              {!isClosed && (
                                <button
                                  onClick={() => handleDeleteAtt(att.id)}
                                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity shrink-0"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ))}

                          {request.attachments.length === 0 && (
                            <p className="text-muted-foreground text-sm">Нет прикреплённых файлов</p>
                          )}

                          {/* Upload zone */}
                          {!isClosed && (
                            <label className={`flex items-center gap-2 border-2 border-dashed border-border rounded-lg px-3 py-2.5 cursor-pointer hover:border-muted-foreground/40 hover:bg-muted/20 transition-colors ${uploadingAtt ? "opacity-60 pointer-events-none" : ""}`}>
                              <input
                                type="file"
                                multiple
                                accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.docx,.doc,.xlsx"
                                className="hidden"
                                onChange={e => handleFileUpload(e.target.files)}
                                disabled={uploadingAtt}
                              />
                              {uploadingAtt ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">Загрузка...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">
                                    Нажмите для загрузки файла (PDF, PNG, JPG, DOCX до 50 МБ)
                                  </span>
                                </>
                              )}
                            </label>
                          )}
                        </div>
                      </td>
                    </tr>

                    <tr className="border-b border-border">
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Дело закрыто</td>
                      <td className="p-3 border-r border-border">
                        <div className="flex items-center gap-2">
                          <Checkbox checked={request.caseClosed} disabled className="opacity-80" />
                          <span className="text-sm">{request.caseClosed ? "Да" : "Нет"}</span>
                        </div>
                      </td>
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Когда отправлено</td>
                      <td className="p-3">
                        {editing && canEdit ? (
                          <Input type="date" value={form.sentAt as string || ""} onChange={e => setField("sentAt", e.target.value)} className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 w-36" />
                        ) : request.sentAt ? new Date(request.sentAt).toLocaleDateString("ru-RU") : "—"}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 bg-muted/30 font-medium border-r border-border">Контрольная дата</td>
                      <td className="p-3" colSpan={3}>
                        {editing && canEdit ? (
                          <Input type="date" value={form.controlDate as string || ""} onChange={e => setField("controlDate", e.target.value)} className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 w-36" />
                        ) : request.controlDate ? new Date(request.controlDate).toLocaleDateString("ru-RU") : "—"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {/* Lawyer notes */}
            {(request.notes || (isLawyer && !isClosed)) && (
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Заметки юриста</p>
                  {editing && canEdit ? (
                    <Textarea value={form.notes as string || ""} onChange={e => setField("notes", e.target.value)} className="min-h-[80px] resize-none" placeholder="Заметки по делу..." />
                  ) : <p className="text-sm whitespace-pre-wrap">{request.notes || "—"}</p>}
                </CardContent>
              </Card>
            )}

            {/* Close request */}
            {!isClosed && (isSecretary || (isLawyer && request.assignedToId === user?.id)) && (
              <Card className="border-amber-200 bg-amber-50/50">
                <CardContent className="p-4 space-y-3">
                  <p className="text-sm font-semibold text-amber-800 flex items-center gap-2">
                    <CheckSquare className="h-4 w-4" /> Закрыть дело
                  </p>
                  <Textarea
                    value={closeNotes}
                    onChange={e => setCloseNotes(e.target.value)}
                    placeholder="Примечание при закрытии (опционально)..."
                    className="min-h-[60px] resize-none"
                  />
                  <Button onClick={handleClose} disabled={closeMutation.isPending} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <CheckSquare className="h-4 w-4 mr-2" />
                    {closeMutation.isPending ? "Закрытие..." : "Перевести в архив"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
