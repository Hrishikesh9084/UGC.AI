import * as Sentry from "@sentry/node";
import { prisma } from "../configs/prisma.js";

type InAppNotification = {
    userId: string;
    preference: string;
    title: string;
    message: string;
    href?: string;
};

export const createInAppNotification = async ({
    userId,
    preference,
    title,
    message,
    href = "",
}: InAppNotification) => {
    try {
        const settings = await prisma.userSettings.findUnique({
            where: { userId },
            select: { notificationPreferences: true, notificationChannels: true },
        });
        const preferences = settings?.notificationPreferences as Record<string, boolean> | undefined;
        const channels = settings?.notificationChannels as { inApp?: boolean } | undefined;
        if (preferences?.[preference] === false || channels?.inApp === false) return;

        await prisma.notification.create({
            data: { userId, type: preference, title, message, href },
        });
    } catch (error) {
        Sentry.captureException(error);
    }
};
