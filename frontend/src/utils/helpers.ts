import dayjs from 'dayjs';
import { ApiPaginated, PaginatedResponse } from '../types';

/** Normalize backend `{data, meta:{total,...}}` (or flat `{data,total}`) into a flat shape. */
export function normalizePaginated<T>(
  raw: ApiPaginated<T>,
  page: number,
  limit: number
): PaginatedResponse<T> {
  const total = raw.meta?.total ?? raw.total ?? 0;
  const resolvedPage = raw.meta?.page ?? raw.page ?? page;
  const resolvedLimit = raw.meta?.limit ?? raw.limit ?? limit;
  const totalPages =
    raw.meta?.totalPages ?? raw.totalPages ?? Math.ceil(total / (resolvedLimit || 1));

  return {
    data: raw.data ?? [],
    total,
    page: resolvedPage,
    limit: resolvedLimit,
    totalPages,
    meta: {
      total,
      page: resolvedPage,
      limit: resolvedLimit,
      totalPages,
    },
  };
}

/** Build a browser-loadable URL for a stored photo path ("/uploads/x.jpg" or "x.jpg"). */
export function getPhotoUrl(photoUrl?: string | null): string {
  if (!photoUrl) return '';
  if (/^https?:\/\//i.test(photoUrl)) return photoUrl;
  if (photoUrl.startsWith('/')) return photoUrl;
  if (photoUrl.startsWith('uploads/')) return `/${photoUrl}`;
  return `/uploads/${photoUrl}`;
}

/** Extract a readable message from an axios/Nest error (message may be string or string[]). */
export function getErrorMessage(error: any, fallback = 'Something went wrong'): string {
  const msg = error?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string' && msg) return msg;
  return fallback;
}

/** Format a date column value (may be "YYYY-MM-DD" or ISO datetime). */
export function formatDate(value?: string | null, fmt = 'DD MMM YYYY'): string {
  if (!value) return '-';
  const d = dayjs(value);
  return d.isValid() ? d.format(fmt) : value;
}

/** Normalize to YYYY-MM-DD for comparisons. */
export function toDateKey(value?: string | null): string {
  if (!value) return '';
  // Plain "YYYY-MM-DD" strings should not be shifted by timezone parsing.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return dayjs(value).format('YYYY-MM-DD');
}

/** Format a "HH:mm:ss" time string. */
export function formatTime(value?: string | null): string {
  if (!value) return '-';
  return value.length >= 8 ? value.substring(0, 8) : value;
}
