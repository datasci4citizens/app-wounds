import { authenticatedFetch } from "@/store/authStore";
import { handleApiResponse } from "@/lib/errors";
import type { Wound, Observation } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type { Wound, Observation };

export const fetchWounds = async (patientId?: number): Promise<Wound[]> => {
  const url = patientId
    ? `${API_URL}/wounds/?patient_id=${patientId}`
    : `${API_URL}/wounds/`;

  const response = await authenticatedFetch(url);
  await handleApiResponse(response, "Não foi possível carregar as feridas.");
  return response.json();
};

export const fetchObservations = async (woundId: number): Promise<Observation[]> => {
  const response = await authenticatedFetch(`${API_URL}/wounds/${woundId}/observations/`);
  await handleApiResponse(response, "Não foi possível carregar as observações.");
  return response.json();
};

export const createWound = async (data: Partial<Wound>): Promise<Wound> => {
  const response = await authenticatedFetch(`${API_URL}/wounds/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  await handleApiResponse(response, "Não foi possível cadastrar a ferida. Verifique os dados e tente novamente.");
  return response.json();
};

export const createObservation = async (woundId: number, data: FormData): Promise<Observation> => {
  const response = await authenticatedFetch(`${API_URL}/wounds/${woundId}/observations/`, {
    method: "POST",
    body: data,
    // Note: When body is FormData, browser automatically sets multipart/form-data and boundary.
    // authenticatedFetch needs to NOT set Content-Type to application/json in this case.
  });

  await handleApiResponse(response, "Não foi possível salvar a observação. Verifique os dados e tente novamente.");
  return response.json();
};
