import { Request, Response } from "express";
import * as Sentry from "@sentry/node";
import { prisma } from "../configs/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { cleanupExpiredTemporaryProjects } from "../services/media.js";

const getUserId = (req: Request): string | null => req.auth().userId || null;

const settingOptions = {
    theme: ["light", "dark", "system"],
    dashboardLayout: ["compact", "comfortable"],
    defaultAspectRatio: ["9:16", "16:9"],
    defaultImageModel: ["gemini-3-pro-image-preview"],
    defaultVideoModel: ["veo-3.1-generate-preview"],
    defaultImageQuality: ["standard", "hd"],
    defaultVideoQuality: ["480p", "720p", "1080p"],
    profileVisibility: ["public", "private"],
    defaultPublishingVisibility: ["private", "public"],
    defaultExportFormat: ["mp4", "png", "jpg"],
} as const;

type StringSetting = keyof typeof settingOptions | "accentColor" | "language" | "defaultVoiceAgentId" |
    "creatorBio" | "creatorPortfolioUrl";

const booleanSettings = [
    "autoGenerateCaptions",
    "autoSaveGenerations",
    "reducedMotion",
    "showActivityStatus",
    "allowFollowers",
    "allowComments",
    "allowReposts",
    "allowDownloads",
    "watermarkEnabled",
] as const;

const notificationKeys = [
    "generationCompleted",
    "generationFailed",
    "newFollowers",
    "newLikes",
    "newComments",
    "newReposts",
    "productUpdates",
    "promotionalEmails",
    "creditBalanceAlerts",
    "subscriptionReminders",
] as const;

const validUrl = (value: string): boolean => {
    try {
        return new URL(value).protocol === "https:";
    } catch {
        return false;
    }
};

const serverError = (res: Response, error: unknown) => {
    Sentry.captureException(error);
    return res.status(500).json({ message: "Internal server error" });
};

export const getUserSettings = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        await cleanupExpiredTemporaryProjects(userId);
        const settings = await prisma.userSettings.upsert({
            where: { userId },
            create: { userId },
            update: {},
        });
        res.json({ settings });
    } catch (error) {
        return serverError(res, error);
    }
};

