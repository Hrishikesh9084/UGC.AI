import { useCallback, useEffect, useState } from "react";
import type { PropsWithChildren } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { isAxiosError } from "axios";
import api from "../configs/axios";
import { defaultUserSettings, SettingsContext } from "./settingsStore";
import type { UserSettings } from "./settingsStore";

const settingKeys = new Set(Object.keys(defaultUserSettings));

const mergeSettings = (settings: Partial<UserSettings>): UserSettings => {
  const knownSettings = Object.fromEntries(
    Object.entries(settings).filter(([key]) => settingKeys.has(key)),
  );
  return {
    ...defaultUserSettings,
    ...knownSettings,
    creatorSocialLinks: { ...defaultUserSettings.creatorSocialLinks, ...settings.creatorSocialLinks },
    notificationPreferences: {
      ...defaultUserSettings.notificationPreferences,
      ...settings.notificationPreferences,
    },
    notificationChannels: {
      ...defaultUserSettings.notificationChannels,
      ...settings.notificationChannels,
    },
    enabledServices: { ...defaultUserSettings.enabledServices, ...settings.enabledServices },
  };
};

export const SettingsProvider = ({ children }: PropsWithChildren) => {
  const { getToken, isLoaded: authLoaded } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const [settings, setSettings] = useState(defaultUserSettings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshSettings = useCallback(async () => {
    if (!user) {
      setSettings(defaultUserSettings);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Unable to authenticate settings request");
      const { data } = await api.get<{ settings: Partial<UserSettings> }>("/api/user/settings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSettings(mergeSettings(data.settings));
      setError(null);
    } catch (requestError) {
      const message = isAxiosError<{ message?: string; error?: string }>(requestError)
        ? requestError.response?.data?.message || requestError.response?.data?.error || requestError.message
        : requestError instanceof Error ? requestError.message : "Unable to load account settings";
      setError(message);
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [getToken, user]);

  useEffect(() => {
    if (!authLoaded || !userLoaded) return;
    void refreshSettings().catch(() => undefined);
  }, [authLoaded, userLoaded, refreshSettings]);

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const theme = settings.theme === "system"
        ? mediaQuery.matches ? "dark" : "light"
        : settings.theme;
      root.dataset.theme = theme;
    };

    root.style.setProperty("--user-accent-color", settings.accentColor);
    root.dataset.layout = settings.dashboardLayout;
    root.dataset.reducedMotion = String(settings.reducedMotion);
    root.lang = settings.language;
    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [settings.accentColor, settings.dashboardLayout, settings.language, settings.reducedMotion, settings.theme]);

  const updateSettings = async (changes: Partial<UserSettings>) => {
    const token = await getToken();
    if (!token) throw new Error("Sign in to save account settings");
    const { data } = await api.patch<{ settings: Partial<UserSettings> }>("/api/user/settings", changes, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setSettings(mergeSettings(data.settings));
    setError(null);
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, error, updateSettings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

