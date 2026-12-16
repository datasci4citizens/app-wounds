import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { useUserStore, UserRole, isSpecialist } from '@/store/userStore';
import { useAuthStore } from '@/store/authStore';
import { handleApiResponse, getFriendlyErrorMessage } from '@/lib/errors';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!;
const OAUTH_REDIRECT_URI = process.env.NEXT_PUBLIC_OAUTH_REDIRECT_URI;

interface BackendLoginResponse {
  access: string;
  refresh: string;
  email: string;
  full_name: string;
  registration_complete: boolean;
  role: string | null;
}

const mapRoleDisplayToCode = (roleDisplay: string | null): UserRole => {
  if (roleDisplay === 'specialist') return 'Pr';
  if (roleDisplay === 'patient') return 'Pa';
  return null;
};

const isUserCancelledError = (error: unknown): boolean => {
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    msg.includes('cancel') ||
    msg.includes('popup_closed') ||
    msg.includes('user_cancelled') ||
    msg.includes('12501') // Google Sign-In Android cancellation code
  );
};

export const useGoogleLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const setUser = useUserStore((state) => state.setUser);
  const setTokens = useAuthStore((state) => state.setTokens);

  useEffect(() => {
    SocialLogin.initialize({
      google: {
        webClientId: GOOGLE_CLIENT_ID,
        mode: 'offline', // Returns serverAuthCode for backend exchange
      },
    })
      .then(() => setIsInitialized(true))
      .catch((initError) => {
        console.error('Failed to initialize SocialLogin:', initError);
        setError('Não foi possível inicializar o login com Google. Recarregue a página ou tente novamente.');
      });
  }, []);

  const exchangeAuthCode = useCallback(async (authCode: string): Promise<BackendLoginResponse> => {
    // For mobile platforms (Android/iOS), the redirect_uri must be an empty string
    // For web, it typically uses the origin or 'postmessage' (default in backend)
    const isNative = Capacitor.isNativePlatform();
    const payload: Record<string, string> = { auth_code: authCode };
    if (isNative) {
      payload.redirect_uri = '';
    } else if (OAUTH_REDIRECT_URI) {
      payload.redirect_uri = OAUTH_REDIRECT_URI;
    } else {
      // Fallback for local development — derive from current origin
      payload.redirect_uri = `${window.location.origin}/login`;
    }

    const response = await fetch(`${API_URL}/auth/google/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(API_URL?.includes('ngrok') && { 'ngrok-skip-browser-warning': 'true' }),
      },
      body: JSON.stringify(payload),
    });

    await handleApiResponse(response, `Erro ao autenticar com Google (${response.status}). Tente novamente.`);

    return response.json();
  }, []);

  const handleLoginSuccess = useCallback((data: BackendLoginResponse) => {
    setTokens({ access: data.access, refresh: data.refresh });

    const role = mapRoleDisplayToCode(data.role);
    setUser({
      email: data.email,
      fullName: data.full_name,
      role,
      registrationComplete: data.registration_complete,
    });

    if (!data.registration_complete) {
      if (!role) router.push('/role-selection');
      else if (isSpecialist(role)) router.push('/register-specialist');
      else router.push('/');
    } else {
      router.push('/');
    }
  }, [router, setTokens, setUser]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const { result } = await SocialLogin.login({
        provider: 'google',
        options: { scopes: ['email', 'profile'] },
      });

      if (result.responseType !== 'offline' || !result.serverAuthCode) {
        throw new Error('Não foi possível obter a autorização do Google. Tente novamente.');
      }

      const data = await exchangeAuthCode(result.serverAuthCode);
      handleLoginSuccess(data);
    } catch (err) {
      console.error('Google login error:', err);
      if (!isUserCancelledError(err)) {
        setError(
          getFriendlyErrorMessage(
            err,
            'Não foi possível entrar com sua conta Google. Tente novamente.'
          )
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [exchangeAuthCode, handleLoginSuccess]);

  return { signInWithGoogle, isLoading, isInitialized, error, clearError: () => setError(null) };
};
