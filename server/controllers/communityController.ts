import { Request, Response } from "express";
import * as Sentry from "@sentry/node";
import { prisma } from "../configs/prisma.js";
import { createInAppNotification } from "../services/notifications.js";

const publicProjectSelect = {
    id: true,
    name: true,
    userId: true,
    productName: true,
    productDescription: true,
    userPrompt: true,
    aspectRatio: true,
    targetLength: true,
    uploadedImages: true,
    generatedImage: true,
    generatedVideo: true,
    generatedAudio: true,
    voiceScript: true,
    captions: true,
    isPublished: true,
    createdAt: true,
    updatedAt: true,
    user: {
        select: {
            id: true,
            name: true,
            image: true,
            isVerified: true,
            settings: {
                select: {
                    profileVisibility: true,
                    creatorBio: true,
                    creatorPortfolioUrl: true,
                    creatorSocialLinks: true,
                    allowComments: true,
                    allowFollowers: true,
                    allowReposts: true,
                    allowDownloads: true,
                },
            },
        },
    },
    _count: {
        select: {
            likes: true,
            bookmarks: true,
            views: true,
            comments: true,
            reposts: true,
        },
    },
} as const;

const getOptionalUserId = (req: Request): string | null => {
    try {
        return req.auth()?.userId || null;
    } catch {
        return null;
    }
};

const getRequiredUserId = (req: Request): string | null => {
    try {
        return req.auth()?.userId || null;
    } catch {
        return null;
    }
};

const validId = (value: unknown): value is string =>
    typeof value === "string" && value.trim().length > 0 && value.length <= 200;

async function addCommunityMetrics(projects: any[], userId: string | null) {
    const projectIds = projects.map((project) => project.id);
    const [likes, bookmarks, reposts] = userId && projectIds.length
        ? await Promise.all([
            prisma.projectLike.findMany({
                where: { userId, projectId: { in: projectIds } },
                select: { projectId: true },
            }),
            prisma.projectBookmark.findMany({
                where: { userId, projectId: { in: projectIds } },
                select: { projectId: true },
            }),
            prisma.projectRepost.findMany({
                where: { userId, projectId: { in: projectIds } },
                select: { projectId: true },
            }),
        ])
        : [[], [], []];
    const likedIds = new Set(likes.map((like) => like.projectId));
    const bookmarkedIds = new Set(bookmarks.map((bookmark) => bookmark.projectId));
    const repostedIds = new Set(reposts.map((repost) => repost.projectId));

    return projects.map(({ _count, ...project }) => {
        const { settings, ...creator } = project.user;
        return {
            ...project,
            user: {
                ...creator,
                bio: settings?.creatorBio || "",
                portfolioUrl: settings?.creatorPortfolioUrl || "",
                socialLinks: settings?.creatorSocialLinks || {},
            },
            likeCount: _count.likes,
            bookmarkCount: _count.bookmarks,
            viewCount: _count.views,
            commentCount: _count.comments,
            repostCount: _count.reposts,
            ...(userId ? {
                likedByMe: likedIds.has(project.id),
                bookmarkedByMe: bookmarkedIds.has(project.id),
                repostedByMe: repostedIds.has(project.id),
            } : {}),
        };
    });
}

async function filterVisibleProjects(projects: any[], viewerId: string | null) {
    let visibleProjects = projects.filter((project) => project.user.settings?.profileVisibility !== "private");
    if (!viewerId || !visibleProjects.length) return visibleProjects;

    const creatorIds = [...new Set(visibleProjects.map((project) => project.userId))];
    const blocks = await prisma.userBlock.findMany({
        where: {
            OR: [
                { blockerId: viewerId, blockedId: { in: creatorIds } },
                { blockedId: viewerId, blockerId: { in: creatorIds } },
            ],
        },
        select: { blockerId: true, blockedId: true },
    });
    const hiddenIds = new Set(blocks.flatMap((block) => [block.blockerId, block.blockedId]));
    visibleProjects = visibleProjects.filter((project) => !hiddenIds.has(project.userId));
    return visibleProjects;
}

function isConflict(error: unknown): boolean {
    const code = (error as { code?: string } | null)?.code;
    return code === "P2002" || code === "P2034";
}

function serverError(res: Response, error: unknown) {
    Sentry.captureException(error);
    return res.status(500).json({ message: "Internal server error" });
}

