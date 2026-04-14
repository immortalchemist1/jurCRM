import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateRequest, useListUsers, getListRequestsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOCUMENT_TYPES, DIRECTION_TYPES } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";
import { X, Plus, Send, ArrowLeft } from "lucide-react";

interface AttachmentRow {
  fileName: string;
  fileUrl: string;
}

export default function CreateRequestPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createMutation = useCreateRequest();
  const { toast } = useToast();
  const { data: users } = useListUsers();

  const lawyers = users?.filter(u => u.role === "lawyer") || [];
  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState({
    dateReceived: today,
    fromWhom: "",
    documentNumber: "",
    guarantor: "",
    assignedToId: "" as string,
    documentType: "",
    directionType: "",
    replyTo: "",
    briefContent: "",
    controlDate: "",
    objectAddress: "",
    governmentAuthority: "",
  });

  const [attachments, setAttachments] = useState<AttachmentRow[]>([{ fileName: "", fileUrl: "" }]);

  const setField = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const setAtt = (i: number, field: keyof AttachmentRow, value: string) => {
    setAttachments(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: value } : a));
  };

  const addAtt = () => setAttachments(prev => [...prev, { fileName: "", fileUrl: "" }]);
  const removeAtt = (i: number) => setAttachments(prev => prev.filter((_, idx) => idx !== i));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const validAttachments = attachments.filter(a => a.fileName.trim());

    createMutation.mutate(
      {
        data: {
          dateReceived: form.dateReceived || null,
          fromWhom: form.fromWhom,
          documentNumber: form.documentNumber || null,
          guarantor: form.guarantor || null,
          assignedToId: form.assignedToId ? parseInt(form.assignedToId) : null,
          documentType: form.documentType || null,
          directionType: form.directionType || null,
          replyTo: form.replyTo || null,
          briefContent: form.briefContent,
          controlDate: form.controlDate || null,
          objectAddress: form.objectAddress || null,
          governmentAuthority: form.governmentAuthority || null,
          createdById: user.id,
          attachments: validAttachments.map(a => ({ fileName: a.fileName, fileUrl: a.fileUrl || null })),
        },
      },
      {
        onSuccess: (req) => {
          queryClient.invalidateQueries({ queryKey: getListRequestsQueryKey() });
          toast({ title: "Заявка создана", description: "Заявка отправлена в юридический отдел." });
          setLocation(`/requests/${req.id}`);
        },
        onError: () => {
          toast({ title: "Ошибка", description: "Не удалось создать заявку.", variant: "destructive" });
        },
      }
    );
  };

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto space-y-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/requests")}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Назад
          </Button>
          <h1 className="text-xl font-bold text-foreground">Новая заявка</h1>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardContent className="p-0">
              <table className="w-full border-collapse text-sm">
                <tbody>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium w-32 border-r border-border">Дата поступления</td>
                    <td className="p-2 border-r border-border" colSpan={3}>
                      <Input type="date" value={form.dateReceived} onChange={e => setField("dateReceived", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">От кого</td>
                    <td className="p-2 border-r border-border" colSpan={2}>
                      <Input placeholder="ФИО / Организация" value={form.fromWhom} onChange={e => setField("fromWhom", e.target.value)} required className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                    <td className="p-3 bg-muted/30 font-medium w-24 border-r border-border">Номер</td>
                    <td className="p-2">
                      <Input placeholder="№" value={form.documentNumber} onChange={e => setField("documentNumber", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">Поручитель</td>
                    <td className="p-2 border-r border-border">
                      <Input placeholder="ФИО поручителя" value={form.guarantor} onChange={e => setField("guarantor", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                    <td className="p-3 bg-muted/30 font-medium w-20 border-r border-border">Юрист</td>
                    <td className="p-2" colSpan={2}>
                      <Select value={form.assignedToId} onValueChange={v => setField("assignedToId", v)}>
                        <SelectTrigger className="h-8 border-0 shadow-none focus:ring-0">
                          <SelectValue placeholder="Выбрать юриста" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— не назначен —</SelectItem>
                          {lawyers.map(l => (
                            <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">Вид документа</td>
                    <td className="p-2 border-r border-border">
                      <Select value={form.documentType} onValueChange={v => setField("documentType", v)}>
                        <SelectTrigger className="h-8 border-0 shadow-none focus:ring-0">
                          <SelectValue placeholder="Выбрать" />
                        </SelectTrigger>
                        <SelectContent>
                          {DOCUMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-3 bg-muted/30 font-medium w-12 border-r border-border">Тип</td>
                    <td className="p-2" colSpan={2}>
                      <Select value={form.directionType} onValueChange={v => setField("directionType", v)}>
                        <SelectTrigger className="h-8 border-0 shadow-none focus:ring-0">
                          <SelectValue placeholder="Выбрать" />
                        </SelectTrigger>
                        <SelectContent>
                          {DIRECTION_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">Ответить кому</td>
                    <td className="p-2" colSpan={4}>
                      <Input placeholder="ФИО получателя ответа" value={form.replyTo} onChange={e => setField("replyTo", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">Адрес объекта</td>
                    <td className="p-2 border-r border-border" colSpan={2}>
                      <Input placeholder="Адрес объекта" value={form.objectAddress} onChange={e => setField("objectAddress", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">Гос. орган</td>
                    <td className="p-2">
                      <Input placeholder="Наименование" value={form.governmentAuthority} onChange={e => setField("governmentAuthority", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0" />
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border align-top pt-3" colSpan={1}>Краткое содержание</td>
                    <td className="p-2" colSpan={4}>
                      <Textarea
                        placeholder="Краткое описание документа / обращения..."
                        value={form.briefContent}
                        onChange={e => setField("briefContent", e.target.value)}
                        required
                        className="min-h-[100px] border-0 shadow-none focus-visible:ring-0 p-0 resize-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3 bg-muted/30 font-medium border-r border-border align-top pt-3" colSpan={1}>Оригинальные документы</td>
                    <td className="p-2" colSpan={4}>
                      <div className="space-y-2">
                        {attachments.map((att, i) => (
                          <div key={i} className="flex gap-2 items-center">
                            <Input
                              placeholder={`Документ ${i + 1}`}
                              value={att.fileName}
                              onChange={e => setAtt(i, "fileName", e.target.value)}
                              className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 flex-1 border-b border-dashed border-border rounded-none"
                            />
                            <Input
                              placeholder="Ссылка (опционально)"
                              value={att.fileUrl}
                              onChange={e => setAtt(i, "fileUrl", e.target.value)}
                              className="h-7 border-0 shadow-none focus-visible:ring-0 p-0 flex-1 border-b border-dashed border-border rounded-none"
                            />
                            {attachments.length > 1 && (
                              <button type="button" onClick={() => removeAtt(i)} className="text-muted-foreground hover:text-destructive">
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        ))}
                        <Button type="button" variant="ghost" size="sm" onClick={addAtt} className="h-7 text-xs px-1">
                          <Plus className="h-3 w-3 mr-1" /> Добавить строку
                        </Button>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 bg-muted/30 font-medium border-r border-border">Контрольная дата</td>
                    <td className="p-2" colSpan={4}>
                      <Input type="date" value={form.controlDate} onChange={e => setField("controlDate", e.target.value)} className="h-8 border-0 shadow-none focus-visible:ring-0 p-0 w-40" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="flex justify-end mt-4">
            <Button type="submit" disabled={createMutation.isPending}>
              <Send className="h-4 w-4 mr-2" />
              {createMutation.isPending ? "Отправка..." : "Отправить в юридический отдел"}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
