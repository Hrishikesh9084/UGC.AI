import { createContext, useContext } from "react";

export interface UserSettings {
  theme: "light" | "dark" | "system";
  accentColor: string;
  language: "en" | "hi";
  dashboardLayout: "compact" | "comfortable";
  reducedMotion: boolean;
  defaultAspectRatio: "9:16" | "16:9";
  defaultImageModel: string;
  defaultVideoModel: string;
  defaultImageQuality: "standard" | "hd";
  defaultVideoQuality: "480p" | "720p" | "1080p";
  defaultVideoDuration: number;
  defaultVoiceAgentId: string;
  defaultVoiceRate: number;
  defaultVoicePitch: number;
  autoGenerateCaptions: boolean;
  autoSaveGenerations: boolean;
  profileVisibility: "public" | "private";
  showActivityStatus: boolean;
  allowFollowers: boolean;
  allowComments: boolean;
  allowReposts: boolean;
  allowDownloads: boolean;
  defaultPublishingVisibility: "private" | "public";
  creatorBio: string;
  creatorPortfolioUrl: string;
  creatorSocialLinks: Record<string, string>;
  notificationPreferences: Record<string, boolean>;
  notificationChannels: { inApp: boolean; email: boolean; browserPush: boolean };
  defaultExportFormat: "mp4" | "png" | "jpg";
  autoDeleteDays: number;
  watermarkEnabled: boolean;
  enabledServices: Record<string, boolean>;
}

export const defaultUserSettings: UserSettings = {
  theme: "dark",
  accentColor: "#4f46e5",
  language: "en",
  dashboardLayout: "comfortable",
  reducedMotion: false,
  defaultAspectRatio: "9:16",
  defaultImageModel: "gemini-3-pro-image-preview",
  defaultVideoModel: "veo-3.1-generate-preview",
  defaultImageQuality: "standard",
  defaultVideoQuality: "720p",
  defaultVideoDuration: 5,
  defaultVoiceAgentId: "",
  defaultVoiceRate: 1,
  defaultVoicePitch: 1,
  autoGenerateCaptions: false,
  autoSaveGenerations: true,
  profileVisibility: "public",
  showActivityStatus: false,
  allowFollowers: true,
  allowComments: true,
  allowReposts: true,
  allowDownloads: true,
  defaultPublishingVisibility: "private",
  creatorBio: "",
  creatorPortfolioUrl: "",
  creatorSocialLinks: {},
  notificationPreferences: {
    generationCompleted: true,
    generationFailed: true,
    newFollowers: true,
    newLikes: true,
    newComments: true,
    newReposts: true,
    productUpdates: true,
    promotionalEmails: false,
    creditBalanceAlerts: true,
    subscriptionReminders: true,
  },
  notificationChannels: { inApp: true, email: false, browserPush: false },
  defaultExportFormat: "mp4",
  autoDeleteDays: 0,
  watermarkEnabled: false,
  enabledServices: {},
};

interface SettingsContextValue {
  settings: UserSettings;
  loading: boolean;
  error: string | null;
  updateSettings: (changes: Partial<UserSettings>) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export const useSettings = () => {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("useSettings must be used within SettingsProvider");
  return value;
};
