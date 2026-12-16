export class ApiValidationError extends Error {
  public fieldErrors: Record<string, string[]>;

  constructor(
    fieldErrors: Record<string, string[]>,
    message: string = "Por favor, corrija os erros nos campos destacados."
  ) {
    super(message);
    this.name = "ApiValidationError";
    this.fieldErrors = fieldErrors;
  }
}

export class ApiError extends Error {
  public status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Mapeia mensagens conhecidas em inglês retornadas pelo backend (server-wounds / DRF)
 * para mensagens claras em português para o usuário final.
 */
const BACKEND_ERROR_TRANSLATIONS: Record<string, string> = {
  "This email is not pre-registered.":
    "Este e-mail não está pré-cadastrado. Solicite acesso ao administrador ou ao seu especialista.",
  "This email is associated with multiple accounts.":
    "Este e-mail está associado a múltiplas contas. Entre em contato com o suporte.",
  "Patient accounts cannot register as specialists.":
    "Contas de paciente não podem se cadastrar como especialista.",
  "This user is already registered as a specialist.":
    "Este e-mail já está cadastrado como especialista.",
  "Only specialists can register new wounds.":
    "Apenas especialistas podem cadastrar novas feridas.",
  "Specialist does not exist":
    "Perfil de especialista não encontrado.",
  "Patient not found or not assigned to this specialist":
    "Paciente não encontrado ou não vinculado à sua conta.",
  "Patient profile not found":
    "Perfil de paciente não encontrado.",
  "Access denied: Not a patient":
    "Acesso negado: esta conta não está cadastrada como paciente.",
  "Authentication credentials were not provided.":
    "Sessão expirada. Faça login novamente.",
  "Given token not valid for any token type":
    "Sessão expirada. Faça login novamente.",
  "Not found.":
    "Registro não encontrado.",
  "No Wound matches the given query.":
    "Ferida não encontrada.",
  // Mensagens padrão de validação de campo do Django REST Framework
  "This field may not be blank.":
    "Este campo não pode ficar em branco.",
  "This field is required.":
    "Este campo é obrigatório.",
  "This field may not be null.":
    "Este campo é obrigatório.",
  "Enter a valid email address.":
    "Informe um endereço de e-mail válido.",
  "Date has wrong format. Use one of these formats instead: YYYY-MM-DD.":
    "Formato de data inválido. Selecione uma data válida.",
  "A valid integer is required.":
    "Informe um número inteiro válido.",
  "A valid number is required.":
    "Informe um número válido.",
};

export function translateBackendMessage(message: string): string {
  const trimmed = message.trim();
  if (BACKEND_ERROR_TRANSLATIONS[trimmed]) {
    return BACKEND_ERROR_TRANSLATIONS[trimmed];
  }
  if (/^No .+ matches the given query\.$/i.test(trimmed)) {
    return "Registro não encontrado.";
  }
  const maxCharsMatch = trimmed.match(/^Ensure this field has no more than (\d+) characters\.$/i);
  if (maxCharsMatch) {
    return `Este campo deve ter no máximo ${maxCharsMatch[1]} caracteres.`;
  }
  const minValMatch = trimmed.match(/^Ensure this value is greater than or equal to (.+)\.$/i);
  if (minValMatch) {
    return `O valor deve ser maior ou igual a ${minValMatch[1]}.`;
  }
  const maxValMatch = trimmed.match(/^Ensure this value is less than or equal to (.+)\.$/i);
  if (maxValMatch) {
    return `O valor deve ser menor ou igual a ${maxValMatch[1]}.`;
  }
  const invalidChoiceMatch = trimmed.match(/^"(.+)" is not a valid choice\.$/i);
  if (invalidChoiceMatch) {
    return "Opção selecionada inválida.";
  }
  return trimmed;
}

function getStatusFallbackMessage(status: number, fallbackMessage: string): string {
  switch (status) {
    case 401:
      return "Sessão expirada. Faça login novamente.";
    case 403:
      return "Você não tem permissão para realizar esta ação.";
    case 404:
      return "Recurso não encontrado.";
    case 408:
      return "A requisição demorou muito para responder. Tente novamente.";
    case 409:
      return "Conflito nos dados enviados. Verifique as informações e tente novamente.";
    case 413:
      return "A imagem enviada é muito grande. Tente escolher ou tirar uma foto menor.";
    case 429:
      return "Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.";
    case 504:
      return "O servidor demorou muito para responder. Tente novamente em instantes.";
    default:
      if (status >= 500) {
        return "O servidor encontrou um erro interno. Tente novamente em instantes.";
      }
      return fallbackMessage;
  }
}

/**
 * Converte qualquer erro (incluindo erros de rede como TypeError: Failed to fetch)
 * em uma mensagem amigável em português para exibição na UI.
 */
export function getFriendlyErrorMessage(
  err: unknown,
  fallbackMessage: string = "Ocorreu um erro inesperado. Tente novamente."
): string {
  if (err instanceof ApiValidationError) {
    return err.message;
  }

  if (err instanceof ApiError) {
    return err.message;
  }

  if (err instanceof Error) {
    const msg = err.message || "";
    const lower = msg.toLowerCase();

    if (
      err.name === "TypeError" &&
      (lower.includes("failed to fetch") ||
        lower.includes("networkerror") ||
        lower.includes("load failed") ||
        lower.includes("network request failed"))
    ) {
      return "Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.";
    }

    if (err.name === "AbortError") {
      return "A requisição demorou muito para responder. Tente novamente.";
    }

    if (msg) {
      return translateBackendMessage(msg);
    }
  }

  return fallbackMessage;
}

/**
 * Utilitário para checar respostas HTTP e extrair erros de validação ou mensagens da API (DRF).
 * Lança um ApiValidationError com os campos correspondentes ou um ApiError com mensagem em português.
 *
 * @param response Resposta nativa do fetch()
 * @param fallbackMessage Mensagem padrão de erro genérico
 */
export async function handleApiResponse(
  response: Response,
  fallbackMessage: string = "Ocorreu um erro inesperado."
) {
  if (response.ok) {
    return response;
  }

  const statusFallback = getStatusFallbackMessage(response.status, fallbackMessage);

  // Para erros 5xx, não exibir stack traces ou texto cru do servidor/proxy
  if (response.status >= 500) {
    throw new ApiError(statusFallback, response.status);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let errorData: any = null;
  try {
    const text = await response.text();
    if (text) {
      try {
        errorData = JSON.parse(text);
      } catch {
        // Resposta em texto puro (ex: HTML de 502/503 do proxy ou texto simples)
        if (!text.trim().startsWith("<") && text.length < 200) {
          throw new ApiError(translateBackendMessage(text), response.status);
        }
        throw new ApiError(statusFallback, response.status);
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(statusFallback, response.status);
  }

  // Algumas views do backend retornam string JSON simples, ex: Response("Specialist does not exist", status=404)
  if (typeof errorData === "string" && errorData.trim()) {
    throw new ApiError(translateBackendMessage(errorData), response.status);
  }

  if (errorData && typeof errorData === "object") {
    // Mensagens globais no JSON (detail ou error em qualquer status HTTP)
    if (typeof errorData.detail === "string" && errorData.detail.trim()) {
      throw new ApiError(translateBackendMessage(errorData.detail), response.status);
    }
    if (typeof errorData.error === "string" && errorData.error.trim()) {
      throw new ApiError(translateBackendMessage(errorData.error), response.status);
    }

    // Se o erro é 400 (Bad Request) e o corpo é um dicionário de erros de validação do DRF
    if (response.status === 400) {
      if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
        const joined = errorData.non_field_errors
          .map((m: unknown) => translateBackendMessage(String(m)))
          .join(", ");
        throw new ApiError(joined, response.status);
      }

      const fieldErrors: Record<string, string[]> = {};
      for (const [key, val] of Object.entries(errorData)) {
        if (Array.isArray(val)) {
          fieldErrors[key] = val.map((m) => translateBackendMessage(String(m)));
        } else if (typeof val === "string") {
          fieldErrors[key] = [translateBackendMessage(val)];
        }
      }

      if (Object.keys(fieldErrors).length > 0) {
        throw new ApiValidationError(fieldErrors);
      }
    }
  }

  throw new ApiError(statusFallback, response.status);
}
