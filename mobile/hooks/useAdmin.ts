import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import type { AdminAnalysesOverview, AdminAnalysisItem } from '@shared/types/mobile-api';

// Every admin query key starts with 'admin' — listed in USER_QUERY_KEYS so none of it is persisted.

export function useAdminAnalyses(enabled = true) {
  return useQuery<AdminAnalysesOverview>({
    queryKey: ['admin', 'analyses'],
    queryFn: () => apiClient.get<AdminAnalysesOverview>('/admin/analyses'),
    staleTime: 15_000,
    enabled,
  });
}

export function useAdminGameAnalyses(gameId: string) {
  return useQuery<{ analyses: AdminAnalysisItem[] }>({
    queryKey: ['admin', 'analysis', gameId],
    queryFn: () => apiClient.get(`/admin/analyses/${gameId}`),
    staleTime: 0,
  });
}

export interface AnalysisEditBody {
  id: string;
  titleHe?: string;
  bodyHe?: string;
  removedKeys?: string[];
  status?: 'DRAFT' | 'PUBLISHED';
}

function useSetAnalyses(gameId: string) {
  const qc = useQueryClient();
  return (data: { analyses: AdminAnalysisItem[] }) => {
    qc.setQueryData(['admin', 'analysis', gameId], data);
    qc.invalidateQueries({ queryKey: ['admin', 'analyses'] });
  };
}

export function useSaveAnalysis(gameId: string) {
  const set = useSetAnalyses(gameId);
  return useMutation<{ analyses: AdminAnalysisItem[] }, Error, AnalysisEditBody>({
    mutationFn: (body) => apiClient.put(`/admin/analyses/${gameId}`, body),
    onSuccess: set,
  });
}

export function useGenerateAnalysis(gameId: string) {
  const set = useSetAnalyses(gameId);
  return useMutation<{ analyses: AdminAnalysisItem[]; message?: string }, Error, { mode: 'rebuild' } | { mode: 'rewrite'; id: string }>({
    mutationFn: (body) => apiClient.post(`/admin/analyses/${gameId}`, body),
    onSuccess: set,
  });
}
