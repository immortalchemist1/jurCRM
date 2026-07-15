import { useState } from "react";
import { useListUsers, useCreateUser, useDeleteUser } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppLayout as Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { UserRound, Trash2, Plus, Users } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function LawyersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: users, isLoading } = useListUsers();
  const createMutation = useCreateUser();
  const deleteMutation = useDeleteUser();

  const lawyers = users?.filter(u => u.role === "lawyer") || [];

  const [form, setForm] = useState({ name: "", email: "" });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(
      { data: { name: form.name, email: form.email, role: "lawyer" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/users"] });
          setForm({ name: "", email: "" });
          toast({ title: "Юрист добавлен", description: `${form.name} добавлен в систему.` });
        },
        onError: (err: Error & { data?: { error?: string } }) => {
          toast({ title: "Ошибка", description: err?.data?.error || "Не удалось добавить юриста.", variant: "destructive" });
        },
      }
    );
  };

  const handleDelete = (id: number, name: string) => {
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/users"] });
          toast({ title: "Юрист удалён", description: `${name} удалён из системы.` });
        },
        onError: () => {
          toast({ title: "Ошибка", description: "Не удалось удалить юриста.", variant: "destructive" });
        },
      }
    );
  };

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Управление юристами</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Добавляйте и удаляйте юристов в системе</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Добавить юриста
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <Label htmlFor="name">ФИО юриста *</Label>
                <Input
                  id="name"
                  placeholder="Иванов Иван Иванович"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="ivanov@company.ru"
                  value={form.email}
                  onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                  className="mt-1"
                />
              </div>
              <Button type="submit" disabled={createMutation.isPending} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                {createMutation.isPending ? "Добавление..." : "Добавить юриста"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              Юристы в системе ({lawyers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground text-sm">Загрузка...</p>
            ) : lawyers.length === 0 ? (
              <p className="text-muted-foreground text-sm">Юристов пока нет</p>
            ) : (
              <div className="space-y-2">
                {lawyers.map(lawyer => (
                  <div key={lawyer.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-100 p-1.5 rounded-full">
                        <UserRound className="h-4 w-4 text-blue-700" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{lawyer.name}</p>
                        <p className="text-xs text-muted-foreground">{lawyer.email}</p>
                      </div>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Удалить юриста?</AlertDialogTitle>
                          <AlertDialogDescription>
                            {lawyer.name} будет удалён из системы. Заявки, назначенные ему, останутся в базе.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Отмена</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(lawyer.id, lawyer.name)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Удалить
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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
