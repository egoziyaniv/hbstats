import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import type { ClubEuropePayload, ClubTimelinePayload } from '@shared/types/mobile-api';

export function useClubTimeline() {
  return useQuery<ClubTimelinePayload>({
    queryKey: ['clubTimeline'],
    queryFn: () => apiClient.get<ClubTimelinePayload>('/club/timeline'),
    staleTime: 3_600_000,
  });
}

export function useClubEurope() {
  return useQuery<ClubEuropePayload>({
    queryKey: ['clubEurope'],
    queryFn: () => apiClient.get<ClubEuropePayload>('/club/europe'),
    staleTime: 3_600_000,
  });
}
