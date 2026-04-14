import { useEffect } from "react";
import { useLocation } from "wouter";
import { useListUsers, useLoginUser } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, UserRound, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { user, login } = useAuth();
  const { data: users, isLoading } = useListUsers();
  const loginMutation = useLoginUser();

  useEffect(() => {
    if (user) {
      setLocation(user.role === "secretary" ? "/requests/new" : "/dashboard");
    }
  }, [user, setLocation]);

  const handleLogin = (userId: number) => {
    loginMutation.mutate(
      { data: { userId } },
      {
        onSuccess: (userData) => {
          login(userData);
          setLocation(userData.role === "secretary" ? "/requests/new" : "/dashboard");
        },
      }
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="bg-primary text-primary-foreground p-3 rounded-lg shadow-sm">
            <Briefcase className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">ЮрCRM</h1>
          <p className="text-slate-500 max-w-md">
            Система управления юридическими заявками. Выберите пользователя для входа.
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="border-slate-200">
                <CardHeader className="pb-3">
                  <Skeleton className="h-5 w-1/2 mb-1" />
                  <Skeleton className="h-4 w-1/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-9 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {users?.map((u) => (
              <Card 
                key={u.id} 
                className="border-slate-200 hover:border-slate-300 transition-all duration-200 hover:shadow-md cursor-pointer group"
                onClick={() => handleLogin(u.id)}
              >
                <CardHeader className="pb-3 flex flex-row items-center gap-4">
                  <div className={`p-2 rounded-full ${u.role === 'lawyer' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-medium">{u.name}</CardTitle>
                    <CardDescription className="font-medium text-slate-500">
                      {ROLE_LABELS[u.role] || u.role}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-between group-hover:bg-slate-100 group-hover:text-slate-900"
                    disabled={loginMutation.isPending}
                  >
                    Войти как {u.name.split(' ')[0]}
                    <ArrowRight className="h-4 w-4 ml-2 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
