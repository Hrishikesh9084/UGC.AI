import { UserProfile, useAuth, useUser } from "@clerk/clerk-react";
import {
  Bell,
  CircleHelp,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  Loader2,
  Plug,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  UserRound,
  WandSparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import packageJson from "../../package.json?raw";
import api from "../configs/axios";
import { useSettings } from "../contexts/settingsStore";
import type { UserSettings } from "../contexts/settingsStore";

type SettingsTab =
  | "general"
  | "ai"
  | "creator"
  | "privacy"
  | "notifications"
  | "billing"
  | "storage"
  | "services"
  | "support";

type CreditTransaction = {
  id: string;
  type: string;
  amount: number;
  description: string;
  createdAt: string;
};

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

type SupportTicket = {
  id: string;
  category: string;
  subject: string;
  status: string;
  createdAt: string;
};

type VoiceAgentOption = { id: string; name: string };
type BillingOverview = {
  credits: number;
  currentPlan: string;
  subscriptions: { planSlug: string; status: string; periodEnd: string | null }[];
};

const tabs: { id: SettingsTab; label: string; icon: typeof SettingsIcon }[] = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "ai", label: "AI preferences", icon: WandSparkles },
  { id: "creator", label: "Creator profile", icon: UserRound },
  { id: "privacy", label: "Privacy & security", icon: Shield },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "billing", label: "Billing & credits", icon: CreditCard },
  { id: "storage", label: "Storage & media", icon: Database },
  { id: "services", label: "Connected services", icon: Plug },
  { id: "support", label: "Help & support", icon: CircleHelp },
];

const notificationLabels: Record<string, string> = {
  generationCompleted: "Generation completed",
  generationFailed: "Generation failed",
  newFollowers: "New followers",
  newLikes: "New likes",
  newComments: "New comments",
  newReposts: "New reposts",
  productUpdates: "Product updates",
  promotionalEmails: "Promotional emails",
  creditBalanceAlerts: "Credit balance alerts",
  subscriptionReminders: "Subscription reminders",
};

const formatBytes = (bytes: number) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unitIndex).toFixed(unitIndex ? 1 : 0)} ${units[unitIndex]}`;
};

const fieldClass =
  "mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none transition focus:border-indigo-400";
const cardClass = "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";
const appVersion: string = JSON.parse(packageJson).version;

const Toggle = ({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) => (
  <label className={`flex items-start justify-between gap-5 py-3 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
    <span>
      <span className="block text-sm font-medium text-white">{label}</span>
      {description && <span className="mt-1 block text-xs text-gray-400">{description}</span>}
    </span>
    <input
      type="checkbox"
      className="mt-0.5 size-4 accent-indigo-500"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
    />
  </label>
);

