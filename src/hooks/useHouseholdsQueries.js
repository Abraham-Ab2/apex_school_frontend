import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { householdsAPI } from '../api/api.js';

export const householdKeys = {
  all: ['households'],
  list: (params) => ['households', 'list', params || {}],
  detail: (id) => ['households', 'detail', id],
  choices: (params) => ['households', 'choices', params || {}]
};

export function useHouseHoldsList(params) {
  return useQuery({
    queryKey: householdKeys.list(params),
    queryFn: () => householdsAPI.list(params),
    staleTime: 60_000,
  });
}

export function useHouseHold(id, enabled = true) {
  return useQuery({
    queryKey: householdKeys.detail(id),
    queryFn: () => householdsAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useHouseHoldChoices(params) {
  return useQuery({
    queryKey: householdKeys.choices(params),
    queryFn: () => householdsAPI.choices(params),
    staleTime: 5 * 60_000,
  });
}

export function useCreateHouseHold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => householdsAPI.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: householdKeys.all }); }
  });
}

export function useUpdateHouseHold(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => householdsAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: householdKeys.detail(id) });
      qc.invalidateQueries({ queryKey: householdKeys.list() });
    }
  });
}

export function useDeleteHouseHold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => householdsAPI.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: householdKeys.list() }); }
  });
}
