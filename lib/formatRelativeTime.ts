import { formatIstShortStamp } from '@/lib/formatDateTime';

export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  return formatIstShortStamp(dateStr);
}

export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function whatsappLink(phone: string, message?: string): string {
  const digits = phoneDigits(phone);
  if (!digits) return '';
  const base = `https://wa.me/${digits}`;
  if (!message?.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}
