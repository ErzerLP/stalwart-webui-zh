/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-SEL
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import zhCN from './zh-CN.json';
import { chooseLanguage } from './language';

const language = chooseLanguage(window.location.search, () => window.localStorage);
document.documentElement.lang = language;

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, 'zh-CN': { translation: zhCN } },
  lng: language,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function isChineseUI(): boolean {
  return language === 'zh-CN';
}

export default i18n;
