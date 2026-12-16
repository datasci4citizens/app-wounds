"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/features/auth/useLogout";
import { AlertTriangle, Loader2 } from "lucide-react";
import { SpecialistDashboard } from "@/components/SpecialistDashboard";
import { PatientDashboard } from "@/components/PatientDashboard";
import { PatientProfileReview } from "@/components/PatientProfileReview";
import { useDashboardData } from "@/hooks/useDashboardData";

export default function AppHome() {
  const router = useRouter();
  const tokens = useAuthStore((state) => state.tokens);
  const { logout } = useLogout();
  const { profile, patients, isLoading, error, refresh } = useDashboardData();

  // Wait for Zustand hydration (tokens may be null during SSR/hydration)
  if (!tokens) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>
        <h1 className="text-xl font-bold font-heading text-foreground mb-2">
          Não foi possível carregar
        </h1>
        <p className="text-sm text-muted-foreground mb-6 max-w-xs">{error}</p>
        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
          <button
            onClick={refresh}
            className="flex-1 px-4 py-3 bg-primary text-primary-foreground rounded-xl font-bold active:scale-95 transition-transform"
          >
            Tentar novamente
          </button>
          <button
            onClick={logout}
            className="flex-1 px-4 py-3 bg-muted text-foreground rounded-xl font-bold active:scale-95 transition-transform"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  // Smart Registration Flow for Patients
  if (profile.role === "patient" && !profile.registration_complete) {
    return (
      <PatientProfileReview
        profile={profile}
        title="Complete seu Cadastro"
        description="Por favor, revise e complete as informações abaixo para começar a usar o aplicativo."
        submitLabel="Confirmar e Entrar"
        onComplete={refresh}
        onLogout={logout}
      />
    );
  }

  // Incomplete specialist onboarding or role not selected yet
  if (!profile.role) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
        <h1 className="text-2xl font-bold text-primary mb-2">Complete seu Cadastro</h1>
        <p className="text-muted-foreground mb-6 max-w-xs">
          Seu perfil ainda não foi configurado. Selecione seu tipo de conta para continuar.
        </p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => router.push("/role-selection")}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold active:scale-95 transition-transform"
          >
            Continuar Cadastro
          </button>
          <button
            onClick={logout}
            className="px-6 py-3 bg-muted text-foreground rounded-xl font-bold active:scale-95 transition-transform"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  if (profile.role === "specialist" && !profile.registration_complete) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
        <h1 className="text-2xl font-bold text-primary mb-2">Finalize seu Cadastro</h1>
        <p className="text-muted-foreground mb-6 max-w-xs">
          Precisamos completar seus dados profissionais antes de liberar o painel de especialista.
        </p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => router.push("/register-specialist")}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold active:scale-95 transition-transform"
          >
            Completar Cadastro
          </button>
          <button
            onClick={logout}
            className="px-6 py-3 bg-muted text-foreground rounded-xl font-bold active:scale-95 transition-transform"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  // Role Dispatcher
  if (profile.role === "specialist" && profile.registration_complete) {
    return <SpecialistDashboard profile={profile} patients={patients} />;
  }

  if (profile.role === "patient" && profile.registration_complete) {
    return <PatientDashboard profile={profile} />;
  }

  // Fallback
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center">
      <h1 className="text-2xl font-bold text-primary mb-2 text-center">Aguardando Aprovação</h1>
      <p className="text-muted-foreground mb-6">
        Sua conta está em análise ou aguardando vinculação por um especialista.
      </p>
      <button
        onClick={logout}
        className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold"
      >
        Voltar para Login
      </button>
    </div>
  );
}