const Settings = () => {
  const { getToken } = useAuth();
  const { user } = useUser();
  const { settings, loading: settingsLoading, error: settingsError, updateSettings } = useSettings();
  const [searchParams] = useSearchParams();
  const requestedSection = searchParams.get("section");
  const initialTab = tabs.some((tab) => tab.id === requestedSection) ? requestedSection as SettingsTab : "general";
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [draft, setDraft] = useState<UserSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [loadingTab, setLoadingTab] = useState(false);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [billingOverview, setBillingOverview] = useState<BillingOverview | null>(null);
  const [storageSummary, setStorageSummary] = useState<{ projectCount: number; assetCount: number; storageBytes: number | null } | null>(null);
  const [services, setServices] = useState<Record<string, { configured: boolean; enabled: boolean }>>({});
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<{ id: string; name: string; image: string; blockedAt: string }[]>([]);
  const [voiceAgents, setVoiceAgents] = useState<VoiceAgentOption[]>([]);
  const [supportCategory, setSupportCategory] = useState("support");
  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");

  useEffect(() => setDraft(settings), [settings]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetchTabData = async () => {
      const token = await getToken();
      if (!token) throw new Error("Unable to authenticate settings request");
      const headers = { Authorization: `Bearer ${token}` };
      setLoadingTab(true);
      try {
        if (activeTab === "billing") {
          const [transactionsResponse, billingResponse] = await Promise.all([
            api.get("/api/user/credit-transactions", { headers }),
            api.get("/api/user/billing", { headers }),
          ]);
          if (!cancelled) {
            setTransactions(transactionsResponse.data.transactions);
            setBillingOverview(billingResponse.data);
          }
        } else if (activeTab === "storage") {
          const { data } = await api.get("/api/user/storage", { headers });
          if (!cancelled) setStorageSummary(data);
        } else if (activeTab === "services") {
          const { data } = await api.get("/api/user/services", { headers });
          if (!cancelled) setServices(data.services);
        } else if (activeTab === "notifications") {
          const { data } = await api.get("/api/user/notifications", { headers });
          if (!cancelled) setNotifications(data.notifications);
        } else if (activeTab === "support") {
          const { data } = await api.get("/api/user/support", { headers });
          if (!cancelled) setTickets(data.tickets);
        } else if (activeTab === "privacy") {
          const { data } = await api.get("/api/user/blocked-users", { headers });
          if (!cancelled) setBlockedUsers(data.blockedUsers);
        } else if (activeTab === "ai") {
          const { data } = await api.get("/api/voice-agent/list", { headers });
          if (!cancelled) setVoiceAgents(data.agents);
        }
      } catch (error) {
        const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
          || (error instanceof Error ? error.message : "Unable to load settings");
        if (!cancelled) toast.error(message);
      } finally {
        if (!cancelled) setLoadingTab(false);
      }
    };
    void fetchTabData();
    return () => {
      cancelled = true;
    };
  }, [activeTab, getToken, user]);

  const setValue = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const save = async (changes?: Partial<UserSettings>) => {
    setSaving(true);
    try {
      await updateSettings(changes ?? draft);
      toast.success("Settings saved");
    } catch (error) {
      const message = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || error.message
        : error instanceof Error ? error.message : "Unable to save settings";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const requestHeaders = async () => {
    const token = await getToken();
    if (!token) throw new Error("Sign in to continue");
    return { Authorization: `Bearer ${token}` };
  };

  const exportData = async () => {
    try {
      const { data } = await api.get("/api/user/data-export", { headers: await requestHeaders() });
      const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "ugc-ai-account-data.json";
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("Account data exported");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to export account data");
    }
  };

  const deleteAccount = async () => {
    if (!user || !window.confirm("Permanently delete your account and associated app data? This cannot be undone.")) return;
    try {
      await user.delete();
      toast.success("Account deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete account");
    }
  };

  const submitSupportTicket = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const { data } = await api.post("/api/user/support", {
        category: supportCategory,
        subject: supportSubject,
        message: supportMessage,
      }, { headers: await requestHeaders() });
      setTickets((current) => [data.ticket, ...current]);
      setSupportSubject("");
      setSupportMessage("");
      toast.success("Support request submitted");
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
        || (error instanceof Error ? error.message : "Unable to submit support request");
      toast.error(message);
    }
  };

  const toggleNotification = (key: string, value: boolean) => {
    setValue("notificationPreferences", { ...draft.notificationPreferences, [key]: value });
  };

  const toggleChannel = async (key: "inApp" | "email" | "browserPush", value: boolean) => {
    if (key === "browserPush" && value) {
      if (!("Notification" in window)) {
        toast.error("Browser notifications are not supported");
        return;
      }
      const permission = await window.Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Allow notifications in your browser to enable browser alerts");
        return;
      }
    }
    setValue("notificationChannels", { ...draft.notificationChannels, [key]: value });
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save();
  };

  if (!user) {
    return (
      <section className="settings-page mx-auto min-h-[70vh] max-w-3xl p-8 text-center">
        <h1 className="text-3xl font-semibold">Sign in to manage settings</h1>
        <p className="mt-3 text-gray-400">Account preferences are saved to your UGC.AI profile.</p>
      </section>
    );
  }

  return (
    <section className="settings-page mx-auto min-h-screen max-w-7xl px-4 py-10 text-white sm:px-8">
      <header className="mb-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-indigo-400">Account</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm text-gray-400">Personalize your workspace, generation defaults, and creator profile.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className={`${cardClass} h-fit space-y-1`}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${activeTab === id ? "bg-indigo-600 text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"}`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="space-y-5">
          {settingsLoading && (
            <div className={`${cardClass} flex items-center gap-3 text-gray-400`}>
              <Loader2 className="size-4 animate-spin" /> Loading account settings
            </div>
          )}
          {settingsError && (
            <div role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
              {settingsError}
            </div>
          )}
          {loadingTab && (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Loader2 className="size-4 animate-spin" /> Loading…
            </div>
          )}

          {(activeTab === "general" || activeTab === "ai" || activeTab === "creator" || activeTab === "privacy" || activeTab === "notifications" || activeTab === "services" || activeTab === "storage") && (
            <form onSubmit={submit} className="space-y-5">
              {activeTab === "general" && (
                <>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Appearance & personalization</h2>
                    <p className="mt-1 text-sm text-gray-400">Choose how your workspace looks and behaves.</p>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm">Theme
                        <select className={fieldClass} value={draft.theme} onChange={(event) => setValue("theme", event.target.value as UserSettings["theme"])}>
                          <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
                        </select>
                      </label>
                      <label className="text-sm">Accent color
                        <input className={`${fieldClass} h-11 p-1`} type="color" value={draft.accentColor} onChange={(event) => setValue("accentColor", event.target.value)} />
                      </label>
                      <label className="text-sm">Language
                        <select className={fieldClass} value={draft.language} onChange={(event) => setValue("language", event.target.value as UserSettings["language"])}>
                          <option value="en">English</option><option value="hi">Hindi</option>
                        </select>
                      </label>
                      <label className="text-sm">Dashboard layout
                        <select className={fieldClass} value={draft.dashboardLayout} onChange={(event) => setValue("dashboardLayout", event.target.value as UserSettings["dashboardLayout"])}>
                          <option value="comfortable">Comfortable</option><option value="compact">Compact</option>
                        </select>
                      </label>
                      <label className="text-sm">Default aspect ratio
                        <select className={fieldClass} value={draft.defaultAspectRatio} onChange={(event) => setValue("defaultAspectRatio", event.target.value as UserSettings["defaultAspectRatio"])}>
                          <option value="9:16">Portrait (9:16)</option><option value="16:9">Landscape (16:9)</option>
                        </select>
                      </label>
                    </div>
                    <div className="mt-3 divide-y divide-white/10">
                      <Toggle label="Reduced motion" description="Reduce nonessential animations throughout the app." checked={draft.reducedMotion} onChange={(value) => setValue("reducedMotion", value)} />
                    </div>
                    <p className="mt-3 text-xs text-gray-500">Language is saved as a preference; Hindi translations are not yet available.</p>
                  </div>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Account profile</h2>
                    <p className="mt-1 text-sm text-gray-400">Manage your sign-in details, password, and authentication methods with Clerk.</p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button type="button" onClick={() => setActiveTab("privacy")} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Security & sessions</button>
                      <button type="button" onClick={() => setActiveTab("billing")} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Billing settings</button>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "ai" && (
                <>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">AI generation preferences</h2>
                    <p className="mt-1 text-sm text-gray-400">Set defaults for new projects. Only currently supported Google models are available.</p>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm">Default image model
                        <select className={fieldClass} value={draft.defaultImageModel} onChange={(event) => setValue("defaultImageModel", event.target.value)}>
                          <option value="gemini-3-pro-image-preview">Gemini 3 Pro Image</option>
                        </select>
                      </label>
                      <label className="text-sm">Default video model
                        <select className={fieldClass} value={draft.defaultVideoModel} onChange={(event) => setValue("defaultVideoModel", event.target.value)}>
                          <option value="veo-3.1-generate-preview">Veo 3.1</option>
                        </select>
                      </label>
                      <label className="text-sm">Default image quality
                        <select className={fieldClass} value={draft.defaultImageQuality} onChange={(event) => setValue("defaultImageQuality", event.target.value as UserSettings["defaultImageQuality"])}>
                          <option value="standard">Standard (1K)</option><option value="hd">HD (2K)</option>
                        </select>
                      </label>
                      <label className="text-sm">Default video quality
                        <select className={fieldClass} value={draft.defaultVideoQuality} onChange={(event) => setValue("defaultVideoQuality", event.target.value as UserSettings["defaultVideoQuality"])}>
                          <option value="480p">480p download</option><option value="720p">720p generation</option><option value="1080p">1080p (Pro/Premium)</option>
                        </select>
                      </label>
                      <label className="text-sm">Default video duration
                        <select className={fieldClass} value={draft.defaultVideoDuration} onChange={(event) => setValue("defaultVideoDuration", Number(event.target.value))}>
                          {[5, 6, 8].map((duration) => <option key={duration} value={duration}>{duration} seconds</option>)}
                        </select>
                      </label>
                      <label className="text-sm">Default voice agent
                        <select className={fieldClass} value={draft.defaultVoiceAgentId} onChange={(event) => setValue("defaultVoiceAgentId", event.target.value)}>
                          <option value="">No default voice agent</option>
                          {voiceAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
                        </select>
                      </label>
                      <label className="text-sm">Default voice speed: {draft.defaultVoiceRate.toFixed(1)}×
                        <input className={fieldClass} type="range" min="0.5" max="2" step="0.1" value={draft.defaultVoiceRate} onChange={(event) => setValue("defaultVoiceRate", Number(event.target.value))} />
                      </label>
                      <label className="text-sm">Default voice pitch: {draft.defaultVoicePitch.toFixed(1)}×
                        <input className={fieldClass} type="range" min="0.5" max="2" step="0.1" value={draft.defaultVoicePitch} onChange={(event) => setValue("defaultVoicePitch", Number(event.target.value))} />
                      </label>
                    </div>
                    {!voiceAgents.length && <p className="mt-3 text-xs text-gray-500">No saved voice agents are available. Voice-agent management remains under development.</p>}
                    <div className="mt-3 divide-y divide-white/10">
                      <Toggle label="Auto-generate captions from narration text" description="Uses the provided narration script as the initial caption text." checked={draft.autoGenerateCaptions} onChange={(value) => setValue("autoGenerateCaptions", value)} />
                      <Toggle label="Automatically save generations" description="New generations are stored in My Generations by default." checked={draft.autoSaveGenerations} onChange={(value) => setValue("autoSaveGenerations", value)} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === "creator" && (
                <>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Creator profile</h2>
                    <p className="mt-1 text-sm text-gray-400">Customize the public information shown on your creator page.</p>
                    <div className="mt-5 space-y-4">
                      <label className="block text-sm">Creator bio
                        <textarea className={fieldClass} rows={4} maxLength={500} value={draft.creatorBio} onChange={(event) => setValue("creatorBio", event.target.value)} placeholder="Tell people what you create." />
                      </label>
                      <label className="block text-sm">Portfolio URL
                        <input className={fieldClass} type="url" value={draft.creatorPortfolioUrl} onChange={(event) => setValue("creatorPortfolioUrl", event.target.value)} placeholder="https://example.com" />
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {(["instagram", "youtube", "tiktok", "website"] as const).map((network) => (
                          <label key={network} className="text-sm capitalize">{network} URL
                            <input
                              className={fieldClass}
                              type="url"
                              value={draft.creatorSocialLinks[network] || ""}
                              onChange={(event) => setValue("creatorSocialLinks", { ...draft.creatorSocialLinks, [network]: event.target.value })}
                              placeholder="https://"
                            />
                          </label>
                        ))}
                      </div>
                      <label className="text-sm">Default publishing visibility
                        <select className={fieldClass} value={draft.defaultPublishingVisibility} onChange={(event) => setValue("defaultPublishingVisibility", event.target.value as UserSettings["defaultPublishingVisibility"])}>
                          <option value="private">Private</option><option value="public">Public</option>
                        </select>
                      </label>
                    </div>
                  </div>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Profile & interaction controls</h2>
                    <div className="mt-3 divide-y divide-white/10">
                      <Toggle label="Public creator profile" checked={draft.profileVisibility === "public"} onChange={(value) => setValue("profileVisibility", value ? "public" : "private")} />
                      <Toggle label="Allow followers" checked={draft.allowFollowers} onChange={(value) => setValue("allowFollowers", value)} />
                      <Toggle label="Allow comments" checked={draft.allowComments} onChange={(value) => setValue("allowComments", value)} />
                      <Toggle label="Allow reposts" checked={draft.allowReposts} onChange={(value) => setValue("allowReposts", value)} />
                      <Toggle label="Allow in-app video downloads" description="This controls download links in UGC.AI; public media URLs may still be accessible elsewhere." checked={draft.allowDownloads} onChange={(value) => setValue("allowDownloads", value)} />
                      <Toggle label="Watermark downloads" description="Add a UGC.AI watermark to image and video downloads." checked={draft.watermarkEnabled} onChange={(value) => setValue("watermarkEnabled", value)} />
                    </div>
                    <p className="mt-3 text-xs text-gray-500">Online activity indicators are not available yet.</p>
                  </div>
                </>
              )}

              {activeTab === "privacy" && (
                <>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Account security</h2>
                    <p className="mt-1 text-sm text-gray-400">Clerk manages your password, two-factor authentication, and active sessions.</p>
                    <div className="mt-5 overflow-hidden rounded-xl bg-white">
                      <UserProfile routing="hash" />
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button type="button" onClick={() => void exportData()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
                        <Download className="size-4" /> Export account data
                      </button>
                      <button type="button" onClick={() => void deleteAccount()} className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10">
                        <Trash2 className="size-4" /> Delete account
                      </button>
                    </div>
                  </div>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Blocked users</h2>
                    <p className="mt-1 text-sm text-gray-400">Manage accounts you have blocked.</p>
                    {blockedUsers.length ? (
                      <div className="mt-4 divide-y divide-white/10">
                        {blockedUsers.map((blocked) => (
                          <div key={blocked.id} className="flex items-center justify-between gap-4 py-3">
                            <span className="text-sm">{blocked.name || blocked.id}</span>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await api.delete(`/api/user/blocked-users/${blocked.id}`, { headers: await requestHeaders() });
                                  setBlockedUsers((current) => current.filter((entry) => entry.id !== blocked.id));
                                } catch (error) {
                                  toast.error(error instanceof Error ? error.message : "Unable to unblock account");
                                }
                              }}
                              className="text-xs text-indigo-300 hover:text-indigo-200"
                            >Unblock</button>
                          </div>
                        ))}
                      </div>
                    ) : <p className="mt-4 text-sm text-gray-500">No blocked users.</p>}
                  </div>
                </>
              )}

              {activeTab === "notifications" && (
                <>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Notification preferences</h2>
                    <div className="mt-3 divide-y divide-white/10">
                      {Object.entries(notificationLabels).map(([key, label]) => (
                        <Toggle key={key} label={label} checked={draft.notificationPreferences[key] ?? true} onChange={(value) => toggleNotification(key, value)} />
                      ))}
                    </div>
                  </div>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Delivery channels</h2>
                    <div className="mt-3 divide-y divide-white/10">
                      <Toggle label="In-app notifications" checked={draft.notificationChannels.inApp} onChange={(value) => void toggleChannel("inApp", value)} />
                      <Toggle label="Email notifications" description="Unavailable: email delivery is not configured." checked={draft.notificationChannels.email} disabled onChange={(value) => void toggleChannel("email", value)} />
                      <Toggle label="Browser alerts" description="Unavailable: browser push delivery is not configured." checked={draft.notificationChannels.browserPush} disabled onChange={(value) => void toggleChannel("browserPush", value)} />
                    </div>
                  </div>
                  <div className={cardClass}>
                    <div className="flex items-center justify-between gap-4">
                      <h2 className="text-lg font-semibold">Recent in-app notifications</h2>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.patch("/api/user/notifications/read", {}, { headers: await requestHeaders() });
                            setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
                          } catch (error) {
                            toast.error(error instanceof Error ? error.message : "Unable to mark notifications as read");
                          }
                        }}
                        className="text-xs text-indigo-300 hover:text-indigo-200"
                      >Mark all read</button>
                    </div>
                    {notifications.length ? notifications.map((notification) => (
                      <Link
                        key={notification.id}
                        to={notification.href || "/settings?section=notifications"}
                        onClick={() => {
                          if (!notification.readAt) {
                            void (async () => {
                              try {
                                await api.patch("/api/user/notifications/read", { notificationId: notification.id }, {
                                  headers: await requestHeaders(),
                                });
                                setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
                              } catch {
                                toast.error("Unable to mark notification as read");
                              }
                            })();
                          }
                        }}
                        className={`block border-b border-white/10 py-3 last:border-0 ${notification.readAt ? "opacity-60" : ""}`}
                      >
                        <p className="text-sm font-medium">{notification.title}</p>
                        <p className="mt-1 text-xs text-gray-400">{notification.message}</p>
                      </Link>
                    )) : <p className="mt-3 text-sm text-gray-500">No notifications yet.</p>}
                  </div>
                </>
              )}

              {activeTab === "storage" && (
                <>
                  <div className={cardClass}>
                    <h2 className="text-lg font-semibold">Storage usage</h2>
                    <p className="mt-1 text-sm text-gray-400">Usage is calculated from media uploaded after storage tracking was enabled; older media sizes are not backfilled.</p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-gray-400">Projects</p><p className="mt-1 text-2xl">{storageSummary?.projectCount ?? "—"}</p></div>
                      <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-gray-400">Media assets</p><p className="mt-1 text-2xl">{storageSummary?.assetCount ?? "—"}</p></div>
                      <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-gray-400">Tracked storage</p><p className="mt-1 text-2xl">{formatBytes(storageSummary?.storageBytes ?? 0)}</p></div>
                    </div>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <label className="text-sm">Default export format
                        <select className={fieldClass} value={draft.defaultExportFormat} onChange={(event) => setValue("defaultExportFormat", event.target.value as UserSettings["defaultExportFormat"])}>
                          <option value="mp4">MP4</option><option value="png">PNG</option><option value="jpg">JPG</option>
                        </select>
                      </label>
                      <label className="text-sm">Auto-delete temporary generations
                        <select className={fieldClass} value={draft.autoDeleteDays} onChange={(event) => setValue("autoDeleteDays", Number(event.target.value))}>
                          <option value="0">Off</option><option value="7">After 7 days</option><option value="30">After 30 days</option><option value="90">After 90 days</option>
                        </select>
                      </label>
                    </div>
                    <p className="mt-3 text-xs text-gray-500">Your browser controls the download folder. Generation history can be deleted from My Generations.</p>
                  </div>
                </>
              )}

              {activeTab === "services" && (
                <div className={cardClass}>
                  <h2 className="text-lg font-semibold">Connected services</h2>
                  <p className="mt-1 text-sm text-gray-400">These are app-configured services, not personal OAuth connections. Provider credentials remain server-side.</p>
                  <div className="mt-4 divide-y divide-white/10">
                    {([
                      ["googleTts", "Google TTS"],
                      ["elevenLabs", "ElevenLabs"],
                      ["huggingFace", "Hugging Face"],
                    ] as const).map(([key, label]) => {
                      const status = services[key];
                      return (
                        <div key={key} className="flex items-center justify-between gap-4 py-3">
                          <div>
                            <p className="text-sm font-medium">{label}</p>
                            <p className="mt-1 text-xs text-gray-400">{status?.configured ? "Configured by the app" : "Not configured by the app"}</p>
                          </div>
                          <input
                            type="checkbox"
                            className="size-4 accent-indigo-500"
                            checked={draft.enabledServices[key] !== false}
                            disabled={!status?.configured}
                            onChange={(event) => setValue("enabledServices", { ...draft.enabledServices, [key]: event.target.checked })}
                            aria-label={`Enable ${label}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-xs text-gray-500">Google account, cloud-storage, and social-media OAuth connections are not configured in this app.</p>
                </div>
              )}

              {activeTab !== "privacy" && (
                <div className="flex justify-end">
                  <button type="submit" disabled={saving || settingsLoading} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
                    {saving && <Loader2 className="size-4 animate-spin" />} Save changes
                  </button>
                </div>
              )}
            </form>
          )}

          {activeTab === "billing" && (
            <>
              <div className={cardClass}>
                <h2 className="text-lg font-semibold">Subscription & credits</h2>
                <p className="mt-1 text-sm text-gray-400">Manage subscriptions and payment methods through Clerk. Credits are charged at 5 per image and 10 per video generation.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-gray-400">Current plan</p><p className="mt-1 text-lg capitalize">{billingOverview?.currentPlan || "—"}</p></div>
                  <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-gray-400">Available credits</p><p className="mt-1 text-lg">{billingOverview?.credits ?? "—"}</p></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to="/plans" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white hover:opacity-90">View plans</Link>
                </div>
              </div>
              <div className={cardClass}>
                <h2 className="text-lg font-semibold">Credit transaction history</h2>
                {transactions.length ? (
                  <div className="mt-4 divide-y divide-white/10">
                    {transactions.map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between gap-4 py-3">
                        <div>
                          <p className="text-sm">{transaction.description}</p>
                          <p className="mt-1 text-xs text-gray-500">{new Date(transaction.createdAt).toLocaleString()}</p>
                        </div>
                        <span className={`shrink-0 text-sm font-medium ${transaction.amount > 0 ? "text-emerald-400" : "text-gray-300"}`}>
                          {transaction.amount > 0 ? "+" : ""}{transaction.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : <p className="mt-3 text-sm text-gray-500">No credit transactions recorded.</p>}
              </div>
              {billingOverview?.subscriptions.length ? (
                <div className={cardClass}>
                  <h2 className="text-lg font-semibold">Subscription history</h2>
                  <div className="mt-3 divide-y divide-white/10">
                    {billingOverview.subscriptions.map((subscription, index) => (
                      <div key={`${subscription.planSlug}-${subscription.status}-${subscription.periodEnd ?? index}`} className="flex items-center justify-between gap-4 py-3">
                        <div>
                          <p className="text-sm capitalize">{subscription.planSlug}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            {subscription.periodEnd ? `Period ends ${new Date(subscription.periodEnd).toLocaleDateString()}` : "No end date"}
                          </p>
                        </div>
                        <span className="text-xs capitalize text-gray-400">{subscription.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              <div id="billing" className={`${cardClass} p-3`}>
                <p className="mb-3 px-2 pt-2 text-sm text-gray-400">Clerk account, security, and billing controls</p>
                <UserProfile routing="hash" />
              </div>
            </>
          )}

          {activeTab === "support" && (
            <>
              <form onSubmit={submitSupportTicket} className={`${cardClass} space-y-4`}>
                <h2 className="text-lg font-semibold">Contact support</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm">Request type
                    <select className={fieldClass} value={supportCategory} onChange={(event) => setSupportCategory(event.target.value)}>
                      <option value="support">Contact support</option><option value="bug">Report a bug</option><option value="feature">Feature request</option>
                    </select>
                  </label>
                  <label className="text-sm">Subject
                    <input className={fieldClass} minLength={3} maxLength={120} required value={supportSubject} onChange={(event) => setSupportSubject(event.target.value)} />
                  </label>
                </div>
                <label className="block text-sm">Details
                  <textarea className={fieldClass} rows={5} minLength={10} maxLength={5000} required value={supportMessage} onChange={(event) => setSupportMessage(event.target.value)} />
                </label>
                <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white hover:opacity-90">Submit request</button>
              </form>
              <div className={cardClass}>
                <h2 className="text-lg font-semibold">Help & legal</h2>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-indigo-300">
                  <Link to="/privacy-policy" className="inline-flex items-center gap-1">Privacy policy <ExternalLink className="size-3" /></Link>
                  <Link to="/plans" className="inline-flex items-center gap-1">Plans & pricing <ExternalLink className="size-3" /></Link>
                </div>
                <p className="mt-3 text-xs text-gray-500">FAQs are available on the home page. Terms are not yet published. UGC.AI version {appVersion}.</p>
              </div>
              <div className={cardClass}>
                <h2 className="text-lg font-semibold">Your support requests</h2>
                {tickets.length ? tickets.map((ticket) => (
                  <div key={ticket.id} className="border-b border-white/10 py-3 last:border-0">
                    <div className="flex justify-between gap-4"><p className="text-sm">{ticket.subject}</p><span className="text-xs capitalize text-gray-400">{ticket.status}</span></div>
                    <p className="mt-1 text-xs text-gray-500">{ticket.category} · {new Date(ticket.createdAt).toLocaleDateString()}</p>
                  </div>
                )) : <p className="mt-3 text-sm text-gray-500">No support requests yet.</p>}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Settings;
