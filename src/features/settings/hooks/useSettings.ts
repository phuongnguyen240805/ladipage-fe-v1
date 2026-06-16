import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  IntegrationsSettingsDto,
  WorkspaceSettingsDto,
} from "@liora/api-types";
import { useAuthQueryEnabled } from "@/features/auth/hooks/useAuthQueryEnabled";
import { settingsApi } from "@/lib/api/endpoints/settings.api";
import { queryKeys } from "@/lib/api/query-keys";

export function useWorkspaceSettings() {
  const enabled = useAuthQueryEnabled();
  return useQuery({
    queryKey: queryKeys.settings.workspace,
    queryFn: () => settingsApi.getWorkspace(),
    enabled,
  });
}

export function useIntegrationsSettings() {
  const enabled = useAuthQueryEnabled();
  return useQuery({
    queryKey: queryKeys.settings.integrations,
    queryFn: () => settingsApi.getIntegrations(),
    enabled,
  });
}

export function useUpdateWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WorkspaceSettingsDto) =>
      settingsApi.updateWorkspace(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.settings.workspace,
      });
    },
  });
}

export function useUpdateIntegrations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: IntegrationsSettingsDto) =>
      settingsApi.updateIntegrations(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.settings.integrations,
      });
    },
  });
}