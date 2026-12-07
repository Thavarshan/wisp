import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Combines conditional class values and resolves conflicting Tailwind classes.
 *
 * @param inputs - Class strings, arrays, or conditional class maps.
 * @returns A normalized class string with conflicting utilities merged.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
