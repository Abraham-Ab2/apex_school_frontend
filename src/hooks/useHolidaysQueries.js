import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { holidaysAPI } from '../api/holidays.js';

export const holidayKeys = {
  all: ['holidays'],
  list: (params) => ['holidays', 'list', params || {}],
  detail: (id) => ['holidays', 'detail', id],
  choices: (params) => ['holidays', 'choices', params || {}],
};

export function useHolidaysList(params) {
  return useQuery({
    queryKey: holidayKeys.list(params),
    queryFn: () => holidaysAPI.list(params),
    staleTime: 60_000,
  });
}

export function useHoliday(id, enabled = true) {
  return useQuery({
    queryKey: holidayKeys.detail(id),
    queryFn: () => holidaysAPI.retrieve(id),
    enabled: !!id && enabled,
    staleTime: 60_000,
  });
}

export function useHolidayChoices(params) {
  return useQuery({
    queryKey: holidayKeys.choices(params),
    queryFn: () => holidaysAPI.choices(params),
    staleTime: 300_000,
  });
}

export function useCreateHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => holidaysAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: holidayKeys.all });
    }
  });
}

export function useUpdateHoliday(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => holidaysAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: holidayKeys.detail(id) });
      qc.invalidateQueries({ queryKey: holidayKeys.list() });
    }
  });
}

export function useDeleteHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => holidaysAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: holidayKeys.list() });
    }
  });
}
