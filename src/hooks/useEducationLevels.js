import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { educationLevelsAPI } from '../api/api.js';

export const educationLevelKeys = {
  all: ['education-levels'],
  list: (params) => ['education-levels', 'list', params || {}],
  detail: (id) => ['education-levels', 'detail', id],
};

export function useEducationLevelsList(params) {
  return useQuery({
    queryKey: educationLevelKeys.list(params),
    queryFn: () => educationLevelsAPI.list(params),
    staleTime: 60_000,
  });
}

export function useEducationLevel(id, enabled = true) {
  return useQuery({
    queryKey: educationLevelKeys.detail(id),
    queryFn: () => educationLevelsAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useCreateEducationLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => educationLevelsAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: educationLevelKeys.all });
    }
  });
}

export function useUpdateEducationLevel(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => educationLevelsAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: educationLevelKeys.detail(id) });
      qc.invalidateQueries({ queryKey: educationLevelKeys.list() });
    }
  });
}

export function useDeleteEducationLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => educationLevelsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: educationLevelKeys.list() });
    }
  });
}

export function useBulkDeleteEducationLevels() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids) => educationLevelsAPI.bulkDelete(ids),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: educationLevelKeys.list() });
    }
  });
}

export function useDownloadEducationLevelsTemplate() {
  return useQuery({
    queryKey: ['education-levels-template'],
    queryFn: () => educationLevelsAPI.downloadTemplate(),
    staleTime: 10 * 60_000,
  });
}

export function useBulkImportEducationLevels() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file) => educationLevelsAPI.bulkImport(file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: educationLevelKeys.list() });
    }
  });
}
