import { prisma } from "../configs/prisma.js";

export type VideoQuality = "480p" | "720p" | "1080p";
type MaximumVideoQuality = "480p" | "1080p";

export const getVideoEntitlement = async (userId: string): Promise<{
    isPremium: boolean;
    maxVideoQuality: MaximumVideoQuality;
}> => {
    const now = new Date();
    const activeSubscription = await prisma.clerkSubscription.findFirst({
        where: {
            userId,
            planSlug: { in: ["pro", "premium"] },
            OR: [
                {
                    status: "active",
                    OR: [
                        { periodEnd: null },
                        { periodEnd: { gt: now } },
                    ],
                },
                {
                    status: "canceled",
                    periodEnd: { gt: now },
                },
            ],
        },
        select: { id: true },
    });
    const isPremium = Boolean(activeSubscription);

    return {
        isPremium,
        maxVideoQuality: isPremium ? "1080p" : "480p",
    };
};