async function usersHaveBlock(userA: string, userB: string) {
    return Boolean(await prisma.userBlock.findFirst({
        where: {
            OR: [
                { blockerId: userA, blockedId: userB },
                { blockerId: userB, blockedId: userA },
            ],
        },
        select: { blockerId: true },
    }));
}

export const getAllPublishedProjects = async (req: Request, res: Response) => {
    try {
        const qValue = req.query.q;
        const aspectValue = req.query.aspectRatio;
        const sortValue = req.query.sort;
        const q = typeof qValue === "string" ? qValue.trim() : "";
        const aspectRatio = typeof aspectValue === "string" ? aspectValue.trim() : "";
        const sort = typeof sortValue === "string" ? sortValue : "recent";

        if ((qValue !== undefined && typeof qValue !== "string") ||
            (aspectValue !== undefined && typeof aspectValue !== "string")) {
            return res.status(400).json({ message: "Invalid query parameters" });
        }
        if (q.length > 200 || aspectRatio.length > 20 || !["recent", "popular"].includes(sort)) {
            return res.status(400).json({ message: "Invalid query parameters" });
        }

        const where = {
            isPublished: true,
            ...(aspectRatio ? { aspectRatio } : {}),
            ...(q ? {
                OR: [
                    { name: { contains: q, mode: "insensitive" as const } },
                    { productName: { contains: q, mode: "insensitive" as const } },
                    { productDescription: { contains: q, mode: "insensitive" as const } },
                ],
            } : {}),
        };
        const projects = await prisma.project.findMany({
            where,
            select: publicProjectSelect,
            orderBy: sort === "popular"
                ? [{ likes: { _count: "desc" } }, { createdAt: "desc" }]
                : { createdAt: "desc" },
        });

        const viewerId = getOptionalUserId(req);
        const visibleProjects = await filterVisibleProjects(projects, viewerId);
        res.json({ projects: await addCommunityMetrics(visibleProjects, viewerId) });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getReels = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const projects = await prisma.project.findMany({
            where: { isPublished: true, generatedVideo: { not: "" } },
            select: publicProjectSelect,
            orderBy: { createdAt: "desc" },
        });
        const visibleProjects = await filterVisibleProjects(projects, userId);
        res.json({ projects: await addCommunityMetrics(visibleProjects, userId) });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getPublishedProjectById = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params as { projectId: string };
        if (!validId(projectId)) {
            return res.status(400).json({ message: "Invalid project id" });
        }

        const project = await prisma.project.findFirst({
            where: { id: projectId, isPublished: true },
            select: publicProjectSelect,
        });
        if (!project) {
            return res.status(404).json({ message: "Published project not found" });
        }
        if (project.user.settings?.profileVisibility === "private") {
            return res.status(404).json({ message: "Published project not found" });
        }

        await prisma.projectView.create({ data: { projectId } });
        const metrics = await addCommunityMetrics([project], getOptionalUserId(req));
        metrics[0].viewCount = await prisma.projectView.count({ where: { projectId } });
        res.json({ project: metrics[0] });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getProjectComments = async (req: Request, res: Response) => {
    const { projectId } = req.params as { projectId: string };
    if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
    try {
        const project = await prisma.project.findFirst({
            where: { id: projectId, isPublished: true },
            select: { id: true, userId: true, user: { select: { settings: { select: { allowComments: true } } } } },
        });
        if (!project) return res.status(404).json({ message: "Published project not found" });
        const viewerId = getOptionalUserId(req);
        if (viewerId && await usersHaveBlock(viewerId, project.userId)) {
            return res.status(404).json({ message: "Published project not found" });
        }
        if (project.user.settings?.allowComments === false) return res.json({ comments: [] });

        const comments = await prisma.projectComment.findMany({
            where: { projectId },
            orderBy: { createdAt: "asc" },
            select: {
                id: true,
                content: true,
                createdAt: true,
                user: { select: { id: true, name: true, image: true, isVerified: true } },
            },
        });
        res.json({ comments });
    } catch (error) {
        return serverError(res, error);
    }
};

export const createProjectComment = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { projectId } = req.params as { projectId: string };
    const content = req.body?.content;
    if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
    if (typeof content !== "string" || !content.trim() || content.trim().length > 2000) {
        return res.status(400).json({ message: "Comment must be 1 to 2000 characters" });
    }
    try {
        const project = await prisma.project.findFirst({
            where: { id: projectId, isPublished: true },
            select: { id: true, userId: true, user: { select: { settings: { select: { allowComments: true } } } } },
        });
        if (!project) return res.status(404).json({ message: "Published project not found" });
        if (await usersHaveBlock(userId, project.userId)) {
            return res.status(404).json({ message: "Published project not found" });
        }
        if (project.user.settings?.allowComments === false) {
            return res.status(403).json({ message: "Comments are disabled for this creator" });
        }

        const comment = await prisma.projectComment.create({
            data: { projectId, userId, content: content.trim() },
            select: {
                id: true,
                content: true,
                createdAt: true,
                user: { select: { id: true, name: true, image: true, isVerified: true } },
            },
        });
        if (project.userId !== userId) {
            await createInAppNotification({
                userId: project.userId,
                preference: "newComments",
                title: "New comment",
                message: `${comment.user.name || "A creator"} commented on your project`,
                href: `/result/${projectId}`,
            });
        }
        res.status(201).json({ comment });
    } catch (error) {
        return serverError(res, error);
    }
};

export const toggleProjectRepost = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { projectId } = req.params as { projectId: string };
    if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
    try {
        const project = await prisma.project.findFirst({
            where: { id: projectId, isPublished: true },
            select: {
                id: true,
                userId: true,
                user: { select: { settings: { select: { allowReposts: true } } } },
            },
        });
        if (!project) return res.status(404).json({ message: "Published project not found" });
        if (await usersHaveBlock(userId, project.userId)) {
            return res.status(404).json({ message: "Published project not found" });
        }
        if (project.user.settings?.allowReposts === false) {
            return res.status(403).json({ message: "Reposts are disabled for this creator" });
        }

        const reposted = await prisma.$transaction(async (tx) => {
            const existing = await tx.projectRepost.findUnique({
                where: { userId_projectId: { userId, projectId } },
            });
            if (existing) {
                await tx.projectRepost.delete({
                    where: { userId_projectId: { userId, projectId } },
                });
                return false;
            }
            await tx.projectRepost.create({ data: { userId, projectId } });
            return true;
        }, { isolationLevel: "Serializable" });

        if (reposted && project.userId !== userId) {
            await createInAppNotification({
                userId: project.userId,
                preference: "newReposts",
                title: "Your project was reposted",
                message: "A creator reposted your project",
                href: `/result/${projectId}`,
            });
        }
        const repostCount = await prisma.projectRepost.count({ where: { projectId } });
        res.json({ reposted, repostCount });
    } catch (error) {
        if (isConflict(error)) return res.status(409).json({ message: "Please retry the interaction" });
        return serverError(res, error);
    }
};

