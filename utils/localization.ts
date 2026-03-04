import { useTranslation } from 'react-i18next';

/**
 * Custom hook to get localized item name based on current language
 */
export function useLocalizedName() {
  const { i18n } = useTranslation();
  
  const getLocalizedName = (item: {
    name?: string;
    name_en?: string;
    name_te?: string;
    name_hi?: string;
  }): string => {
    const currentLanguage = i18n.language;
    
    switch (currentLanguage) {
      case 'te':
        return item.name_te || item.name || item.name_en || '';
      case 'hi':
        return item.name_hi || item.name || item.name_en || '';
      case 'en':
      default:
        return item.name_en || item.name || '';
    }
  };
  
  return { getLocalizedName, currentLanguage: i18n.language };
}

/**
 * Utility function to get localized name without hook (for non-component usage)
 */
export function getLocalizedItemName(
  item: {
    name?: string;
    name_en?: string;
    name_te?: string;
    name_hi?: string;
  },
  language: string
): string {
  switch (language) {
    case 'te':
      return item.name_te || item.name || item.name_en || '';
    case 'hi':
      return item.name_hi || item.name || item.name_en || '';
    case 'en':
    default:
      return item.name_en || item.name || '';
  }
}
