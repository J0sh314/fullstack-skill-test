export type Role = 'ADMIN' | 'EMPLOYEE';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  department?: string | null;
  position?: string | null;
  created_at?: string;
}

export interface UpdateProfileRequest {
  name?: string;
  phone?: string;
  department?: string;
  position?: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface AttendanceFilters {
  employee_id?: number;
  start_date?: string;
  end_date?: string;
}

export interface ApiPaginated<T> {
  data: T[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  meta?: PaginationMeta;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  department: string | null;
  position: string | null;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: number;
  employee_id: number;
  attendance_date: string; // YYYY-MM-DD
  clock_in_time: string; // HH:mm:ss
  photo_url: string; // e.g. /uploads/attendance-xxx.jpg
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  employee?: Partial<Employee>;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  meta: PaginationMeta;
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  department?: string;
  position?: string;
  role?: Role;
}

export type WfhRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WfhRequestItem {
  id: number;
  employee_id: number;
  request_date: string;
  reason: string;
  letter_url: string | null;
  status: WfhRequestStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  employee?: Partial<Employee>;
}

export interface UpdateEmployeeRequest {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  department?: string;
  position?: string;
  role?: Role;
  is_active?: boolean;
}
