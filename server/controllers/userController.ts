import { Request, Response } from "express";
import * as Sentry from "@sentry/node";
import { prisma } from "../configs/prisma.js";
import { getVideoEntitlement } from "../services/entitlements.js";
import { cleanupExpiredTemporaryProjects } from "../services/media.js";

// Get user credits
export const getUserCredits  = async (req: Request, res: Response) => {
    try {

        const { userId } = req.auth();

        if (!userId) { return res.status(401).json({ error: "Unauthorized" }) }

        const user = await prisma.user.findUnique({
            where: { id: userId }
        })

        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        res.json({ credits: user?.credits })

    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
        console.log(error)
    }
}

export const getUserEntitlements = async (req: Request, res: Response) => {
    try {
        const { userId } = req.auth();
        if (!userId) return res.status(401).json({ error: "Unauthorized" });
        res.json(await getVideoEntitlement(userId));
    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// const get all user projects
export const getAllProjects = async (req: Request, res: Response) => {
    try {

        const { userId } = req.auth();
        await cleanupExpiredTemporaryProjects(userId);
        const projects = await prisma.project.findMany({
            where: { userId, isSaved: true },
            orderBy: { createdAt: 'desc' }
        })

        res.json({ projects })

    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
        console.log(error)
    }
}

// get project by id
export const getProjectById = async (req: Request, res: Response) => {
    try {

        const { userId } = req.auth();
        const { projectId } = req.params as { projectId: string };

        const project = await prisma.project.findUnique({
            where: { id: projectId, userId },
        })

        if (!project) { return res.status(404).json({ error: "Project not found" }) }

        res.json({ project })

    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
        console.log(error)
    }

}

export const saveProject = async (req: Request, res: Response) => {
    try {
        const { userId } = req.auth();
        const { projectId } = req.params as { projectId: string };
        const project = await prisma.project.findFirst({
            where: { id: projectId, userId },
            select: { id: true },
        });
        if (!project) return res.status(404).json({ message: "Project not found" });
        await prisma.project.update({
            where: { id: project.id },
            data: { isSaved: true, temporaryExpiresAt: null },
        });
        res.json({ saved: true });
    } catch (error: unknown) {
        Sentry.captureException(error);
        res.status(500).json({ message: "Unable to save generation" });
    }
};

// publish / unpublish project
export const toggleProjectPublic = async (req: Request, res: Response) => {
    try {

        const { userId } = req.auth();
        const { projectId } = req.params as { projectId: string };

        const project = await prisma.project.findUnique({
            where: { id: projectId, userId },
        })

        if (!project) { return res.status(404).json({ error: "Project not found" }) }
        if (!project.isSaved) return res.status(403).json({ error: "Save this generation before publishing it" })

        if (!project?.generatedImage && !project?.generatedVideo) {
            return res.status(404).json({ error: "Image or video not generated" })
        }

        await prisma.project.update({
            where: { id: projectId },
            data: { isPublished: !project.isPublished }
        })

        res.json({ isPublished: !project.isPublished })

    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
        console.log(error)
    }
}