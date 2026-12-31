import { describe, expect, it } from 'vitest';
import { BODY_BY_ID, bodies } from '../../src/data/bodies';
import { MINI_LESSONS } from '../../src/data/lessons';
import { getOrbitPreset } from '../../src/data/orbitPresets';
import { MINI_QUIZZES } from '../../src/data/quizzes';
import { MOON_ORBIT_INCLINATION_DEG, eclipseGeometry, solarEclipseAt } from '../../src/domain/eclipses';
import { getFacts } from '../../src/domain/facts';
import { moonPhaseForDay } from '../../src/domain/moonPhases';
import {
  getLocalizedBodies,
  getLocalizedBodyName,
  getLocalizedLessons,
  getLocalizedOrbitPreset,
  getLocalizedQuizzes,
} from '../../src/i18n/content';
import { LOCALES, isLocale } from '../../src/i18n/locale';
import { translate } from '../../src/i18n/translate';
import en from '../../src/i18n/locales/en.json';
import es from '../../src/i18n/locales/es.json';
import ru from '../../src/i18n/locales/ru.json';
import tr from '../../src/i18n/locales/tr.json';

const dictionaries = { en, es, ru, tr } as const;

function placeholders(value: string): string[] {
  return (value.match(/\{[A-Za-z0-9_]+\}/g) ?? []).sort();
}

function htmlTags(value: string): string[] {
  return (value.match(/<\/?[a-z]+/gi) ?? []).sort();
}

