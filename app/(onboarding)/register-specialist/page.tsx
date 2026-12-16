"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/store/userStore";
import { useAuthStore, getAuthHeaders, authenticatedFetch } from "@/store/authStore";
import { handleApiResponse, ApiValidationError, getFriendlyErrorMessage } from "@/lib/errors";
import { fetchIBGEStates, fetchIBGECities } from "@/lib/ibge";
import { ChevronLeft, CheckCircle2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPhone } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Tipos para a API do IBGE
interface IBGEState {
  id: number;
  sigla: string;
  nome: string;
}

interface IBGECity {
  id: number;
  nome: string;
}

/**
 * Request body for specialist registration
 * POST /auth/register/specialist/
 */
interface SpecialistRegistrationRequest {
  name: string;
  birth_date: string; // YYYY-MM-DD format
  state: string; // 2-letter Brazilian state code
  city: string;
  professional_id: string;
  contact_phone?: string;
  contact_email?: string;
}

export default function RegisterSpecialistPage() {
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  const setRegistrationComplete = useUserStore((state) => state.setRegistrationComplete);
  
  const [formData, setFormData] = useState({
    fullName: user?.fullName || "",
    birthDate: "",
    state: "",
    city: "",
    professionalId: "",
    professionalPhone: "",
    professionalEmail: user?.email || "",
  });

  const [states, setStates] = useState<IBGEState[]>([]);
  const [cities, setCities] = useState<IBGECity[]>([]);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [citiesError, setCitiesError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const getErrorClass = (field: string) => {
    return fieldErrors?.[field] 
      ? "border-destructive focus-visible:ring-destructive bg-destructive/5" 
      : "border-transparent";
  };

  const ErrorMsg = ({ field }: { field: string }) => {
    if (!fieldErrors?.[field]) return null;
    return <p className="text-destructive text-xs mt-1 font-medium ml-1">{fieldErrors[field][0]}</p>;
  };

  // Buscar estados ao carregar a página
  useEffect(() => {
    fetchIBGEStates().then(setStates);
  }, []);

  // Buscar cidades quando o estado muda
  useEffect(() => {
    if (formData.state) {
      setIsLoadingCities(true);
      setCitiesError(false);
      fetchIBGECities(formData.state)
        .then((data) => {
          setCities(data);
          // Se o estado mudou, reseta a cidade
          setFormData(prev => ({ ...prev, city: "" }));
        })
        .catch((err) => {
          console.error("Erro ao buscar cidades:", err);
          setCities([]);
          setCitiesError(true);
        })
        .finally(() => setIsLoadingCities(false));
    } else {
      setCities([]);
      setCitiesError(false);
    }
  }, [formData.state]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
    setFieldErrors({});
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, professionalPhone: formatPhone(e.target.value) }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      // Prepare request body matching server-wounds API
      const requestBody: SpecialistRegistrationRequest = {
        name: formData.fullName,
        birth_date: formData.birthDate, // Already in YYYY-MM-DD format from date input
        state: formData.state.toUpperCase(),
        city: formData.city,
        professional_id: formData.professionalId,
        contact_phone: formData.professionalPhone || undefined,
        contact_email: formData.professionalEmail || undefined,
      };

      // Call the specialist registration endpoint
      // POST /auth/register/specialist/
      const response = await authenticatedFetch(`${API_URL}/auth/register/specialist/`, {
        method: "POST",
        body: JSON.stringify(requestBody),
      });

      await handleApiResponse(response, 'Erro ao completar cadastro. Tente novamente.');

      // Update user state to reflect completed registration
      setRegistrationComplete(true);

      // Navigate to specialist dashboard
      router.push("/");
    } catch (err) {
      if (err instanceof ApiValidationError) {
        setFieldErrors(err.fieldErrors);
        setError(err.message);
      } else {
        setError(getFriendlyErrorMessage(err, 'Erro ao completar cadastro. Tente novamente.'));
      }
      console.error('Erro ao registrar especialista:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-[100dvh] bg-background items-center">
      <title>Cadastro de Especialista - Cicatrizando</title>
      <div className="w-full max-w-lg flex flex-col flex-1 relative">
        {/* App Bar Fixo */}
        <header className="sticky top-0 z-10 flex items-center h-16 px-4 bg-background pt-safe">
          <button 
            onClick={() => router.back()}
            className="p-2 -ml-2 rounded-full hover:bg-muted active:bg-accent text-foreground transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        </header>

        {/* Conteúdo do Formulário */}
        <main className="flex-1 overflow-y-auto px-6 py-4 no-scrollbar pb-32">
          <div className="mb-8 space-y-2">
            <h1 className="text-2xl font-bold font-heading text-foreground">
              Complete seu perfil
            </h1>
            <p className="text-sm text-muted-foreground">
              Precisamos de mais algumas informações para configurar sua conta de especialista.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm">
              {error}
            </div>
          )}

          <form id="specialist-form" onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                Nome Completo
              </Label>
              <Input 
                id="fullName" 
                name="fullName"
                placeholder="Digite seu nome completo" 
                value={formData.fullName}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                className={`bg-white dark:bg-card shadow-sm h-14 rounded-2xl px-5 ${getErrorClass('name')}`}
              />
              <ErrorMsg field="name" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthDate" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                Data de Nascimento
              </Label>
              <Input 
                id="birthDate" 
                name="birthDate"
                type="date" 
                value={formData.birthDate}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                className={`bg-white dark:bg-card shadow-sm h-14 rounded-2xl px-5 text-foreground min-h-14 ${getErrorClass('birth_date')}`}
              />
              <ErrorMsg field="birth_date" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="state" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                  Estado (UF)
                </Label>
                <div className="relative">
                  <select
                    id="state"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    required
                    disabled={isSubmitting}
                    className={`flex h-14 w-full appearance-none rounded-2xl border bg-white dark:bg-card px-5 py-2 text-base font-medium transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-sm disabled:opacity-50 ${getErrorClass('state')}`}
                  >
                    <option value="" disabled>Selecione</option>
                    {states.map((state) => (
                      <option key={state.id} value={state.sigla}>
                        {state.sigla}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                <ErrorMsg field="state" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="city" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                  Cidade
                </Label>
                {citiesError ? (
                  <>
                    <Input
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Digite sua cidade"
                      required
                      disabled={isSubmitting}
                      className={`bg-white dark:bg-card shadow-sm h-14 rounded-2xl px-5 ${getErrorClass('city')}`}
                    />
                    <p className="text-[10px] text-amber-600 ml-1">Lista do IBGE indisponível. Digite o nome da cidade.</p>
                  </>
                ) : (
                  <div className="relative">
                    <select
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      required
                      disabled={!formData.state || isLoadingCities || isSubmitting}
                      className={`flex h-14 w-full appearance-none rounded-2xl border bg-white dark:bg-card px-5 py-2 text-base font-medium transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-sm disabled:opacity-50 ${getErrorClass('city')}`}
                    >
                      <option value="" disabled>
                        {isLoadingCities ? "Carregando..." : "Selecione"}
                      </option>
                      {cities.map((city) => (
                        <option key={city.id} value={city.nome}>
                          {city.nome}
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                      {isLoadingCities ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </div>
                )}
                <ErrorMsg field="city" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="professionalId" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                Registro Profissional (COREN/CRM)
              </Label>
              <Input 
                id="professionalId" 
                name="professionalId"
                placeholder="Ex: COREN-SP 123456" 
                value={formData.professionalId}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                className={`bg-white dark:bg-card shadow-sm h-14 rounded-2xl px-5 ${getErrorClass('professional_id')}`}
              />
              <ErrorMsg field="professional_id" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="professionalPhone" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                Telefone Profissional
              </Label>
              <Input 
                id="professionalPhone" 
                name="professionalPhone"
                type="tel"
                placeholder="(00) 00000-0000" 
                value={formData.professionalPhone}
                onChange={handlePhoneChange}
                maxLength={15}
                disabled={isSubmitting}
                className={`bg-white dark:bg-card shadow-sm h-14 rounded-2xl px-5 ${getErrorClass('contact_phone')}`}
              />
              <ErrorMsg field="contact_phone" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="professionalEmail" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold ml-1">
                E-mail Profissional
              </Label>
              <Input 
                id="professionalEmail" 
                name="professionalEmail"
                type="email"
                placeholder="email@exemplo.com" 
                value={formData.professionalEmail}
                onChange={handleChange}
                disabled={isSubmitting}
                className={`bg-white dark:bg-card shadow-sm h-14 rounded-2xl px-5 ${getErrorClass('contact_email')}`}
              />
              <ErrorMsg field="contact_email" />
            </div>
          </form>
        </main>

        {/* Footer fixo para o botão principal */}
        <footer className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background via-background to-transparent pb-[calc(env(safe-area-inset-bottom)+24px)] pt-12 pointer-events-none">
          <button
            type="submit"
            form="specialist-form"
            disabled={isSubmitting}
            className="w-full h-14 flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold text-base rounded-2xl active:scale-[0.98] transition-transform shadow-md pointer-events-auto disabled:opacity-50 disabled:active:scale-100"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
            {isSubmitting ? "Salvando..." : "Concluir"}
          </button>
        </footer>
      </div>
    </div>
  );
}
