import { useRouter } from 'next/navigation';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { useUserStore } from '@/store/userStore';
import { useAuthStore } from '@/store/authStore';

/**
 * Hook to handle user logout
 * Clears auth tokens, user data, and native Google session so the user can switch accounts cleanly
 */
export const useLogout = () => {
  const router = useRouter();
  const clearUser = useUserStore((state) => state.clearUser);
  const clearTokens = useAuthStore((state) => state.clearTokens);

  const logout = () => {
    // Best-effort clear of native Google session (fire-and-forget so offline logout never blocks)
    SocialLogin.logout({ provider: 'google' }).catch(() => {});

    // Clear all stored data
    clearTokens();
    clearUser();
    
    // Navigate to login page (replace prevents Android back button returning to stale dashboard)
    router.replace('/login');
  };

  return { logout };
};
