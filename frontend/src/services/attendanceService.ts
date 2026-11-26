import api from './api';
import { Attendance, ApiPaginated, PaginatedResponse, AttendanceFilters } from '../types';
import { normalizePaginated } from '../utils/helpers';

export const attendanceService = {
  submit: async (formData: FormData): Promise<Attendance> => {
    const response = await api.post<Attendance>('/attendances', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  update: async (id: number, formData: FormData): Promise<Attendance> => {
    const response = await api.put<Attendance>(`/attendances/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(`/attendances/${id}`);
    return response.data;
  },

  deleteByEmployee: async (
    employeeId: number
  ): Promise<{ message: string; deletedCount: number }> => {
    const response = await api.delete<{ message: string; deletedCount: number }>(
      `/attendances/employee/${employeeId}`
    );
    return response.data;
  },

  getMy: async (page = 1, limit = 10): Promise<PaginatedResponse<Attendance>> => {
    const response = await api.get<ApiPaginated<Attendance>>('/attendances/my', {
      params: { page, limit },
    });
    return normalizePaginated(response.data, page, limit);
  },

  getAll: async (
    page = 1,
    limit = 10,
    filters?: AttendanceFilters
  ): Promise<PaginatedResponse<Attendance>> => {
    const params: Record<string, string | number> = { page, limit };
    if (filters?.employee_id) params.employee_id = filters.employee_id;
    if (filters?.start_date) params.start_date = filters.start_date;
    if (filters?.end_date) params.end_date = filters.end_date;
    const response = await api.get<ApiPaginated<Attendance>>('/attendances', { params });
    return normalizePaginated(response.data, page, limit);
  },

  getById: async (id: number): Promise<Attendance> => {
    const response = await api.get<Attendance>(`/attendances/${id}`);
    return response.data;
  },
};
