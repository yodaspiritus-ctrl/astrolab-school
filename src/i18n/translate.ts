import en from './locales/en.json';
import es from './locales/es.json';
import ru from './locales/ru.json';
import tr from './locales/tr.json';
import { getLocale, INTL_LOCALES, type Locale } from './locale';

const DICTIONARIES: Record<Locale, Record<string, string>> = {
  en,
  es: es as Record<string, string>,
  ru: ru as Record<string, string>,
  tr: tr as Record<string, string>,
};

export type MessageKey = keyof typeof en;

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

export function translate(
  locale: Locale,
  key: MessageKey | string,
  params?: Record<string, string | number>,
): string {
  const dictionary = DICTIONARIES[locale] ?? DICTIONARIES.en;
  const template = dictionary[key] ?? DICTIONARIES.en[key] ?? key;
  return interpolate(template, params);
}

/** Translate using the language chosen for this page load. */
export function t(
  key: MessageKey | string,
  params?: Record<string, string | number>,
): string {
  return translate(getLocale(), key, params);
}

/** Locale-aware fixed decimals, used for the live science read-outs. */
export function formatFixed(
  value: number,
  digits: number,
  locale: Locale = getLocale(),
): string {
  return new Intl.NumberFormat(INTL_LOCALES[locale], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatCompact(
  value: number,
  maximumFractionDigits: number,
  locale: Locale = getLocale(),
): string {
  return new Intl.NumberFormat(INTL_LOCALES[locale], {
    maximumFractionDigits,
  }).format(value);
}
