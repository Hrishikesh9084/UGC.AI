import { Request, Response } from "express";
import * as Sentry from "@sentry/node";
import { prisma } from "../configs/prisma.js";
import { isAdminUserId } from "../middlewares/auth.js";

const adminUserSelect = {
    id: true,
    name: true,
    email: true,
    image: true,
    isVerified: true,
    createdAt: true,
} as const;

export const getAdminAccess = (req: Request, res: Response) => {
    const userId = req.auth().userId;
    res.json({ isAdmin: Boolean(userId && isAdminUserId(userId)) });
};

export const getAdminUsers = async (req: Request, res: Response) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search.length > 100) {
        return res.status(400).json({ message: "Search must be at most 100 characters" });
    }

    try {
        const users = await prisma.user.findMany({
            where: search ? {
                OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                ],
            } : undefined,
            select: adminUserSelect,
            orderBy: { createdAt: "desc" },
            take: 50,
        });
        res.json({ users });
    } catch (error) {
        Sentry.captureException(error);
        res.status(500).json({ message: "Unable to load users" });
    }
};

export const setUserVerification = async (req: Request, res: Response) => {
    const { userId } = req.params as { userId: string };
    const { isVerified } = req.body ?? {};
    if (!userId.trim() || userId.length > 200) {
        return res.status(400).json({ message: "Invalid user id" });
    }
    if (typeof isVerified !== "boolean") {
        return res.status(400).json({ message: "isVerified must be a boolean" });
    }

    try {
        const user = await prisma.user.update({
            where: { id: userId },
            data: { isVerified },
            select: adminUserSelect,
        });
        res.json({ user });
    } catch (error) {
        const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
        if (code === "P2025") return res.status(404).json({ message: "User not found" });
        Sentry.captureException(error);
        res.status(500).json({ message: "Unable to update verification status" });
    }
};
