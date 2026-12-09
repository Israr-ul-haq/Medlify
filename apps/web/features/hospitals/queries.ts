"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { managedProfile, saveManagedProfile } from "./profile-actions";
import { managedHospitals, saveManagedHospital } from "./registry-actions";
import { initialHospitals, type Hospital } from "./model";

export type AccountProfile = {
  name: string;
  email: string;
  timezone: string;
};

export const initialAdmin: AccountProfile = {
  name: "Medlify Administrator",
  email: "admin@medlify.example",
  timezone: "Asia/Karachi",
};

const hospitalsKey = ["platform", "hospitals"] as const;

export function useHospitals() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: hospitalsKey,
    queryFn: async () => {
      const result = await managedHospitals();
      if ("error" in result) throw new Error(result.error);
      return result.hospitals;
    },
    placeholderData: initialHospitals,
  });
  const mutation = useMutation({
    scope: { id: "hospital-writes" },
    mutationFn: async ({ hospital, create }: { hospital: Hospital; create: boolean }) => {
      const result = await saveManagedHospital(hospital, create);
      if ("error" in result) throw new Error(result.error);
      return result.hospital;
    },
    onSuccess: (hospital) => {
      client.setQueryData<Hospital[]>(hospitalsKey, (records) => {
        const current = records ?? initialHospitals;
        return current.some(({ id }) => id === hospital.id)
          ? current.map((item) => item.id === hospital.id ? hospital : item)
          : [...current, hospital];
      });
      return client.invalidateQueries({ queryKey: hospitalsKey });
    },
  });
  return { query, mutation };
}

export function useAccountProfile(accountId: string, defaults: AccountProfile, enabled = true) {
  const superAdmin = accountId === "super-admin";
  const storageKey = `medlify-account-profile-v1:${accountId}`;
  const profileKey = ["account", accountId, "profile"] as const;
  const client = useQueryClient();
  const query = useQuery({
    queryKey: profileKey,
    enabled,
    placeholderData: defaults,
    queryFn: async () => {
      if (superAdmin) {
        const result = await managedProfile();
        if ("error" in result) throw new Error(result.error);
        return result.profile;
      }
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) as AccountProfile : defaults;
    },
  });
  const mutation = useMutation({
    scope: { id: storageKey },
    mutationFn: async (profile: AccountProfile) => {
      if (superAdmin) {
        const result = await saveManagedProfile(profile);
        if ("error" in result) throw new Error(result.error);
        return result.profile;
      }
      localStorage.setItem(storageKey, JSON.stringify(profile));
      return profile;
    },
    onSuccess: (profile) => client.setQueryData(profileKey, profile),
  });
  return { query, mutation };
}
