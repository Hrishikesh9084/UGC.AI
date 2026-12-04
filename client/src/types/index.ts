import type { LucideIcon } from "lucide-react";
import type React from "react";

export interface IFeature {
    icon: LucideIcon;
    title: string;
    description: string;
};

export interface IWork {
    title: string;
    image: string;
}

export interface ITestimonial {
    id: number;
    name: string;
    title: string;
    quote: string;
    avatar: string;
    handle: string;
    rating: 1 | 2 | 3 | 4 | 5;
}

export interface IFaq {
    question: string;
    answer: string;
}

export interface UploadZoneProps {
    label: string;
    file: File | null;
    onClear: () => void;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export interface User {
    id: string;
    name?: string;
<<<<<<< HEAD
    email?: string;
    image?: string;
    followerCount?: number;
    isVerified?: boolean;
=======
    email: string;
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
}

export interface Project {
    id: string;
    name?: string;
    userId?: string;
    user?: User;
    productName: string;
    productDescription: string;
    userPrompt: string;
<<<<<<< HEAD
    voiceScript?: string;
    captions?: string;
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
    aspectRatio: string;
    targetLength: number;
    generatedImage?: string;
    generatedVideo?: string;
    isGenerating: boolean;
    isPublished: boolean;
    error?: string;
    createdAt: Date | string;
    updatedAt: Date | string;
    uploadedImages: string[]
<<<<<<< HEAD
    likeCount?: number;
    bookmarkCount?: number;
    viewCount?: number;
    likedByMe?: boolean;
    bookmarkedByMe?: boolean;
    commentCount?: number;
    repostCount?: number;
    repostedByMe?: boolean;
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
}