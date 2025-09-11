import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { academicYearsAPI } from '../api/academicYears.js';

export const academicYearKeys = {
  all: ['academic_years'],
  list: (params) => ['academic_years', 'list', params || {}],
  detail: (id) => ['academic_years', 'detail', id],
  choices: (params) => ['academic_years', 'choices', params || {}],
};

export function useAcademicYearsList(params) {
  return useQuery({
    queryKey: academicYearKeys.list(params),
    queryFn: () => academicYearsAPI.list(params),
    staleTime: 60_000,
  });
}

export function useAcademicYear(id, enabled = true) {
  return useQuery({
    queryKey: academicYearKeys.detail(id),
    queryFn: () => academicYearsAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useAcademicYearChoices(params) {
  return useQuery({
    queryKey: academicYearKeys.choices(params),
    queryFn: () => academicYearsAPI.choices(params),
    staleTime: 300_000,
  });
}

export function useCreateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => academicYearsAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicYearKeys.all });
    }
  });
}

export function useUpdateAcademicYear(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => academicYearsAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicYearKeys.detail(id) });
      qc.invalidateQueries({ queryKey: academicYearKeys.list() });
    }
  });
}

export function useDeleteAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => academicYearsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: academicYearKeys.list() });
    }
  });
}