export const toggleProjectLike = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    try {
        const { projectId } = req.params as { projectId: string };
        if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
        const project = await prisma.project.findFirst({
            where: { id: projectId, isPublished: true },
            select: { id: true, userId: true },
        });
        if (!project) return res.status(404).json({ message: "Published project not found" });
        if (await usersHaveBlock(userId, project.userId)) {
            return res.status(404).json({ message: "Published project not found" });
        }

        const liked = await prisma.$transaction(async (tx) => {
            const existing = await tx.projectLike.findUnique({
                where: { userId_projectId: { userId, projectId } },
            });
            if (existing) {
                await tx.projectLike.delete({ where: { userId_projectId: { userId, projectId } } });
                return false;
            }
            await tx.projectLike.create({ data: { userId, projectId } });
            return true;
        }, { isolationLevel: "Serializable" });

        if (liked && project.userId !== userId) {
            await createInAppNotification({
                userId: project.userId,
                preference: "newLikes",
                title: "New like",
                message: "A creator liked your project",
                href: `/result/${projectId}`,
            });
        }
        const likeCount = await prisma.projectLike.count({ where: { projectId } });
        res.json({ liked, likeCount });
    } catch (error) {
        if (isConflict(error)) return res.status(409).json({ message: "Please retry the interaction" });
        return serverError(res, error);
    }
};

