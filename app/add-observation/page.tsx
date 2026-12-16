"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createObservation } from "@/lib/api";
import { toast } from "@/components/Toast";
import { ApiValidationError, getFriendlyErrorMessage } from "@/lib/errors";
import { useUserStore } from "@/store/userStore";
import { ChevronLeft, Loader2 } from "lucide-react";
import { ObservationForm } from "@/components/ObservationForm";

function AddObservationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const woundId = searchParams.get("woundId");
  const { user } = useUserStore();
  const [isUserHydrated, setIsUserHydrated] = useState(false);

  useEffect(() => {
    if (useUserStore.persist.hasHydrated()) {
      setIsUserHydrated(true);
      return;
    }
    return useUserStore.persist.onFinishHydration(() => setIsUserHydrated(true));
  }, []);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (formData: FormData) => {
    if (!woundId) return;
    setError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await createObservation(parseInt(woundId), formData);
      toast("Observação registrada com sucesso!");
      router.back();
    } catch (err) {
      if (err instanceof ApiValidationError) {
        setFieldErrors(err.fieldErrors);
        setError(err.message);
      } else {
        setError(getFriendlyErrorMessage(err, "Erro ao salvar observação. Tente novamente."));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isUserHydrated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!woundId || isNaN(parseInt(woundId))) {
    return (
      <div className="w-full max-w-lg flex flex-col flex-1 relative">
        <header className="sticky top-0 z-10 flex items-center h-16 px-4 bg-background border-b border-border pt-safe">
          <button
            onClick={() => router.back()}
            className="p-2 -ml-2 rounded-full hover:bg-muted active:bg-accent text-foreground transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="ml-2 font-bold text-foreground">Registrar Evolução</h2>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center space-y-4">
          <p className="font-bold text-foreground">Ferida não identificada</p>
          <p className="text-sm text-muted-foreground">
            Não foi possível identificar a ferida para registrar a evolução. Volte e selecione uma ferida novamente.
          </p>
          <button
            onClick={() => router.back()}
            className="px-5 py-2 bg-primary text-primary-foreground text-sm font-bold rounded-xl active:scale-95 transition-transform"
          >
            Voltar
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg flex flex-col flex-1 relative">
      <header className="sticky top-0 z-10 flex items-center h-16 px-4 bg-background pt-safe">
        <button 
          onClick={() => router.back()}
          className="p-2 -ml-2 rounded-full hover:bg-muted active:bg-accent text-foreground transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="ml-2 font-bold text-foreground">Registrar Evolução</h2>
      </header>

      <main className="flex-1 px-6 py-4 no-scrollbar pb-10">
        <div className="mb-8 space-y-2">
          <h1 className="text-2xl font-bold font-heading text-foreground">
            Como está a ferida?
          </h1>
          <p className="text-sm text-muted-foreground">
            Descreva o estado atual para acompanhar a cicatrização.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm">
            {error}
          </div>
        )}

        <ObservationForm
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          authorRole={user?.role || null}
          fieldErrors={fieldErrors}
        />
      </main>
    </div>
  );
}

export default function AddObservationPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background items-center">
      <title>Nova Observação - Cicatrizando</title>
      <Suspense fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }>
        <AddObservationContent />
      </Suspense>
    </div>
  );
}