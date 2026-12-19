import { useQuery } from '@tanstack/react-query';
import { dealsService } from '../services/dealsService';
import { menuService } from '../services/menuService';
import { settingsService } from '../services/settingsService';

export function useMenu(includeInactive = false) {
  return useQuery({
    queryKey: ['menu', includeInactive],
    queryFn: () => menuService.getMenu(includeInactive),
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  });
}

export function useDeals(includeInactive = false) {
  return useQuery({
    queryKey: ['deals', includeInactive],
    queryFn: () => dealsService.getDeals(includeInactive),
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsService.get(),
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  });
}