describe('language selection and UI dictionaries', () => {
  it('recognises exactly the four supported language codes', () => {
    expect(LOCALES).toEqual(['en', 'es', 'ru', 'tr']);
    for (const locale of LOCALES) expect(isLocale(locale)).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it('keeps every UI key, placeholder, and inline tag in all languages', () => {
    const englishKeys = Object.keys(en).sort();
    for (const locale of LOCALES) {
      const dictionary = dictionaries[locale];
      expect(Object.keys(dictionary).sort()).toEqual(englishKeys);
      for (const [key, englishValue] of Object.entries(en)) {
        const value = dictionary[key as keyof typeof en];
        expect(value, `${locale}:${key}`).toBeTruthy();
        expect(placeholders(value), `${locale}:${key}`).toEqual(
          placeholders(englishValue),
        );
        expect(htmlTags(value), `${locale}:${key}`).toEqual(htmlTags(englishValue));
      }
    }
  });

  it('uses unambiguous action words and local units', () => {
    expect(translate('es', 'motion.resume')).toBe('Reanudar');
    expect(translate('ru', 'motion.resume')).toBe('Продолжить');
    expect(translate('tr', 'motion.resume')).toBe('Devam et');
    expect(translate('es', 'unit.au')).toBe('UA');
    expect(translate('ru', 'unit.au')).toBe('а.е.');
    expect(translate('tr', 'unit.au')).toBe('AB');
    expect(translate('es', 'orbit.cometName')).toBe('Cometa');
  });
});

describe('localized learning content', () => {
  it('keeps lesson ids, answer keys, labs, and question structure intact', () => {
    for (const locale of ['es', 'ru', 'tr'] as const) {
      const localized = getLocalizedLessons(locale);
      expect(localized).toHaveLength(MINI_LESSONS.length);
      expect(localized.map((lesson) => lesson.id)).toEqual(
        MINI_LESSONS.map((lesson) => lesson.id),
      );
      for (const [index, lesson] of localized.entries()) {
        const source = MINI_LESSONS[index]!;
        expect(lesson.title).not.toBe(source.title);
        expect(lesson.number).toBe(source.number);
        expect(lesson.lab).toBe(source.lab);
        expect(lesson.minutes).toBe(source.minutes);
        expect(lesson.task.setup).toEqual(source.task.setup);
        expect(lesson.questions).toHaveLength(source.questions.length);
        for (const [questionIndex, question] of lesson.questions.entries()) {
          const sourceQuestion = source.questions[questionIndex]!;
          expect(question.id).toBe(sourceQuestion.id);
          expect(question.correctIndex).toBe(sourceQuestion.correctIndex);
          expect(question.options).toHaveLength(sourceQuestion.options.length);
          expect(question.prompt).not.toBe('');
          expect(question.explanation).not.toBe('');
          expect(question.prompt).not.toBe(sourceQuestion.prompt);
        }
        for (const option of lesson.questions.flatMap((question) => question.options)) {
          expect(option).not.toBe('');
        }
      }
    }
  });

  it('keeps quiz ids and answer keys intact and translates every prompt', () => {
    for (const locale of ['es', 'ru', 'tr'] as const) {
      const localized = getLocalizedQuizzes(locale);
      expect(localized).toHaveLength(MINI_QUIZZES.length);
      for (const [index, quiz] of localized.entries()) {
        const source = MINI_QUIZZES[index]!;
        expect(quiz.id).toBe(source.id);
        expect(quiz.title).not.toBe(source.title);
        expect(quiz.questions).toHaveLength(source.questions.length);
        expect(quiz.questions.map((question) => question.id)).toEqual(
          source.questions.map((question) => question.id),
        );
        for (const [questionIndex, question] of quiz.questions.entries()) {
          const sourceQuestion = source.questions[questionIndex]!;
          expect(question.correctIndex).toBe(sourceQuestion.correctIndex);
          expect(question.options).toHaveLength(sourceQuestion.options.length);
          expect(question.prompt).not.toBe(sourceQuestion.prompt);
        }
      }
    }
  });

  it('translates body cards and orbit presets without changing their data', () => {
    expect(getLocalizedBodies('en')).toBe(bodies);
    for (const locale of ['es', 'ru', 'tr'] as const) {
      expect(getLocalizedBodies(locale)).toHaveLength(bodies.length);
    }
    expect(getLocalizedBodyName('earth', 'es')).toBe('Tierra');
    expect(getLocalizedBodyName('earth', 'ru')).toBe('Земля');
    expect(getLocalizedBodyName('earth', 'tr')).toBe('Dünya');
    expect(getLocalizedBodyName('earth', 'en')).toBe('Earth');
    const spanishEarth = getLocalizedBodies('es').find((body) => body.id === 'earth');
    expect(spanishEarth?.diameterKm).toBe(BODY_BY_ID.earth.diameterKm);
    expect(spanishEarth?.tagline).not.toBe(BODY_BY_ID.earth.tagline);
    expect(getLocalizedOrbitPreset('comet', 'es').name).toBe('Cometa');
    expect(getLocalizedOrbitPreset('earth', 'tr').name).toBe('Dünya');
    expect(getLocalizedOrbitPreset('mars', 'ru').eccentricity).toBe(
      getOrbitPreset('mars').eccentricity,
    );
  });

  it('localizes fact cards, moon phases, and eclipse explanations', () => {
    expect(getFacts(BODY_BY_ID.earth, 'en').find((fact) => fact.label === 'Diameter')?.value).toBe(
      '12,756 km',
    );
    expect(getFacts(BODY_BY_ID.earth, 'es').find((fact) => fact.label === 'Diámetro')?.value).toBe(
      '12.756 km',
    );
    expect(getFacts(BODY_BY_ID.earth, 'ru').some((fact) => fact.label === 'Диаметр')).toBe(true);
    expect(getFacts(BODY_BY_ID.earth, 'tr').some((fact) => fact.label === 'Çap')).toBe(true);
    expect(moonPhaseForDay(0, 'en').phaseName).toBe('New Moon');
    expect(moonPhaseForDay(0, 'es').phaseName).toBe('Luna nueva');
    expect(moonPhaseForDay(0, 'ru').phaseName).toBe('Новолуние');
    expect(moonPhaseForDay(0, 'tr').phaseName).toBe('Yeni Ay');
    expect(eclipseGeometry(0, MOON_ORBIT_INCLINATION_DEG, 'tr').nodePhaseLabel).toBe(
      'Düğümler Güneş ile hizalı',
    );
    expect(solarEclipseAt(0, MOON_ORBIT_INCLINATION_DEG, 360_000, 'en').description).toContain(
      'Total eclipse',
    );
    expect(solarEclipseAt(0, MOON_ORBIT_INCLINATION_DEG, 360_000, 'ru').description).toContain(
      'Полное',
    );
  });
});
