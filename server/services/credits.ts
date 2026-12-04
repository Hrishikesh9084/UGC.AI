import { prisma } from "../configs/prisma.js";
import { createInAppNotification } from "./notifications.js";

type CreditChange = {
    userId: string;
    amount: number;
    type: string;
    description: string;
    externalId: string;
    projectId?: string;
};

const isUniqueConflict = (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: string }).code === "P2002";

export const applyCreditChange = async (change: CreditChange): Promise<boolean> => {
    try {
        const result = await prisma.$transaction(async (tx) => {
            const existing = await tx.creditTransaction.findUnique({
                where: { externalId: change.externalId },
                select: { id: true },
            });
            if (existing) return { succeeded: true, applied: false };

            if (change.amount < 0) {
                const updated = await tx.user.updateMany({
                    where: { id: change.userId, credits: { gte: Math.abs(change.amount) } },
                    data: { credits: { decrement: Math.abs(change.amount) } },
                });
                if (!updated.count) return { succeeded: false, applied: false };
            } else if (change.amount > 0) {
                await tx.user.update({
                    where: { id: change.userId },
                    data: { credits: { increment: change.amount } },
                });
            } else {
                throw new Error("Credit changes must not be zero");
            }

            await tx.creditTransaction.create({
                data: {
                    userId: change.userId,
                    amount: change.amount,
                    type: change.type,
                    description: change.description,
                    externalId: change.externalId,
                    projectId: change.projectId,
                },
            });
            return { succeeded: true, applied: true };
        });
        if (result.applied && change.amount < 0) {
            const user = await prisma.user.findUnique({
                where: { id: change.userId },
                select: { credits: true },
            });
            if (user && user.credits <= 10) {
                await createInAppNotification({
                    userId: change.userId,
                    preference: "creditBalanceAlerts",
                    title: "Credit balance is low",
                    message: `You have ${user.credits} credits remaining`,
                    href: "/plans",
                });
            }
        }
        return result.succeeded;
    } catch (error) {
        if (isUniqueConflict(error)) return true;
        throw error;
    }
};
