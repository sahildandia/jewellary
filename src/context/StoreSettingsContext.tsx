import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COLLECTIONS,
  SEED_SETTINGS,
} from '../data/seedData';
import {
  fetchBanners,
  fetchCategories,
  fetchCollections,
  fetchSiteSettings,
} from '../services/api';
import type { Banner, Category, Collection, SiteSettings } from '../types';

interface StoreSettingsContextValue {
  settings: SiteSettings;
  categories: Category[];
  collections: Collection[];
  banners: Banner[];
  loading: boolean;
  refreshStoreData: () => Promise<void>;
}

const StoreSettingsContext = createContext<StoreSettingsContextValue | undefined>(undefined);

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(SEED_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [collections, setCollections] = useState<Collection[]>(SEED_COLLECTIONS);
  const [banners, setBanners] = useState<Banner[]>(SEED_BANNERS);
  const [loading, setLoading] = useState(true);

  const refreshStoreData = useCallback(async () => {
    try {
      const [s, c, col, b] = await Promise.all([
        fetchSiteSettings(),
        fetchCategories(),
        fetchCollections(),
        fetchBanners(),
      ]);
      setSettings(s);
      setCategories(c);
      setCollections(col);
      setBanners(b);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStoreData();
  }, [refreshStoreData]);

  return (
    <StoreSettingsContext.Provider
      value={{ settings, categories, collections, banners, loading, refreshStoreData }}
    >
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const ctx = useContext(StoreSettingsContext);
  if (!ctx) throw new Error('useStoreSettings must be used inside StoreSettingsProvider');
  return ctx;
}
