import './styles.css';
import { resolveInitialLocale } from './i18n/locale';
import { createAstroLabApp } from './ui/app';

resolveInitialLocale();
createAstroLabApp();
