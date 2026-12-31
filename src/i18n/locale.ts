export const LOCALES = ['en', 'es', 'ru', 'tr'] as const;

export type Locale = (typeof LOCALES)[number];

export const LOCALE_STORAGE_KEY = 'astrolab-school.locale.v1';

export const LOCALE_OPTIONS: readonly {
  readonly id: Locale;
  readonly nativeLabel: string;
  readonly shortLabel: string;
}[] = [
  { id: 'en', nativeLabel: 'English', shortLabel: 'EN' },
  { id: 'es', nativeLabel: 'Español', shortLabel: 'ES' },
  { id: 'ru', nativeLabel: 'Русский', shortLabel: 'RU' },
  { id: 'tr', nativeLabel: 'Türkçe', shortLabel: 'TR' },
];

export const INTL_LOCALES: Record<Locale, string> = {
  en: 'en-US',
  es: 'es-ES',
  ru: 'ru-RU',
  tr: 'tr-TR',
};

let currentLocale: Locale = 'en';

export function isLocale(value: string | null | undefined): value is Locale {
  return value === 'en' || value === 'es' || value === 'ru' || value === 'tr';
}

function storage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Storage can be unavailable in private modes; the UI still works.
  }
  return null;
}

function storedLocale(): Locale | null {
  const value = storage()?.getItem(LOCALE_STORAGE_KEY);
  return isLocale(value) ? value : null;
}

function browserLocale(): Locale | null {
  if (typeof navigator === 'undefined') return null;
  const languages =
    navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return null;
}

export function storeLocale(locale: Locale): void {
  try {
    storage()?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage is a convenience, not a requirement.
  }
}

/**
 * Pick a language before the first render. A `?lang=` query wins, then a
 * saved choice, then the browser's preferred languages, and finally English.
 */
export function resolveInitialLocale(): Locale {
  let requested: string | null = null;
  try {
    requested =
      typeof window !== 'undefined'
        ? new URL(window.location.href).searchParams.get('lang')
        : null;
  } catch {
    requested = null;
  }
  const locale: Locale = isLocale(requested)
    ? requested
    : storedLocale() ?? browserLocale() ?? 'en';
  currentLocale = locale;
  storeLocale(locale);
  if (typeof document !== 'undefined') document.documentElement.lang = locale;
  return locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

/**
 * Switching reloads once. The hash keeps the open lab or lesson, while every
 * generated label, canvas caption, and dictionary re-renders in the new
 * language from a clean state.
 */
export function changeLocale(locale: Locale): void {
  if (!isLocale(locale)) return;
  storeLocale(locale);
  currentLocale = locale;
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('lang', locale);
  window.location.replace(url.toString());
}
