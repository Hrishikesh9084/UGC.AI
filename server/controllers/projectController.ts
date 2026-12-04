import { Request, Response } from "express";
import * as Sentry from '@sentry/node'
import { prisma } from "../configs/prisma.js";
import { v2 as cloudinary } from 'cloudinary';
import { GenerateContentConfig, HarmBlockThreshold, HarmCategory } from '@google/genai';
import { randomUUID } from 'node:crypto';
import fs from 'fs';
import path from 'path'
import os from 'os'
import ai from "../configs/ai.js";
import axios from "axios";
import { getVideoEntitlement, VideoQuality } from "../services/entitlements.js";
import { applyCreditChange } from "../services/credits.js";
import { deleteCloudinaryAssets } from "../services/media.js";
import { createInAppNotification } from "../services/notifications.js";

const loadImage = (path: string, mimeType: string) => {
    return {
        inlineData: {
            data: fs.readFileSync(path).toString('base64'),
            mimeType,
        }
    }
}

// create project
export const createProject = async (req: Request, res: Response) => {

    let tempProjectId: string | null = null;
    const { userId } = req.auth();
    let isCreditDeducted = false;
    const chargeId = `generation:image:${randomUUID()}`;

    const {
        name = 'New Project',
        aspectRatio,
        userPrompt,
        productName,
        productDescription,
        targetLength = 5,
        generatedAudio,
        voiceScript = '',
        captions = '',
    } = req.body;

    const images: any = req.files;

    if (!Array.isArray(images) || images.length < 2 || !productName) {
        return res.status(400).json({ message: "Please provide at least 2 images." });
    }
    if (typeof voiceScript !== 'string' || voiceScript.length > 50000 ||
        typeof captions !== 'string' || captions.length > 50000) {
        return res.status(400).json({ message: 'voiceScript and captions must be strings of at most 50000 characters.' });
    }

    try {
        isCreditDeducted = await applyCreditChange({
            userId,
            amount: -5,
            type: "image_generation",
            description: "AI image generation",
            externalId: chargeId,
        });
    } catch (error) {
        Sentry.captureException(error);
        return res.status(500).json({ message: "Unable to update credit balance" });
    }
    if (!isCreditDeducted) return res.status(402).json({ message: 'Insufficient credits' });

    try {
        const settings = await prisma.userSettings.findUnique({ where: { userId } });
        const effectiveAspectRatio = aspectRatio === "16:9" ? "16:9" : settings?.defaultAspectRatio || "9:16";
        const isSaved = settings?.autoSaveGenerations !== false;
        const temporaryExpiresAt = !isSaved && settings && settings.autoDeleteDays > 0
            ? new Date(Date.now() + settings.autoDeleteDays * 24 * 60 * 60 * 1000)
            : null;

        const uploadedImageResults = await Promise.all(images.map(async (item: any) =>
            cloudinary.uploader.upload(item.path, { resource_type: 'image' })
        ));
        const uploadedImages = uploadedImageResults.map((result) => result.secure_url);
        const uploadedImageBytes = uploadedImageResults.map((result) => result.bytes);
        let audioUrl = "";
        let audioBytes = 0;
        if (generatedAudio) {
            if (generatedAudio.startsWith('data:audio')) {
                const uploadResult = await cloudinary.uploader.upload(generatedAudio, { resource_type: 'video' }); // Cloudinary treats audio as video
                audioUrl = uploadResult.secure_url;
                audioBytes = uploadResult.bytes;
            } else {
                audioUrl = generatedAudio;
            }
        }

        const project = await prisma.project.create({
            data: {
                name,
                userId,
                productName,
                productDescription,
                userPrompt,
                aspectRatio: effectiveAspectRatio,
                targetLength: parseInt(targetLength),
                uploadedImages,
                uploadedImageBytes,
                generatedAudio: audioUrl,
                generatedAudioBytes: audioBytes,
                voiceScript,
                captions: captions || (settings?.autoGenerateCaptions ? voiceScript : ""),
                isSaved,
                temporaryExpiresAt,
                isPublished: false,
                isGenerating: true
            }
        })

        tempProjectId = project.id;
        await prisma.creditTransaction.update({
            where: { externalId: chargeId },
            data: { projectId: project.id },
        });

        const model = settings?.defaultImageModel || 'gemini-3-pro-image-preview';

        const generationConfig: GenerateContentConfig = {
            maxOutputTokens: 32768,
            temperature: 1,
            topP: 0.95,
            responseModalities: ["IMAGE"],
            imageConfig: {
                aspectRatio: aspectRatio || '9:16',
                imageSize: settings?.defaultImageQuality === "hd" ? '2K' : '1K',
            },
            safetySettings: [
                {
                    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
                    threshold: HarmBlockThreshold.OFF,
                },
                {
                    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
                    threshold: HarmBlockThreshold.OFF,
                },
                {
                    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
                    threshold: HarmBlockThreshold.OFF,
                },
            ]
        }

        // Image to base64 structure for ai prompt
        const img1base64 = loadImage(images[0].path, images[0].mimetype)
        const img2base64 = loadImage(images[1].path, images[1].mimetype)

        const prompt = {
            text: `Combine the person and Proudest into a realistic photo.
             Make the person naturally hold or use the product.
            Match lighting, shadows, tails and Perspective.
            Make the person stand in professional studio lighting. 
            OutPut ecommerce-quality photo relistic imagery ${userPrompt}`
        }

        // Generate image using google gen ai
        const response: any = await ai.models.generateContent({
            model,
            contents: [img1base64, img2base64, prompt],
            config: generationConfig,
        })

        // check if response is vaild
        if (!response?.candidates?.[0]?.content?.parts) {
            throw new Error('Unexpected response');
        }

        const parts = response.candidates[0].content.parts;

        let finalBuffer: Buffer | null = null

        for (const part of parts) {
            if (part.inlineData) {
                finalBuffer = Buffer.from(part.inlineData.data, 'base64')
            }
        }

        if (!finalBuffer) {
            throw new Error('Failed to generate image');
        }

        const base64Image = `data:image/png;base64,${finalBuffer.toString('base64')}`;

        const uploadResult = await cloudinary.uploader.upload(base64Image, { resource_type: 'image' })

        await prisma.project.update({
            where: { id: project.id },
            data: {
                generatedImage: uploadResult.secure_url,
                generatedImageBytes: uploadResult.bytes,
                isPublished: isSaved && settings?.defaultPublishingVisibility === "public",
                isGenerating: false
            }
        })

        await createInAppNotification({
            userId,
            preference: "generationCompleted",
            title: "Image generation complete",
            message: `${name} is ready to view`,
            href: `/result/${project.id}`,
        });
        res.json({ projectId: project.id })

    } catch (error: any) {
        if (tempProjectId) {
            // Update project status and error message
            await prisma.project.update({
                where: {
                    id: tempProjectId,
                },
                data: { isGenerating: false, error: error.message }
            })
        }
        if (isCreditDeducted) {
            // add credit back
            await applyCreditChange({
                userId,
                amount: 5,
                type: "generation_refund",
                description: "Refund: failed image generation",
                externalId: `refund:${chargeId}`,
                projectId: tempProjectId || undefined,
            });
        }
        await createInAppNotification({
            userId,
            preference: "generationFailed",
            title: "Image generation failed",
            message: "Your generation failed and the credits were refunded when applicable.",
            href: tempProjectId ? `/result/${tempProjectId}` : "/my-generation",
        });
        Sentry.captureException(error);
        console.log(error)
        res.status(500).json({ message: error.message });
    }
}