export const toggleProjectBookmark = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    try {
        const { projectId } = req.params as { projectId: string };
        if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
        const project = await prisma.project.findFirst({
            where: { id: projectId, isPublished: true },
            select: { id: true, userId: true },
        });
        if (!project) return res.status(404).json({ message: "Published project not found" });
        if (await usersHaveBlock(userId, project.userId)) {
            return res.status(404).json({ message: "Published project not found" });
        }

        const bookmarked = await prisma.$transaction(async (tx) => {
            const existing = await tx.projectBookmark.findUnique({
                where: { userId_projectId: { userId, projectId } },
            });
            if (existing) {
                await tx.projectBookmark.delete({ where: { userId_projectId: { userId, projectId } } });
                return false;
            }
            await tx.projectBookmark.create({ data: { userId, projectId } });
            return true;
        }, { isolationLevel: "Serializable" });

        res.json({ bookmarked });
    } catch (error) {
        if (isConflict(error)) return res.status(409).json({ message: "Please retry the interaction" });
        return serverError(res, error);
    }
};

export const getUserBookmarks = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const bookmarks = await prisma.projectBookmark.findMany({
            where: { userId, project: { isPublished: true } },
            orderBy: { createdAt: "desc" },
            select: { project: { select: publicProjectSelect } },
        });
        const projects = await addCommunityMetrics(
            bookmarks.map((bookmark) => bookmark.project),
            userId,
        );
        res.json({ projects });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getUserCollections = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    try {
        const collections = await prisma.collection.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            include: {
                projects: {
                    where: {
                        project: {
                            OR: [
                                { isPublished: true },
                                { userId },
                            ],
                        },
                    },
                    orderBy: { addedAt: "desc" },
                    select: { addedAt: true, project: { select: publicProjectSelect } },
                },
            },
        });
        const allProjects = collections.flatMap((collection) =>
            collection.projects.map((link) => link.project),
        );
        const enrichedProjects = await addCommunityMetrics(allProjects, userId);
        const projectsById = new Map(enrichedProjects.map((project) => [project.id, project]));

        res.json({
            collections: collections.map(({ projects, ...collection }) => ({
                ...collection,
                projects: projects.map(({ addedAt, project }) => ({
                    ...projectsById.get(project.id),
                    addedAt,
                })),
            })),
        });
    } catch (error) {
        return serverError(res, error);
    }
};

export const createUserCollection = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const name = req.body?.name;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
        return res.status(400).json({ message: "Collection name must be 1 to 80 characters" });
    }
    try {
        const collection = await prisma.collection.create({
            data: { userId, name: name.trim() },
        });
        res.status(201).json({ collection });
    } catch (error) {
        if (isConflict(error)) return res.status(409).json({ message: "Collection name already exists" });
        return serverError(res, error);
    }
};

export const addProjectToCollection = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { collectionId } = req.params as { collectionId: string };
    const { projectId } = req.body ?? {};
    if (!validId(collectionId) || !validId(projectId)) {
        return res.status(400).json({ message: "Valid collectionId and projectId are required" });
    }
    try {
        const collection = await prisma.collection.findFirst({
            where: { id: collectionId, userId },
            select: { id: true },
        });
        if (!collection) return res.status(404).json({ message: "Collection not found" });

        const project = await prisma.project.findFirst({
            where: {
                id: projectId,
                OR: [
                    { isPublished: true },
                    { userId },
                ],
            },
            select: { id: true },
        });
        if (!project) return res.status(404).json({ message: "Project not found" });

        await prisma.collectionProject.upsert({
            where: { collectionId_projectId: { collectionId, projectId } },
            update: {},
            create: { collectionId, projectId },
        });
        res.json({ collectionId, projectId });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getPublicUserProfile = async (req: Request, res: Response) => {
    try {
        const { userId } = req.params as { userId: string };
        if (!validId(userId)) return res.status(400).json({ message: "Invalid user id" });
        const [profile, projects] = await Promise.all([
            prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    name: true,
                    image: true,
                    isVerified: true,
                    settings: {
                        select: {
                            profileVisibility: true,
                            creatorBio: true,
                            creatorPortfolioUrl: true,
                            creatorSocialLinks: true,
                        },
                    },
                    _count: { select: { followers: true, following: true } },
                },
            }),
            prisma.project.findMany({
                where: { userId, isPublished: true },
                select: publicProjectSelect,
                orderBy: { createdAt: "desc" },
            }),
        ]);
        if (!profile) return res.status(404).json({ message: "User not found" });

        const viewerId = getOptionalUserId(req);
        if (viewerId && viewerId !== userId && await usersHaveBlock(viewerId, userId)) {
            return res.status(404).json({ message: "User not found" });
        }
        if (profile.settings?.profileVisibility === "private" && viewerId !== userId) {
            return res.status(404).json({ message: "User not found" });
        }
        const isFollowing = viewerId && viewerId !== userId
            ? Boolean(await prisma.userFollow.findUnique({
                where: { followerId_followingId: { followerId: viewerId, followingId: userId } },
                select: { followerId: true },
            }))
            : false;
        const { _count, settings, ...user } = profile;
        res.json({
            user: {
                ...user,
                bio: settings?.creatorBio || "",
                portfolioUrl: settings?.creatorPortfolioUrl || "",
                socialLinks: settings?.creatorSocialLinks || {},
            },
            projects: await addCommunityMetrics(projects, viewerId),
            followerCount: _count.followers,
            followingCount: _count.following,
            isFollowing,
        });
    } catch (error) {
        return serverError(res, error);
    }
};

