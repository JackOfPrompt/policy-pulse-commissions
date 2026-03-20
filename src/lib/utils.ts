import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date, fmt: string = 'dd MMM yyyy'): string {
  return format(new Date(date), fmt);
}

// Format hours to "8h 30m"
export function formatHours(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// Get attendance status color
export function getAttendanceColor(status: string): string {
  const map: Record<string, string> = {
    present:  'bg-emerald-100 text-emerald-700',
    late:     'bg-amber-100 text-amber-700',
    absent:   'bg-red-100 text-red-700',
    half_day: 'bg-blue-100 text-blue-700',
    on_leave: 'bg-purple-100 text-purple-700',
    holiday:  'bg-gray-100 text-gray-600',
    weekend:  'bg-gray-50 text-gray-400',
  };
  return map[status] || 'bg-gray-100 text-gray-600';
}

// Get status dot color (for calendar)
export function getAttendanceDotColor(status: string): string {
  const map: Record<string, string> = {
    present:  '#10B981',
    late:     '#F59E0B',
    absent:   '#EF4444',
    half_day: '#3B82F6',
    on_leave: '#8B5CF6',
    holiday:  '#9CA3AF',
    weekend:  '#E5E7EB',
  };
  return map[status] || '#E5E7EB';
}