export const updateUserSettings = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({ message: "Settings must be an object" });
    }

    const body = req.body as Record<string, unknown>;
    const data: Prisma.UserSettingsUpdateInput = {};
    const allowedKeys = new Set<string>([
        ...Object.keys(settingOptions),
        "accentColor",
        "language",
        "defaultVoiceAgentId",
        "creatorBio",
        "creatorPortfolioUrl",
        ...booleanSettings,
        "defaultVideoDuration",
        "defaultVoiceRate",
        "defaultVoicePitch",
        "autoDeleteDays",
        "creatorSocialLinks",
        "notificationPreferences",
        "notificationChannels",
        "enabledServices",
    ]);

    const unknownKey = Object.keys(body).find((key) => !allowedKeys.has(key));
    if (unknownKey) return res.status(400).json({ message: `Unsupported setting: ${unknownKey}` });

    for (const [key, options] of Object.entries(settingOptions)) {
        const value = body[key];
        if (value === undefined) continue;
        if (typeof value !== "string" || !options.includes(value as never)) {
            return res.status(400).json({ message: `Invalid value for ${key}` });
        }
        Object.assign(data, { [key]: value });
    }

    const stringSettings: StringSetting[] = [
        "accentColor",
        "language",
        "defaultVoiceAgentId",
        "creatorBio",
        "creatorPortfolioUrl",
    ];
    for (const key of stringSettings) {
        const value = body[key];
        if (value === undefined) continue;
        if (typeof value !== "string") return res.status(400).json({ message: `Invalid value for ${key}` });
        if (key === "accentColor" && !/^#[0-9a-fA-F]{6}$/.test(value)) {
            return res.status(400).json({ message: "Accent color must be a 6-digit hex value" });
        }
        if (key === "language" && !["en", "hi"].includes(value)) {
            return res.status(400).json({ message: "Unsupported language" });
        }
        if (key === "creatorBio" && value.length > 500) {
            return res.status(400).json({ message: "Creator bio must be at most 500 characters" });
        }
        if (key === "creatorPortfolioUrl" && value && !validUrl(value)) {
            return res.status(400).json({ message: "Portfolio URL must use HTTPS" });
        }
        if (key === "defaultVoiceAgentId" && value) {
            const agent = await prisma.voiceAgent.findFirst({
                where: { id: value, userId },
                select: { id: true },
            });
            if (!agent) return res.status(400).json({ message: "Selected voice agent was not found" });
        }
        Object.assign(data, { [key]: value });
    }

    for (const key of booleanSettings) {
        const value = body[key];
        if (value === undefined) continue;
        if (typeof value !== "boolean") return res.status(400).json({ message: `Invalid value for ${key}` });
        Object.assign(data, { [key]: value });
    }

    for (const key of ["defaultVideoDuration", "defaultVoiceRate", "defaultVoicePitch", "autoDeleteDays"] as const) {
        const value = body[key];
        if (value === undefined) continue;
        if (typeof value !== "number" || !Number.isFinite(value)) {
            return res.status(400).json({ message: `Invalid value for ${key}` });
        }
        if (key === "defaultVideoDuration" && (!Number.isInteger(value) || value < 3 || value > 30)) {
            return res.status(400).json({ message: "Video duration must be between 3 and 30 seconds" });
        }
        if (key === "defaultVoiceRate" && (value < 0.5 || value > 2)) {
            return res.status(400).json({ message: "Voice speed must be between 0.5 and 2" });
        }
        if (key === "defaultVoicePitch" && (value < 0.5 || value > 2)) {
            return res.status(400).json({ message: "Voice pitch must be between 0.5 and 2" });
        }
        if (key === "autoDeleteDays" && (!Number.isInteger(value) || ![0, 7, 30, 90].includes(value))) {
            return res.status(400).json({ message: "Automatic cleanup must be disabled or set to 7, 30, or 90 days" });
        }
        Object.assign(data, { [key]: value });
    }

    if (body.creatorSocialLinks !== undefined) {
        if (!body.creatorSocialLinks || typeof body.creatorSocialLinks !== "object" || Array.isArray(body.creatorSocialLinks)) {
            return res.status(400).json({ message: "Social links must be an object" });
        }
        const links = body.creatorSocialLinks as Record<string, unknown>;
        const allowedLinks = ["instagram", "youtube", "tiktok", "website"];
        if (Object.keys(links).some((key) => !allowedLinks.includes(key)) ||
            Object.values(links).some((value) => typeof value !== "string" || (value !== "" && !validUrl(value)))) {
            return res.status(400).json({ message: "Social links must be HTTPS URLs" });
        }
        data.creatorSocialLinks = links as Prisma.InputJsonObject;
    }

    if (body.notificationPreferences !== undefined) {
        if (!body.notificationPreferences || typeof body.notificationPreferences !== "object" || Array.isArray(body.notificationPreferences)) {
            return res.status(400).json({ message: "Notification preferences must be an object" });
        }
        const preferences = body.notificationPreferences as Record<string, unknown>;
        if (Object.keys(preferences).some((key) => !notificationKeys.includes(key as typeof notificationKeys[number])) ||
            Object.values(preferences).some((value) => typeof value !== "boolean")) {
            return res.status(400).json({ message: "Invalid notification preferences" });
        }
        data.notificationPreferences = preferences as Prisma.InputJsonObject;
    }

    if (body.notificationChannels !== undefined) {
        if (!body.notificationChannels || typeof body.notificationChannels !== "object" || Array.isArray(body.notificationChannels)) {
            return res.status(400).json({ message: "Notification channels must be an object" });
        }
        const channels = body.notificationChannels as Record<string, unknown>;
        const channelKeys = ["inApp", "email", "browserPush"];
        if (Object.keys(channels).some((key) => !channelKeys.includes(key)) ||
            Object.values(channels).some((value) => typeof value !== "boolean")) {
            return res.status(400).json({ message: "Invalid notification channels" });
        }
        data.notificationChannels = channels as Prisma.InputJsonObject;
    }

    if (body.enabledServices !== undefined) {
        if (!body.enabledServices || typeof body.enabledServices !== "object" || Array.isArray(body.enabledServices)) {
            return res.status(400).json({ message: "Connected services must be an object" });
        }
        const services = body.enabledServices as Record<string, unknown>;
        const serviceKeys = ["googleTts", "elevenLabs", "huggingFace"];
        if (Object.keys(services).some((key) => !serviceKeys.includes(key)) ||
            Object.values(services).some((value) => typeof value !== "boolean")) {
            return res.status(400).json({ message: "Invalid connected service settings" });
        }
        data.enabledServices = services as Prisma.InputJsonObject;
    }

    try {
        await prisma.userSettings.upsert({
            where: { userId },
            create: { userId },
            update: {},
        });
        const settings = await prisma.userSettings.update({ where: { userId }, data });
        res.json({ settings });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getCreditTransactions = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        await prisma.$transaction(async (tx) => {
            const existingOpeningBalance = await tx.creditTransaction.findUnique({
                where: { externalId: `opening_balance:${userId}` },
                select: { id: true },
            });
            if (existingOpeningBalance) return;

            const [user, history] = await Promise.all([
                tx.user.findUnique({ where: { id: userId }, select: { credits: true } }),
                tx.creditTransaction.aggregate({
                    where: { userId },
                    _sum: { amount: true },
                }),
            ]);
            if (!user) return;
            const openingBalance = user.credits - (history._sum.amount ?? 0);
            if (openingBalance !== 0) {
                await tx.creditTransaction.create({
                    data: {
                        userId,
                        amount: openingBalance,
                        type: "opening_balance",
                        description: "Credit balance when transaction history began",
                        externalId: `opening_balance:${userId}`,
                    },
                });
            }
        });
        const transactions = await prisma.creditTransaction.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 100,
            select: { id: true, type: true, amount: true, description: true, createdAt: true },
        });
        res.json({ transactions });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getBillingOverview = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const [user, subscriptions] = await Promise.all([
            prisma.user.findUnique({ where: { id: userId }, select: { credits: true } }),
            prisma.clerkSubscription.findMany({
                where: { userId },
                orderBy: { updatedAt: "desc" },
                select: { planSlug: true, status: true, periodEnd: true },
            }),
        ]);
        if (!user) return res.status(404).json({ message: "User not found" });
        const activeSubscription = subscriptions.find((subscription) =>
            subscription.status === "active" || subscription.status === "canceled" &&
            subscription.periodEnd !== null && subscription.periodEnd > new Date());
        res.json({
            credits: user.credits,
            currentPlan: activeSubscription?.planSlug || "free",
            subscriptions,
        });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getAccountDataExport = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        await cleanupExpiredTemporaryProjects(userId);
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                projects: true,
                voiceAgents: true,
                settings: true,
                subscriptions: true,
                creditTransactions: true,
                notifications: true,
                supportTickets: true,
                collections: { include: { projects: true } },
                followers: true,
                following: true,
                blockedUsers: true,
                blockedBy: true,
            },
        });
        if (!user) return res.status(404).json({ message: "Account data not found" });
        res.json({ exportedAt: new Date().toISOString(), data: user });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getStorageSummary = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        await cleanupExpiredTemporaryProjects(userId);
        const projects = await prisma.project.findMany({
            where: { userId },
            select: {
                uploadedImages: true,
                uploadedImageBytes: true,
                generatedImage: true,
                generatedImageBytes: true,
                generatedVideo: true,
                generatedVideoBytes: true,
                generatedAudio: true,
                generatedAudioBytes: true,
            },
        });
        const storageBytes = projects.reduce((total, project) =>
            total + project.uploadedImageBytes.reduce((sum, bytes) => sum + bytes, 0) +
            project.generatedImageBytes + project.generatedVideoBytes + project.generatedAudioBytes, 0);
        const assetCount = projects.reduce((total, project) =>
            total + project.uploadedImages.filter(Boolean).length +
            Number(Boolean(project.generatedImage)) +
            Number(Boolean(project.generatedVideo)) +
            Number(Boolean(project.generatedAudio)), 0);
        res.json({ projectCount: projects.length, assetCount, storageBytes });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getServiceStatus = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const [settings, user] = await Promise.all([
            prisma.userSettings.upsert({
                where: { userId },
                create: { userId },
                update: {},
            }),
            prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
        ]);
        if (!user) return res.status(404).json({ message: "User not found" });
        const enabled = settings.enabledServices as Record<string, boolean>;
        res.json({
            services: {
                googleTts: { configured: true, enabled: enabled.googleTts !== false },
                elevenLabs: { configured: Boolean(process.env.ELEVENLABS_API_KEY), enabled: enabled.elevenLabs !== false },
                huggingFace: { configured: Boolean(process.env.HUGGINGFACE_API_KEY), enabled: enabled.huggingFace !== false },
            },
        });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getNotifications = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 50,
        });
        res.json({ notifications });
    } catch (error) {
        return serverError(res, error);
    }
};