export const toggleUserFollow = async (req: Request, res: Response) => {
    const followerId = getRequiredUserId(req);
    if (!followerId) return res.status(401).json({ message: "Unauthorized" });
    const { userId: followingId } = req.params as { userId: string };
    if (!validId(followingId)) return res.status(400).json({ message: "Invalid user id" });
    if (followerId === followingId) {
        return res.status(400).json({ message: "You cannot follow yourself" });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: followingId },
            select: {
                id: true,
                settings: { select: { profileVisibility: true, allowFollowers: true } },
            },
        });
        if (!user) return res.status(404).json({ message: "User not found" });
        if (user.settings?.profileVisibility === "private") {
            return res.status(403).json({ message: "This creator's profile is private" });
        }
        if (user.settings?.allowFollowers === false) {
            return res.status(403).json({ message: "This creator is not accepting followers" });
        }
        const blocked = await prisma.userBlock.findFirst({
            where: {
                OR: [
                    { blockerId: followerId, blockedId: followingId },
                    { blockerId: followingId, blockedId: followerId },
                ],
            },
            select: { blockerId: true },
        });
        if (blocked) return res.status(403).json({ message: "Follow is not available" });

        const following = await prisma.$transaction(async (tx) => {
            const existing = await tx.userFollow.findUnique({
                where: { followerId_followingId: { followerId, followingId } },
            });
            if (existing) {
                await tx.userFollow.delete({
                    where: { followerId_followingId: { followerId, followingId } },
                });
                return false;
            }
            await tx.userFollow.create({ data: { followerId, followingId } });
            return true;
        }, { isolationLevel: "Serializable" });

        if (following) {
            await createInAppNotification({
                userId: followingId,
                preference: "newFollowers",
                title: "New follower",
                message: "A creator started following you",
                href: `/creator/${followerId}`,
            });
        }
        const followerCount = await prisma.userFollow.count({ where: { followingId } });
        res.json({ following, followerCount });
    } catch (error) {
        if (isConflict(error)) return res.status(409).json({ message: "Please retry the interaction" });
        return serverError(res, error);
    }
};

export const updateProjectCaptions = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { projectId } = req.params as { projectId: string };
    const { captions } = req.body ?? {};
    if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
    if (typeof captions !== "string" || captions.length > 50000) {
        return res.status(400).json({ message: "Captions must be a string of at most 50000 characters" });
    }
    try {
        const project = await prisma.project.findFirst({
            where: { id: projectId, userId },
            select: { id: true },
        });
        if (!project) return res.status(404).json({ message: "Project not found" });
        await prisma.project.update({
            where: { id: projectId },
            data: { captions },
        });
        res.json({ captions });
    } catch (error) {
        return serverError(res, error);
    }
};

export const getProjectAnalytics = async (req: Request, res: Response) => {
    const userId = getRequiredUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const { projectId } = req.params as { projectId: string };
    if (!validId(projectId)) return res.status(400).json({ message: "Invalid project id" });
    try {
        const project = await prisma.project.findFirst({
            where: { id: projectId, userId },
            select: { id: true },
        });
        if (!project) return res.status(404).json({ message: "Project not found" });
        const [viewCount, likeCount, bookmarkCount] = await Promise.all([
            prisma.projectView.count({ where: { projectId } }),
            prisma.projectLike.count({ where: { projectId } }),
            prisma.projectBookmark.count({ where: { projectId } }),
        ]);
        res.json({ viewCount, likeCount, bookmarkCount });
    } catch (error) {
        return serverError(res, error);
    }
};
