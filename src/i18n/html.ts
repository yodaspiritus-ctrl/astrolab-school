import en from './locales/en.json';
import { getLocale, type Locale } from './locale';
import { translate } from './translate';

const PREFERRED_KEY_BY_TEXT: Record<string, string> = {
  Eclipses: 'mode.eclipses',
  Star: 'world.group.star',
  'Unit quiz': 'quiz.introKicker',
  'Question {current} of {total}': 'lesson.check.questionCount',
};

const reverseEnglish = new Map<string, string>();
for (const [key, value] of Object.entries(en)) {
  if (!reverseEnglish.has(value) || PREFERRED_KEY_BY_TEXT[value] === key) {
    reverseEnglish.set(value, key);
  }
}

function localizeTextNode(node: Text, locale: Locale): void {
  const value = node.nodeValue ?? '';
  const trimmed = value.trim();
  if (!trimmed) return;
  const key = reverseEnglish.get(trimmed);
  if (!key) return;
  node.nodeValue = value.replace(trimmed, translate(locale, key));
}

/**
 * Translate the static shell in index.html. The English text is the lookup
 * key, so index.html stays readable and there is no second copy of the
 * markup in JavaScript. Elements with `data-i18n-html` carry links or inline
 * emphasis and are replaced explicitly.
 */
export function applyDocumentTranslations(): void {
  if (typeof document === 'undefined') return;
  const locale = getLocale();
  document.documentElement.lang = locale;
  document.title = translate(locale, 'app.title');
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', translate(locale, 'app.description'));

  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-html]')) {
    const key = element.dataset.i18nHtml;
    if (key) element.innerHTML = translate(locale, key);
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest('script, style, noscript, [data-i18n-html], #language-select')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let node = walker.nextNode();
  while (node) {
    localizeTextNode(node as Text, locale);
    node = walker.nextNode();
  }

  for (const element of document.querySelectorAll<HTMLElement>(
    '[aria-label], [title], [placeholder]',
  )) {
    if (element.id === 'language-select' && element.getAttribute('aria-label') === 'Language') {
      // Still translated below; the guard documents the special-case id.
    }
    for (const attribute of ['aria-label', 'title', 'placeholder'] as const) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const key = reverseEnglish.get(value);
      if (key) element.setAttribute(attribute, translate(locale, key));
    }
  }
}