// Create video
export const createVideo = async (req: Request, res: Response) => {

    const { userId } = req.auth();
    const { projectId } = req.body as { projectId: string };
    if (typeof projectId !== "string" || projectId.length > 200) {
        return res.status(400).json({ message: "Invalid project id" });
    }

    const project = await prisma.project.findFirst({ where: { id: projectId, userId } });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (project.isGenerating) return res.status(409).json({ message: 'A generation is already in progress' });
    if (project.generatedVideo) return res.status(409).json({ message: 'Video already generated' });
    if (!project.generatedImage) return res.status(400).json({ message: 'Generated image not found' });

    const chargeId = `generation:video:${randomUUID()}`;
    let isCreditDeducted = false;
    try {
        isCreditDeducted = await applyCreditChange({
            userId,
            projectId,
            amount: -10,
            type: "video_generation",
            description: "AI video generation",
            externalId: chargeId,
        });
    } catch (error) {
        Sentry.captureException(error);
        return res.status(500).json({ message: "Unable to update credit balance" });
    }
    if (!isCreditDeducted) return res.status(402).json({ message: 'Insufficient credits' });

    try {
        const settings = await prisma.userSettings.findUnique({ where: { userId } });

        await prisma.project.update({
            where: { id: projectId },
            data: { isGenerating: true }
        })

        const prompt = ` Make the person showcase the product which is ${project.productName} ${project.productDescription && `and Product Description: ${project.productDescription}`}`

        const model = settings?.defaultVideoModel || 'veo-3.1-generate-preview';

        const image = await axios.get(project.generatedImage, { responseType: 'arraybuffer' });

        const imageBytes: any = Buffer.from(image.data)
        const { maxVideoQuality } = await getVideoEntitlement(userId);
        const requestedQuality = settings?.defaultVideoQuality || "720p";
        const generationResolution = requestedQuality === "1080p" && maxVideoQuality === "1080p"
            ? "1080p"
            : "720p";
        let operation: any = await ai.models.generateVideos({
            model,
            prompt,
            image: {
                imageBytes: imageBytes.toString('base64'),
                mimeType: 'image/png',
            },
            config: {
                aspectRatio: project?.aspectRatio || '9:16',
                numberOfVideos: 1,
                resolution: generationResolution,
                durationSeconds: project.targetLength,
            }
        })

        while (!operation.done) {
            console.log("Waiting for video generation to complete...")
            await new Promise((resolve) => setTimeout(resolve, 10000));
            operation = await ai.operations.getVideosOperation({
                operation: operation,
            })
        }

        const filename = `${userId}-${Date.now()}.mp4`;
        const videosDir = path.join(os.tmpdir(), 'videos');
        const filepath = path.join(videosDir, filename);

        fs.mkdirSync(videosDir, { recursive: true });

        if (!operation.response || !operation.response.generatedVideos || operation.response.generatedVideos.length === 0) {
            let errorMessage = 'Video generation failed';
            if (operation.response && operation.response.raiMediaFilteredReason && operation.response.raiMediaFilteredReason.length > 0) {
                errorMessage = `Video generation failed due to content filtering: ${operation.response.raiMediaFilteredReason[0]}`;
                console.error('Video generation failed due to RAI filters. Reason:', operation.response.raiMediaFilteredReason[0]);
            }
            console.error('Video generation failed. Full operation object:', JSON.stringify(operation, null, 2));
            throw new Error(errorMessage);
        }

        //  Download the video
        await ai.files.download({
            file: operation.response.generatedVideos[0].video,
            downloadPath: filepath
        })

        const uplaodResult = await cloudinary.uploader.upload(filepath, {
            resource_type: 'video',
        })

        await prisma.project.update({
            where: { id: project.id },
            data: {
                generatedVideo: uplaodResult.secure_url,
                generatedVideoBytes: uplaodResult.bytes,
                isGenerating: false
            }
        })

        await createInAppNotification({
            userId,
            preference: "generationCompleted",
            title: "Video generation complete",
            message: `${project.name} is ready to view`,
            href: `/result/${project.id}`,
        });
        // Remove video file from disk after uplaod
        fs.unlinkSync(filepath);

        res.json({ message: 'Video generated successfully', videoUrl: uplaodResult.secure_url });

    } catch (error: any) {

        // Update project status and error message
        await prisma.project.update({
            where: {
                id: projectId, userId
            },
            data: { isGenerating: false, error: error.message }
        })
        if (isCreditDeducted) {
            await applyCreditChange({
                userId,
                projectId,
                amount: 10,
                type: "generation_refund",
                description: "Refund: failed video generation",
                externalId: `refund:${chargeId}`,
            })
        }
        await createInAppNotification({
            userId,
            preference: "generationFailed",
            title: "Video generation failed",
            message: "Your video generation failed and credits were refunded when applicable.",
            href: `/result/${projectId}`,
        });
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
    }
}

