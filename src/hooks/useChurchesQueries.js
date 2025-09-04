import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { churchesAPI } from '../api/api.js';

export const churchKeys = {
  all: ['churches'],
  list: (params) => ['churches', 'list', params || {}],
  detail: (id) => ['churches', 'detail', id],
  choices: ['churches', 'choices']
};

export function useChurchesList(params) {
  return useQuery({
    queryKey: churchKeys.list(params),
    queryFn: () => churchesAPI.list(params),
    staleTime: 60_000,
  });
}

export function useChurch(id, enabled = true) {
  return useQuery({
    queryKey: churchKeys.detail(id),
    queryFn: () => churchesAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useChurchChoices() {
  return useQuery({
    queryKey: churchKeys.choices,
    queryFn: () => churchesAPI.choices(),
    staleTime: 5 * 60_000,
  });
}

export function useCreateChurch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => churchesAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: churchKeys.all });
    }
  });
}

export function useUpdateChurch(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => churchesAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: churchKeys.detail(id) });
      qc.invalidateQueries({ queryKey: churchKeys.list() });
    }
  });
}

export function useDeleteChurch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => churchesAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: churchKeys.list() });
    }
  });
}
