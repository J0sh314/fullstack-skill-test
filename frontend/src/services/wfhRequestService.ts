import api from './api';
import { WfhRequestItem, WfhRequestStatus } from '../types';

export const wfhRequestService = {
  create: async (formData: FormData): Promise<WfhRequestItem> => {
    const response = await api.post<WfhRequestItem>('/wfh-requests', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getMy: async (): Promise<WfhRequestItem[]> => {
    const response = await api.get<WfhRequestItem[]>('/wfh-requests/my');
    return response.data;
  },

  getAll: async (status?: WfhRequestStatus): Promise<WfhRequestItem[]> => {
    const params = status ? { status } : undefined;
    const response = await api.get<WfhRequestItem[]>('/wfh-requests', { params });
    return response.data;
  },

  review: async (
    id: number,
    data: { status: WfhRequestStatus; admin_notes?: string }
  ): Promise<WfhRequestItem> => {
    const response = await api.put<WfhRequestItem>(`/wfh-requests/${id}/review`, data);
    return response.data;
  },
};
