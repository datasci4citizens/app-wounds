"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, authenticatedFetch } from "@/store/authStore";
import { useUserStore } from "@/store/userStore";
import { handleApiResponse, getFriendlyErrorMessage } from "@/lib/errors";
import { mapApiRoleToStoreRole } from "@/lib/types";
import type { UserProfile, Patient } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface DashboardData {
  profile: UserProfile | null;
  patients: Patient[];
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useDashboardData(): DashboardData {
  const router = useRouter();
  const tokens = useAuthStore((state) => state.tokens);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Wait for Zustand async hydration (critical on Android/iOS Capacitor Preferences)
  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setIsHydrated(true);
      return;
    }
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      setIsHydrated(true);
    });
    return unsub;
  }, []);

  // Fetch profile + patients
  useEffect(() => {
    if (!isHydrated) return;

    if (!tokens?.access) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await authenticatedFetch(`${API_URL}/auth/me/`, {
          method: "GET",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        await handleApiResponse(response, "Não foi possível carregar seu perfil.");

        const profileData: UserProfile = await response.json();
        if (cancelled) return;

        // Keep userStore synced with server truth (prevents stale/missing role in ObservationForm)
        useUserStore.getState().setUser({
          email: profileData.email,
          fullName: profileData.name || profileData.email,
          role: mapApiRoleToStoreRole(profileData.role),
          registrationComplete: profileData.registration_complete,
        });

        if (profileData.role === 'specialist' && profileData.registration_complete) {
          const patientsRes = await authenticatedFetch(`${API_URL}/specialist/patients/`);
          await handleApiResponse(patientsRes, "Não foi possível carregar a lista de pacientes.");
          if (cancelled) return;
          const patientsData = await patientsRes.json();
          setPatients(patientsData);
          setProfile(profileData);
        } else if (profileData.role === 'patient') {
          const patientRes = await authenticatedFetch(`${API_URL}/patient/me/`);
          if (patientRes.ok && !cancelled) {
            const patientData = await patientRes.json();
            setProfile({ ...profileData, patient: patientData });
          } else if (patientRes.status === 404 && !profileData.registration_complete) {
            setProfile(profileData);
          } else {
            await handleApiResponse(patientRes, "Não foi possível carregar os dados do paciente.");
          }
        } else {
          setProfile(profileData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            getFriendlyErrorMessage(
              err,
              "Não foi possível carregar os dados. Verifique sua conexão e tente novamente."
            )
          );
          console.error("Error fetching data:", err);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchData();

    return () => { cancelled = true; };
  }, [router, tokens, isHydrated, refreshKey]);

  return {
    profile,
    patients,
    isLoading,
    error,
    refresh: () => setRefreshKey(k => k + 1),
  };
}
