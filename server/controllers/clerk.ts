import { Request, Response } from "express";
import { verifyWebhook } from "@clerk/express/webhooks";
import { prisma } from "../configs/prisma.js";
import * as Sentry from "@sentry/node";

const getDisplayName = (data: any) => {
    const firstName = (data?.first_name || '').trim();
    const lastName = (data?.last_name || '').trim();
    const fullName = `${firstName} ${lastName}`.trim();

    if (fullName) return fullName;

    const primaryEmail = data?.email_addresses?.[0]?.email_address || '';
    if (primaryEmail) {
        return primaryEmail.split('@')[0];
    }

    return 'User';
}

<<<<<<< HEAD
const normalizeSubscriptionStatus = (status: unknown): string | null => {
    if (typeof status === "string") return status.toLowerCase().replace(/-/g, "_");
    return null;
};

const eventStatus = (type: string): string | null => {
    const statusByEvent: Record<string, string> = {
        active: "active",
        pastDue: "past_due",
        canceled: "canceled",
        ended: "ended",
        expired: "expired",
        abandoned: "abandoned",
        incomplete: "incomplete",
        upcoming: "upcoming",
    };
    const parts = type.split(".");
    return statusByEvent[parts[parts.length - 1]] || null;
};

const toDate = (timestamp: unknown): Date | null => {
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return null;
    const date = new Date(timestamp < 1_000_000_000_000 ? timestamp * 1000 : timestamp);
    return Number.isNaN(date.getTime()) ? null : date;
};

const syncSubscriptionState = async (type: string, data: any) => {
    const isItemEvent = type.startsWith("subscriptionItem.");
    const items = isItemEvent
        ? [data]
        : (Array.isArray(data?.items) ? data.items
            : Array.isArray(data?.subscription_items) ? data.subscription_items : []);
    const clerkUserId = data?.payer?.user_id || data?.user_id;
    const parentSubscriptionId = isItemEvent ? null : data?.id;
    const parentStatus = normalizeSubscriptionStatus(data?.status);
    const statusFromEvent = eventStatus(type);

    if (!items.length) {
        if (!isItemEvent && typeof parentSubscriptionId === "string" && parentSubscriptionId) {
            await prisma.clerkSubscription.updateMany({
                where: { clerkSubscriptionId: parentSubscriptionId },
                data: {
                    status: parentStatus && parentStatus !== "active"
                        ? parentStatus
                        : "ended",
                },
            });
        }
        return;
    }

    if (typeof clerkUserId === "string" && clerkUserId) {
        const payer = data?.payer || {};
        const name = `${payer.first_name || ""} ${payer.last_name || ""}`.trim()
            || payer.email?.split("@")[0]
            || "User";
        await prisma.user.upsert({
            where: { id: clerkUserId },
            update: {},
            create: {
                id: clerkUserId,
                email: payer.email || "",
                name,
                image: "",
            },
        });
    }

    const itemIds: string[] = [];
    for (const item of items) {
        if (typeof item?.id !== "string" || !item.id) continue;
        itemIds.push(item.id);

        const hasPlanSlug = typeof item?.plan?.slug === "string";
        const planSlug = hasPlanSlug ? item.plan.slug.toLowerCase() : "";
        const itemStatus = normalizeSubscriptionStatus(item?.status) || statusFromEvent;
        const status = !isItemEvent && parentStatus && parentStatus !== "active"
            ? parentStatus
            : itemStatus || parentStatus || "incomplete";
        const periodEnd = toDate(item?.period_end);
        const update: Record<string, unknown> = { status };
        if (hasPlanSlug) update.planSlug = planSlug;
        if (Object.prototype.hasOwnProperty.call(item, "period_end")) update.periodEnd = periodEnd;
        if (parentSubscriptionId) update.clerkSubscriptionId = parentSubscriptionId;

        if (typeof clerkUserId === "string" && clerkUserId) {
            await prisma.clerkSubscription.upsert({
                where: { id: item.id },
                update,
                create: {
                    id: item.id,
                    userId: clerkUserId,
                    clerkSubscriptionId: parentSubscriptionId || null,
                    planSlug,
                    status,
                    periodEnd,
                },
            });
        } else {
            await prisma.clerkSubscription.updateMany({
                where: { id: item.id },
                data: update,
            });
        }
    }

    if (!isItemEvent && typeof parentSubscriptionId === "string" && parentSubscriptionId) {
        await prisma.clerkSubscription.updateMany({
            where: {
                clerkSubscriptionId: parentSubscriptionId,
                ...(itemIds.length ? { id: { notIn: itemIds } } : {}),
            },
            data: {
                status: parentStatus && parentStatus !== "active" ? parentStatus : "ended",
            },
        });
    }
};
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

const clerkWebhooks = async (req: Request, res: Response) => {
    try {

        const evt: any = await verifyWebhook(req)
        // Getting data from different events
        const { data, type } = evt;

        // Switch cases for different Event
        switch (type) {
            case "user.created": {
<<<<<<< HEAD
                await prisma.user.upsert({
                    where: { id: data.id },
                    update: {
                        email: data?.email_addresses?.[0]?.email_address || "",
                        name: getDisplayName(data),
                        image: data?.image_url || "",
                    },
                    create: {
                        id: data.id,
                        email: data?.email_addresses?.[0]?.email_address || "",
                        name: getDisplayName(data),
                        image: data?.image_url || "",
                    },
=======
                await prisma.user.create({
                    data: {
                        id: data.id,
                        email: data?.email_addresses[0]?.email_address,
                        name: getDisplayName(data),
                        image: data?.image_url,
                    }
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                })
                break;
            }

            case "user.updated": {
                await prisma.user.update({
                    where: {
                        id: data.id
                    },
                    data: {
                        id: data.id,
<<<<<<< HEAD
                        email: data?.email_addresses?.[0]?.email_address || "",
                        name: getDisplayName(data),
                        image: data?.image_url || "",
=======
                        email: data?.email_addresses[0]?.email_address,
                        name: getDisplayName(data),
                        image: data?.image_url,
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                    }
                })
                break;
            }

            case "user.deleted": {
                await prisma.user.delete({ where: { id: data.id } })
                break;
            }

            case "paymentAttempt.updated": {
                if ((data.charge_type === "recurring" || data.charge_type === "checkout") && data.status === "paid") {
                    const credits = { pro: 80, premium: 240, }
                    const clerkUserId = data?.payer?.user_id;
                    const planId: keyof typeof credits = data?.subscription_items?.[0]?.plan?.slug;

                    if (planId !== "pro" && planId !== 'premium') {
                        return res.status(400).json({ message: "Invalid plan" });
                    }

                    console.log(planId)

                    await prisma.user.update({
                        where: { id: clerkUserId },
                        data: {
                            credits: { increment: credits[planId] },
                        }
                    })
                }
                break;
            }
            default:
<<<<<<< HEAD
                if (type.startsWith("subscription.") || type.startsWith("subscriptionItem.")) {
                    await syncSubscriptionState(type, data);
                }
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                break;
        }

        res.json({ message: 'Webhook received successfully : ' + type });

    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
    }
}

export default clerkWebhooks;