const getCloudinaryImagePublicId = (imageUrl: string): string | null => {
    try {
        const parsed = new URL(imageUrl);
        if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return null;
        const parts = parsed.pathname.split("/").filter(Boolean);
        const imageIndex = parts.indexOf("image");
        if (imageIndex < 0 || parts[imageIndex + 1] !== "upload") return null;
        const deliveryParts = parts.slice(imageIndex + 2);
        const versionIndex = deliveryParts.findIndex((part) => /^v\d+$/.test(part));
        if (versionIndex >= 0) deliveryParts.splice(0, versionIndex + 1);
        if (!deliveryParts.length) return null;
        const filename = deliveryParts[deliveryParts.length - 1];
        if (!/\.(png|jpe?g|webp|gif)$/i.test(filename)) return null;
        deliveryParts[deliveryParts.length - 1] = filename.replace(/\.(png|jpe?g|webp|gif)$/i, "");
        const publicId = deliveryParts.join("/");
        return publicId && !publicId.includes("..") ? publicId : null;
    } catch {
        return null;
    }
};

const getCloudinaryVideoPublicId = (videoUrl: string): string | null => {
    try {
        const parsed = new URL(videoUrl);
        if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return null;

        const parts = parsed.pathname.split("/").filter(Boolean);
        const videoIndex = parts.indexOf("video");
        if (videoIndex < 0 || parts[videoIndex + 1] !== "upload") return null;
        const deliveryParts = parts.slice(videoIndex + 2);
        const versionIndex = deliveryParts.findIndex((part) => /^v\d+$/.test(part));
        if (versionIndex >= 0) deliveryParts.splice(0, versionIndex + 1);
        if (!deliveryParts.length) return null;

        const filename = deliveryParts[deliveryParts.length - 1];
        if (!/\.(mp4|mov|webm|m4v)$/i.test(filename)) return null;
        deliveryParts[deliveryParts.length - 1] = filename.replace(/\.(mp4|mov|webm|m4v)$/i, "");
        const publicId = deliveryParts.join("/");
        return publicId && !publicId.includes("..") ? publicId : null;
    } catch {
        return null;
    }
};

