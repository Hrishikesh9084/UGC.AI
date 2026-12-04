import * as Sentry from "@sentry/node";
import { prisma } from "../configs/prisma.js";
export const createInAppNotification = async ({ userId, preference, title, message, href = "", }) => {
    try {
        const settings = await prisma.userSettings.findUnique({
            where: { userId },
            select: { notificationPreferences: true, notificationChannels: true },
        });
        const preferences = settings?.notificationPreferences;
        const channels = settings?.notificationChannels;
        if (preferences?.[preference] === false || channels?.inApp === false)
            return;
        await prisma.notification.create({
            data: { userId, type: preference, title, message, href },
        });
    }
    catch (error) {
        Sentry.captureException(error);
    }
};
