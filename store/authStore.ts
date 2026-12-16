import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Capacitor } from '@capacitor/core';
import { createAppStorage } from '@/lib/storage';

const IS_NGROK = process.env.NEXT_PUBLIC_API_URL?.includes('ngrok') ?? false;

interface AuthTokens {
  access: string;
  refresh: string;
}

interface AuthState {
  tokens: AuthTokens | null;
  setTokens: (tokens: AuthTokens | null) => void;
  clearTokens: () => void;
  getAccessToken: () => string | null;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      tokens: null,
      setTokens: (tokens) => set({ tokens }),
      clearTokens: () => set({ tokens: null }),
      getAccessToken: () => get().tokens?.access ?? null,
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(createAppStorage),
    }
  )
);

/**
 * Helper function to get authorization headers for API calls
 */
export const getAuthHeaders = (): HeadersInit => {
  const token = useAuthStore.getState().getAccessToken();
  const baseHeaders: HeadersInit = {
    ...(IS_NGROK && { 'ngrok-skip-browser-warning': 'true' }),
  };

  if (!token) {
    return baseHeaders;
  }
  return {
    ...baseHeaders,
    'Authorization': `Bearer ${token}`,
  };
};

type RefreshResult =
  | { status: 'ok'; accessToken: string }
  | { status: 'invalid' }
  | { status: 'network_error'; error: unknown };

let inFlightRefresh: Promise<RefreshResult> | null = null;

/**
 * Helper function to refresh the access token using the refresh token.
 * Coalesces concurrent refresh calls and distinguishes network failures from invalid tokens.
 */
const performRefreshAccessToken = async (): Promise<RefreshResult> => {
  const { tokens, setTokens, clearTokens } = useAuthStore.getState();

  if (!tokens?.refresh) {
    clearTokens();
    return { status: 'invalid' };
  }

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/token/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(IS_NGROK && { 'ngrok-skip-browser-warning': 'true' }),
      },
      body: JSON.stringify({ refresh: tokens.refresh }),
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 400) {
        clearTokens();
        return { status: 'invalid' };
      }
      return {
        status: 'network_error',
        error: new Error('O servidor encontrou um erro interno. Tente novamente em instantes.'),
      };
    }

    const data = await response.json();
    setTokens({
      access: data.access,
      refresh: tokens.refresh,
    });

    return { status: 'ok', accessToken: data.access };
  } catch (error) {
    // Do not clear tokens on transient network/offline errors so the user can retry without being logged out
    console.error('Error refreshing token:', error);
    return { status: 'network_error', error };
  }
};

export const refreshAccessToken = async (): Promise<string | null> => {
  if (!inFlightRefresh) {
    inFlightRefresh = performRefreshAccessToken().finally(() => {
      inFlightRefresh = null;
    });
  }
  const result = await inFlightRefresh;
  return result.status === 'ok' ? result.accessToken : null;
};

/**
 * A wrapper around fetch that automatically handles token refresh on 401 errors
 */
export const authenticatedFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> => {
  const authHeaders = getAuthHeaders();
  const headers: Record<string, string> = {
    ...(authHeaders as Record<string, string>),
    ...(init?.headers as Record<string, string> || {}),
  };

  // Automatically add Content-Type: application/json if NOT FormData
  if (!(init?.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  // First attempt
  let response = await fetch(input, {
    ...init,
    headers,
  });

  // If unauthorized, try to refresh token and retry once
  if (response.status === 401) {
    if (!inFlightRefresh) {
      inFlightRefresh = performRefreshAccessToken().finally(() => {
        inFlightRefresh = null;
      });
    }
    const refreshResult = await inFlightRefresh;

    if (refreshResult.status === 'network_error') {
      // Preserve tokens and propagate the network error so the UI shows a retryable message
      throw refreshResult.error instanceof Error
        ? refreshResult.error
        : new TypeError('Failed to fetch');
    }

    if (refreshResult.status === 'ok') {
      // Get fresh auth headers with new token
      const freshAuthHeaders = getAuthHeaders();
      const freshHeaders = {
        ...headers,
        ...(freshAuthHeaders as Record<string, string>),
      };

      // Retry with new token
      response = await fetch(input, {
        ...init,
        headers: freshHeaders,
      });
    }

    // If still 401 after refresh attempt (or refresh token is invalid), clear tokens and redirect to login
    if (response.status === 401 && typeof window !== 'undefined') {
      console.warn('Unauthorized access detected, redirecting to login...');
      useAuthStore.getState().clearTokens();
      window.location.href = Capacitor.isNativePlatform() ? '/login.html' : '/login';
    }
  }

  return response;
};