const getTargetDimensions = (aspectRatio: string, quality: VideoQuality) => {
    const maxSide = quality === "1080p" ? 1080 : quality === "720p" ? 720 : 480;
    const [widthRatio, heightRatio] = aspectRatio.split(":").map(Number);
    if (!Number.isFinite(widthRatio) || !Number.isFinite(heightRatio) ||
        widthRatio <= 0 || heightRatio <= 0) {
        return { width: maxSide, height: maxSide };
    }

    return widthRatio >= heightRatio
        ? { width: Math.round(maxSide * widthRatio / heightRatio), height: maxSide }
        : { width: maxSide, height: Math.round(maxSide * heightRatio / widthRatio) };
};

export const getProjectDownload = async (req: Request, res: Response) => {
    try {
        const { userId } = req.auth();
        if (!userId) return res.status(401).json({ message: "Unauthorized" });
        const { projectId } = req.params as { projectId: string };
        if (!projectId || projectId.length > 200) {
            return res.status(400).json({ message: "Invalid project id" });
        }

        const media = req.query.media === "image" ? "image" : "video";
        const project = await prisma.project.findFirst({
            where: {
                id: projectId,
                OR: [{ isPublished: true }, { userId }],
            },
            select: {
                id: true,
                userId: true,
                generatedImage: true,
                generatedVideo: true,
                aspectRatio: true,
                user: { select: { settings: { select: { profileVisibility: true, allowDownloads: true, watermarkEnabled: true } } } },
            },
        });
        if (!project) return res.status(404).json({ message: "Published project not found" });
        if (project.userId !== userId && project.user.settings?.profileVisibility === "private") {
            return res.status(404).json({ message: "Published project not found" });
        }
        if (project.userId !== userId && project.user.settings?.allowDownloads === false) {
            return res.status(403).json({ message: "This creator has disabled downloads" });
        }

        if (media === "image") {
            if (!project.generatedImage) return res.status(404).json({ message: "Generated image not found" });
            const format = req.query.format;
            if (format !== "png" && format !== "jpg") {
                return res.status(400).json({ message: "Image format must be png or jpg" });
            }
            const publicId = getCloudinaryImagePublicId(project.generatedImage);
            if (!publicId) return res.status(422).json({ message: "Image does not have a supported Cloudinary URL" });
            const watermark = project.user.settings?.watermarkEnabled
                ? [{ overlay: { font_family: "Arial", font_size: 28, text: "UGC.AI" }, gravity: "south_east", opacity: 60, x: 20, y: 20 }]
                : [];
            const url = cloudinary.url(publicId, {
                resource_type: "image",
                secure: true,
                format,
                transformation: [...watermark, { quality: "auto:best" }, { flags: "attachment" }],
            });
            return res.json({ url, format });
        }

        if (!project.generatedVideo) return res.status(404).json({ message: "Generated video not found" });
        const quality = req.query.quality;
        if (quality !== "480p" && quality !== "720p" && quality !== "1080p") {
            return res.status(400).json({ message: "Quality must be 480p, 720p, or 1080p" });
        }

        const { maxVideoQuality } = await getVideoEntitlement(userId);
        if (quality === "1080p" && maxVideoQuality !== "1080p") {
            return res.status(403).json({
                message: "An active Pro or Premium subscription is required for 1080p downloads",
                maxVideoQuality,
            });
        }

        const publicId = getCloudinaryVideoPublicId(project.generatedVideo);
        if (!publicId) {
            return res.status(422).json({ message: "Video does not have a supported Cloudinary URL" });
        }
        const dimensions = getTargetDimensions(project.aspectRatio, quality);
        const url = cloudinary.url(publicId, {
            resource_type: "video",
            secure: true,
            transformation: [
                { ...dimensions, crop: quality === "1080p" ? "scale" : "limit" },
                ...(project.user.settings?.watermarkEnabled
                    ? [{ overlay: { font_family: "Arial", font_size: 28, text: "UGC.AI" }, gravity: "south_east", opacity: 60, x: 20, y: 20 }]
                    : []),
                { quality: "auto:good" },
                { fetch_format: "mp4" },
                { flags: "attachment" },
            ],
        });
        res.json({ url, quality });
    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// delete project

export const deleteProject = async (req: Request, res: Response) => {
    try {

        const { userId } = req.auth();
        const { projectId } = req.params as { projectId: string };

        const project = await prisma.project.findUnique({
            where: { id: projectId, userId },
        })

        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        await deleteCloudinaryAssets([
            ...project.uploadedImages,
            project.generatedImage,
            project.generatedVideo,
            project.generatedAudio,
        ]);
        await prisma.project.delete({
            where: { id: projectId },
        })

        res.json({ message: 'Project deleted successfully' });

    } catch (error: any) {
        Sentry.captureException(error);
        res.status(500).json({ message: error.message });
    }
}
