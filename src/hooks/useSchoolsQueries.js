import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { schoolsAPI } from '../api/schools.js';

export const schoolKeys = {
  all: ['schools'],
  list: (params) => ['schools', 'list', params || {}],
  detail: (id) => ['schools', 'detail', id],
  choices: (params) => ['schools', 'choices', params || {}]
};

export function useSchoolsList(params) {
  return useQuery({
    queryKey: schoolKeys.list(params),
    queryFn: () => schoolsAPI.list(params),
    staleTime: 60_000,
  });
}

export function useSchool(id, enabled = true) {
  return useQuery({
    queryKey: schoolKeys.detail(id),
    queryFn: () => schoolsAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useCreateSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => schoolsAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: schoolKeys.all });
    }
  });
}

export function useUpdateSchool(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => schoolsAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: schoolKeys.detail(id) });
      qc.invalidateQueries({ queryKey: schoolKeys.list() });
    }
  });
}

export function useDeleteSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => schoolsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: schoolKeys.list() });
    }
  });
}

export function useSchoolChoices(params) {
  return useQuery({
    queryKey: schoolKeys.choices(params),
    queryFn: () => schoolsAPI.choices(params),
    staleTime: 300_000,
  });
}
