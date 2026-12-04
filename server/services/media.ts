import { v2 as cloudinary } from "cloudinary";
import { prisma } from "../configs/prisma.js";

type CloudinaryAsset = { publicId: string; resourceType: "image" | "video" };

const getCloudinaryAsset = (assetUrl: string): CloudinaryAsset | null => {
    try {
        const parsed = new URL(assetUrl);
        if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return null;
        const parts = parsed.pathname.split("/").filter(Boolean);
        const resourceIndex = parts.findIndex((part) => part === "image" || part === "video");
        if (resourceIndex < 0 || parts[resourceIndex + 1] !== "upload") return null;
        const resourceType = parts[resourceIndex] as CloudinaryAsset["resourceType"];
        const deliveryParts = parts.slice(resourceIndex + 2);
        const versionIndex = deliveryParts.findIndex((part) => /^v\d+$/.test(part));
        if (versionIndex < 0) return null;
        const publicIdParts = deliveryParts.slice(versionIndex + 1);
        if (!publicIdParts.length) return null;

        const filenameIndex = publicIdParts.length - 1;
        const filename = publicIdParts[filenameIndex];
        publicIdParts[filenameIndex] = filename.replace(/\.[a-z0-9]+$/i, "");
        const publicId = publicIdParts.join("/");
        if (!publicId || publicId.includes("..")) return null;
        return { publicId, resourceType };
    } catch {
        return null;
    }
};

export const deleteCloudinaryAssets = async (assetUrls: string[]) => {
    const assets: CloudinaryAsset[] = [];
    for (const assetUrl of new Set(assetUrls.filter(Boolean))) {
        const parsed = new URL(assetUrl);
        if (parsed.hostname !== "res.cloudinary.com") continue;
        const asset = getCloudinaryAsset(assetUrl);
        if (!asset) throw new Error("Unsupported Cloudinary media URL");
        assets.push(asset);
    }

    for (const asset of assets) {
        const result = await cloudinary.uploader.destroy(asset.publicId, {
            resource_type: asset.resourceType,
            invalidate: true,
        });
        if (result.result !== "ok" && result.result !== "not found") {
            throw new Error(`Cloudinary could not delete ${asset.resourceType} media`);
        }
    }
};

export const cleanupExpiredTemporaryProjects = async (userId: string) => {
    const expiredProjects = await prisma.project.findMany({
        where: {
            userId,
            isSaved: false,
            temporaryExpiresAt: { lte: new Date() },
        },
        select: {
            id: true,
            uploadedImages: true,
            generatedImage: true,
            generatedVideo: true,
            generatedAudio: true,
        },
    });

    for (const project of expiredProjects) {
        await deleteCloudinaryAssets([
            ...project.uploadedImages,
            project.generatedImage,
            project.generatedVideo,
            project.generatedAudio,
        ]);
        await prisma.project.delete({ where: { id: project.id } });
    }

    return expiredProjects.length;
};
