"use client";

import { useState } from "react";
import { authenticatedFetch } from "@/store/authStore";
import { handleApiResponse, ApiValidationError, getFriendlyErrorMessage } from "@/lib/errors";
import { CheckCircle2, LogOut } from "lucide-react";
import { PatientForm, PatientFormData } from "@/components/PatientForm";
import type { UserProfile, Comorbidity } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface PatientProfileReviewProps {
  profile: UserProfile;
  onComplete: () => void;
  onLogout?: () => void;
  title?: string;
  description?: string;
  submitLabel?: string;
}

export function PatientProfileReview({ 
  profile, 
  onComplete,
  onLogout,
  title = "Confirme seus dados",
  description = "Por favor, revise e complete as informações abaixo para começar.",
  submitLabel = "Confirmar e Entrar"
}: PatientProfileReviewProps) {
  const patient = profile.patient;
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const initialData: PatientFormData = {
    fullName: profile.name || "",
    birthDate: profile.birth_date || "",
    state: profile.state || "",
    city: profile.city || "",
    contactPhone: patient?.contact_phone || "",
    contactEmail: patient?.contact_email || profile.email || "",
    gender: patient?.gender || "",
    height: patient?.height?.toString() || "",
    weight: patient?.weight?.toString() || "",
    comorbidities: patient?.comorbidities?.map((c: Comorbidity) => c.concept_id) || [],
    smokingStatus: patient?.smoking_status || "",
    alcoholConsumption: Array.isArray(patient?.alcohol_consumption)
      ? patient.alcohol_consumption
      : [patient?.alcohol_consumption].filter(Boolean) as string[],
  };

  const handleSubmit = async (formData: PatientFormData) => {
    setError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const requestBody = {
        name: formData.fullName,
        birth_date: formData.birthDate,
        state: formData.state.toUpperCase(),
        city: formData.city,
        contact_phone: formData.contactPhone,
        contact_email: formData.contactEmail,
        gender: formData.gender || null,
        height: formData.height ? parseFloat(formData.height) : null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        comorbidities: formData.comorbidities,
        smoking_status: formData.smokingStatus || null,
        alcohol_consumption: formData.alcoholConsumption,
      };

      const response = await authenticatedFetch(`${API_URL}/Update/`, {
        method: "PATCH",
        body: JSON.stringify(requestBody),
      });

      await handleApiResponse(
        response,
        "Erro ao atualizar perfil. Verifique os campos e tente novamente."
      );

      onComplete();
    } catch (err) {
      if (err instanceof ApiValidationError) {
        setFieldErrors(err.fieldErrors);
        setError(err.message);
      } else {
        setError(
          getFriendlyErrorMessage(
            err,
            "Erro ao atualizar perfil. Verifique sua conexão e tente novamente."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background items-center">
      <title>Revisar Perfil - Cicatrizando</title>
      <div className="w-full max-w-lg flex flex-col flex-1 relative">
        <main className="flex-1 overflow-y-auto px-6 py-8 no-scrollbar pb-32">
          <div className="mb-8 space-y-2">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold font-heading text-foreground">
                {title}
              </h1>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-muted rounded-xl active:scale-95 transition-all shrink-0"
                  title="Sair"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair</span>
                </button>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {description}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm">
              {error}
            </div>
          )}

          <PatientForm
            initialData={initialData}
            initialComorbidities={patient?.comorbidities || []}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            submitLabel={submitLabel}
            submitIcon={<CheckCircle2 className="w-5 h-5" />}
            fieldErrors={fieldErrors}
          />
        </main>
      </div>
    </div>
  );
}