export const markNotificationsRead = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const notificationId = req.body?.notificationId;
    if (notificationId !== undefined && (typeof notificationId !== "string" || notificationId.length > 200)) {
        return res.status(400).json({ message: "Invalid notification id" });
    }
    try {
        const result = await prisma.notification.updateMany({
            where: { userId, ...(notificationId ? { id: notificationId } : {}), readAt: null },
            data: { readAt: new Date() },
        });
        res.json({ updated: result.count });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getBlockedUsers = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const blocks = await prisma.userBlock.findMany({
            where: { blockerId: userId },
            orderBy: { createdAt: "desc" },
            include: { blocked: { select: { id: true, name: true, image: true } } },
        });
        res.json({ blockedUsers: blocks.map((block) => ({ ...block.blocked, blockedAt: block.createdAt })) });
    } catch (error) {
        return serverError(res, error);
    }
};

export const blockUser = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { blockedId } = req.params as { blockedId: string };
    if (!blockedId || blockedId === userId || blockedId.length > 200) {
        return res.status(400).json({ message: "Invalid account to block" });
    }
    try {
        const target = await prisma.user.findUnique({ where: { id: blockedId }, select: { id: true } });
        if (!target) return res.status(404).json({ message: "User not found" });
        await prisma.$transaction([
            prisma.userBlock.upsert({
                where: { blockerId_blockedId: { blockerId: userId, blockedId } },
                create: { blockerId: userId, blockedId },
                update: {},
            }),
            prisma.userFollow.deleteMany({
                where: {
                    OR: [
                        { followerId: userId, followingId: blockedId },
                        { followerId: blockedId, followingId: userId },
                    ],
                },
            }),
        ]);
        res.status(201).json({ blocked: true });
    } catch (error) {
        return serverError(res, error);
    }
};

export const unblockUser = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { blockedId } = req.params as { blockedId: string };
    try {
        const result = await prisma.userBlock.deleteMany({ where: { blockerId: userId, blockedId } });
        res.json({ unblocked: result.count > 0 });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getSupportTickets = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const tickets = await prisma.supportTicket.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 50,
        });
        res.json({ tickets });
    } catch (error) {
        return serverError(res, error);
    }
};

export const createSupportTicket = async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { category, subject, message } = req.body ?? {};
    const categories = ["support", "bug", "feature"];
    if (typeof category !== "string" || !categories.includes(category) ||
        typeof subject !== "string" || subject.trim().length < 3 || subject.trim().length > 120 ||
        typeof message !== "string" || message.trim().length < 10 || message.trim().length > 5000) {
        return res.status(400).json({ message: "Provide a valid category, subject, and message" });
    }
    try {
        const ticket = await prisma.supportTicket.create({
            data: { userId, category, subject: subject.trim(), message: message.trim() },
        });
        res.status(201).json({ ticket });
    } catch (error) {
        return serverError(res, error);
    }
};
