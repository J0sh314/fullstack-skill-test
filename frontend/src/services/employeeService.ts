import api from './api';
import {
  Employee,
  ApiPaginated,
  PaginatedResponse,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
} from '../types';
import { normalizePaginated } from '../utils/helpers';

export const employeeService = {
  getAll: async (page = 1, limit = 10, search?: string): Promise<PaginatedResponse<Employee>> => {
    const params: Record<string, string | number> = { page, limit };
    if (search) params.search = search;
    const response = await api.get<ApiPaginated<Employee>>('/employees', { params });
    return normalizePaginated(response.data, page, limit);
  },

  getById: async (id: number): Promise<Employee> => {
    const response = await api.get<Employee>(`/employees/${id}`);
    return response.data;
  },

  create: async (data: CreateEmployeeRequest): Promise<Employee> => {
    const response = await api.post<Employee>('/employees', data);
    return response.data;
  },

  update: async (id: number, data: UpdateEmployeeRequest): Promise<Employee> => {
    const response = await api.put<Employee>(`/employees/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/employees/${id}`);
  },
};
