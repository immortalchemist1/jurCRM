import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateRequest, getListRequestsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CreateRequestPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createMutation = useCreateRequest();
  const { toast } = useToast();

  const [form, setForm] = useState({
    title: "",
    description: "",
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    requestType: "",
    priority: "medium" as "low" | "medium" | "high",
    fileName: "",
    fileUrl: "",
  });

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    createMutation.mutate(
      {
        data: {
          title: form.title,
          description: form.description,
          clientName: form.clientName,
          clientPhone: form.clientPhone || null,
          clientEmail: form.clientEmail || null,
          requestType: form.requestType || null,
          priority: form.priority,
          fileName: form.fileName || null,
          fileUrl: form.fileUrl || null,
          createdById: user.id,
        },
      },
      {
        onSuccess: (req) => {
          queryClient.invalidateQueries({ queryKey: getListRequestsQueryKey() });
          toast({ title: "Заявка создана", description: "Заявка успешно отправлена в юридический отдел." });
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
      <div className="p-8 max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/requests")}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Назад
          </Button>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground">Новая заявка</h1>
          <p className="text-muted-foreground mt-1">Заполните форму и отправьте заявку в юридический отдел</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Основная информация</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Тема заявки *</Label>
                  <Input
                    id="title"
                    placeholder="Краткое описание вопроса"
                    value={form.title}
                    onChange={(e) => handleChange("title", e.target.value)}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Подробное описание *</Label>
                  <Textarea
                    id="description"
                    placeholder="Опишите суть вопроса или проблемы подробно..."
                    value={form.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                    required
                    className="mt-1 min-h-[120px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="requestType">Тип заявки</Label>
                    <Select value={form.requestType} onValueChange={(v) => handleChange("requestType", v)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Выберите тип" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="consultation">Консультация</SelectItem>
                        <SelectItem value="contract">Договор</SelectItem>
                        <SelectItem value="dispute">Спор</SelectItem>
                        <SelectItem value="registration">Регистрация</SelectItem>
                        <SelectItem value="other">Другое</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="priority">Приоритет *</Label>
                    <Select value={form.priority} onValueChange={(v) => handleChange("priority", v)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Низкий</SelectItem>
                        <SelectItem value="medium">Средний</SelectItem>
                        <SelectItem value="high">Высокий</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Данные клиента</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="clientName">Наименование клиента *</Label>
                  <Input
                    id="clientName"
                    placeholder="ООО 'Компания' или ФИО"
                    value={form.clientName}
                    onChange={(e) => handleChange("clientName", e.target.value)}
                    required
                    className="mt-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="clientPhone">Телефон</Label>
                    <Input
                      id="clientPhone"
                      placeholder="+7-xxx-xxx-xx-xx"
                      value={form.clientPhone}
                      onChange={(e) => handleChange("clientPhone", e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="clientEmail">Email</Label>
                    <Input
                      id="clientEmail"
                      type="email"
                      placeholder="client@example.com"
                      value={form.clientEmail}
                      onChange={(e) => handleChange("clientEmail", e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Прикреплённый документ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="fileName">Название файла</Label>
                  <Input
                    id="fileName"
                    placeholder="Например: договор_аренды.pdf"
                    value={form.fileName}
                    onChange={(e) => handleChange("fileName", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="fileUrl">Ссылка на файл</Label>
                  <Input
                    id="fileUrl"
                    placeholder="https://drive.google.com/..."
                    value={form.fileUrl}
                    onChange={(e) => handleChange("fileUrl", e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Вставьте ссылку на файл из Google Drive, Dropbox или другого хранилища
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={createMutation.isPending} size="lg">
                <Send className="h-4 w-4 mr-2" />
                {createMutation.isPending ? "Отправка..." : "Отправить в юридический отдел"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
