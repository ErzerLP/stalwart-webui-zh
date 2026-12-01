// SPDX-License-Identifier: AGPL-3.0-only

type Language = 'en' | 'zh-CN';
const preferenceKey = 'stalwart-webui.language';

export function chooseLanguage(search: string, storage: () => Pick<Storage, 'getItem' | 'setItem'>): Language {
  const lang = new URLSearchParams(search).get('lang');
  const explicit = lang === 'zh' || lang === 'zh-CN' ? 'zh-CN' : lang === 'en' ? 'en' : undefined;
  try {
    if (!explicit) return storage().getItem(preferenceKey) === 'en' ? 'en' : 'zh-CN';
    storage().setItem(preferenceKey, explicit);
  } catch {
    // A blocked storage area must not prevent sign-in or override this URL's language.
  }
  return explicit ?? 'zh-CN';
}
