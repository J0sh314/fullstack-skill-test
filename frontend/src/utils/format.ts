import dayjs from 'dayjs';

/** Backend already returns photoUrl as "/uploads/<file>"; Vite proxies /uploads to the API. */
export const photoSrc = (photoUrl?: string | null): string => {
  if (!photoUrl) return '';
  if (photoUrl.startsWith('http') || photoUrl.startsWith('/')) return photoUrl;
  return `/uploads/${photoUrl}`;
};

export const formatDate = (date?: string | null, fmt = 'DD MMM YYYY'): string =>
  date ? dayjs(date).format(fmt) : '-';

export const todayStr = (): string => dayjs().format('YYYY-MM-DD');

export const getErrorMessage = (error: unknown, fallback: string): string => {
  const msg = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data
    ?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  return msg || fallback;
};
