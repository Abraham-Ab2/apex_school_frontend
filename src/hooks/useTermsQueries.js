import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { termsAPI } from '../api/terms.js';

export const termKeys = {
  all: ['terms'],
  list: (params) => ['terms', 'list', params || {}],
  detail: (id) => ['terms', 'detail', id],
  choices: (params) => ['terms', 'choices', params || {}],
};

export function useTermsList(params) {
  return useQuery({
    queryKey: termKeys.list(params),
    queryFn: () => termsAPI.list(params),
    staleTime: 60_000,
  });
}

export function useTerm(id, enabled = true) {
  return useQuery({
    queryKey: termKeys.detail(id),
    queryFn: () => termsAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useTermChoices(params) {
  return useQuery({
    queryKey: termKeys.choices(params),
    queryFn: () => termsAPI.choices(params),
    staleTime: 300_000,
  });
}

export function useCreateTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => termsAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: termKeys.all });
    }
  });
}

export function useUpdateTerm(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => termsAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: termKeys.detail(id) });
      qc.invalidateQueries({ queryKey: termKeys.list() });
    }
  });
}

export function useDeleteTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => termsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: termKeys.list() });
    }
  });
}
