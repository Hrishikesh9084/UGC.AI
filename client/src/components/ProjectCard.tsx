<<<<<<< HEAD
import React, { useEffect, useRef, useState } from 'react'
import type { Project } from '../types'
import { useNavigate } from 'react-router-dom'
import { AtSign, Bookmark, Check, Copy, Download, EllipsisIcon, Eye, Facebook, FolderPlus, Heart, Link2, Loader2, MessageCircle, PlaySquareIcon, Send, Share2Icon, Trash2Icon, UserRound, Volume2, VolumeX, WandSparkles, X } from 'lucide-react'
import { useAuth, useClerk } from '@clerk/clerk-react'
import api from '../configs/axios'
import toast from 'react-hot-toast'
import VerifiedBadge from './VerifiedBadge'

const ProjectCard = ({ gen, setGenerations, forCommunity = false, showCommunityActions = forCommunity }: { gen: Project, setGenerations: React.Dispatch<React.SetStateAction<Project[]>>, forCommunity?: boolean, showCommunityActions?: boolean }) => {

    const { getToken, userId } = useAuth();
    const { openSignIn } = useClerk();
=======
import React, { useRef, useState } from 'react'
import type { Project } from '../types'
import { useNavigate } from 'react-router-dom'
import { Download, EllipsisIcon, Loader2, PlaySquareIcon, Share2Icon, Trash2Icon, Volume2, VolumeX } from 'lucide-react'
import { useAuth } from '@clerk/clerk-react'
import api from '../configs/axios'
import toast from 'react-hot-toast'

const ProjectCard = ({ gen, setGenerations, forCommunity = false }: { gen: Project, setGenerations: React.Dispatch<React.SetStateAction<Project[]>>, forCommunity?: boolean }) => {

    const { getToken } = useAuth();
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

    const navigate = useNavigate()
    const [menuOpen, setMenuOpen] = useState(false);
    const [isVideoMuted, setIsVideoMuted] = useState(true);
    const [isShareOpen, setIsShareOpen] = useState(false);
<<<<<<< HEAD
    const [isLiked, setIsLiked] = useState(Boolean(gen.likedByMe));
    const [likeCount, setLikeCount] = useState(gen.likeCount ?? 0);
    const [isBookmarked, setIsBookmarked] = useState(Boolean(gen.bookmarkedByMe));
    const [isCollectionOpen, setIsCollectionOpen] = useState(false);
    const [collections, setCollections] = useState<{ id: string; name: string }[]>([]);
    const [newCollectionName, setNewCollectionName] = useState('');
    const [isSavingCollection, setIsSavingCollection] = useState(false);
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const productImage = gen.uploadedImages?.[0];
    const modelImage = gen.uploadedImages?.[1];
    const sharePreviewImage = gen.generatedImage || productImage || modelImage;

<<<<<<< HEAD
    useEffect(() => {
        setIsLiked(Boolean(gen.likedByMe));
        setLikeCount(gen.likeCount ?? 0);
        setIsBookmarked(Boolean(gen.bookmarkedByMe));
    }, [gen.likedByMe, gen.likeCount, gen.bookmarkedByMe]);

    const playVideo = async () => {
        try {
            await videoRef.current?.play();
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') return;
            toast.error('Unable to play video right now');
        }
    }

    const handleVideoHoverStart = () => {
        const video = videoRef.current;
        if (!video) return;

        // Browsers allow muted autoplay; audible playback needs a user gesture.
        video.muted = true;
        setIsVideoMuted(true);
        void playVideo();
    }

    const handleVideoHoverEnd = () => {
        const video = videoRef.current;
        if (!video) return;

        video.muted = true;
        setIsVideoMuted(true);
        video.pause();
    }

    const handleLike = async () => {
        if (!userId) {
            openSignIn();
            return;
        }
        try {
            const token = await getToken();
            const { data } = await api.post(`/api/project/${gen.id}/like`, {}, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setIsLiked(data.liked);
            setLikeCount(data.likeCount);
            setGenerations((projects) => projects.map((project) => project.id === gen.id
                ? { ...project, likedByMe: data.liked, likeCount: data.likeCount }
                : project));
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || 'Unable to update like');
        }
    }

    const handleBookmark = async () => {
        if (!userId) {
            openSignIn();
            return;
        }
        try {
            const token = await getToken();
            const { data } = await api.post(`/api/project/${gen.id}/bookmark`, {}, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setIsBookmarked(data.bookmarked);
            setGenerations((projects) => projects.map((project) => project.id === gen.id
                ? { ...project, bookmarkedByMe: data.bookmarked }
                : project));
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || 'Unable to update saved video');
        }
    }

    const openCollections = async () => {
        if (!userId) {
            openSignIn();
            return;
        }
        try {
            const token = await getToken();
            const { data } = await api.get('/api/user/collections', {
                headers: { Authorization: `Bearer ${token}` },
            });
            setCollections(data.collections);
            setIsCollectionOpen(true);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || 'Unable to load collections');
        }
    }

    const addToCollection = async (collectionId: string) => {
        try {
            const token = await getToken();
            await api.post(`/api/user/collections/${collectionId}/projects`, { projectId: gen.id }, {
                headers: { Authorization: `Bearer ${token}` },
            });
            toast.success('Video added to collection');
            setIsCollectionOpen(false);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || 'Unable to add video to collection');
        }
    }

    const createCollection = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const name = newCollectionName.trim();
        if (!name) return;

        setIsSavingCollection(true);
        try {
            const token = await getToken();
            const { data } = await api.post('/api/user/collections', { name }, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setCollections((items) => [...items, data.collection]);
            setNewCollectionName('');
            await addToCollection(data.collection.id);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || 'Unable to create collection');
        } finally {
            setIsSavingCollection(false);
        }
    }

=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
    const handleDelete = async (id: string) => {
        const confirm = window.confirm("Are you sure you want to delete this generation?");
        if (!confirm) return;

        try {
            const token = await getToken();
            const { data } = await api.delete(`/api/project/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            setGenerations((generations) => generations.filter((gen) => gen.id !== id));
            toast.success(data.message || "Generation deleted successfully");
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || error.message);
            console.log(error);

        }
    }

    const togglePublish = async (projectId: string) => {
        try {
            const token = await getToken();
            const { data } = await api.get(`/api/user/publish/${projectId}`, { headers: { Authorization: `Bearer ${token}` } });
            setGenerations((generations)=> generations.map((gen)=> gen.id === projectId ? {...gen, isPublished: data.isPublished} : gen));
            toast.success(data.isPublished ? "Generation published successfully" : "Generation unpublished successfully");
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || error.message);
            console.log(error);

        }
    }

    const shareUrl = `${window.location.origin}/share/${gen.id}`;
    const shareTitle = `${gen.productName} - UGC Video`;
    const shareText = `Check out this video on UGC.ai: ${shareUrl}`;

    const handleShareProject = async () => {

        try {
            if (navigator.share) {
                await navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            }

            await navigator.clipboard.writeText(shareUrl);
            toast.success('Share link copied to clipboard');
        } catch (error: any) {
            if (error?.name !== 'AbortError') {
                toast.error('Unable to share link right now');
            }
        }
    }

    const copyShareLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            toast.success('Share link copied to clipboard');
        } catch {
            toast.error('Failed to copy link');
        }
    }

    const openSocialShare = (platform: 'whatsapp' | 'telegram' | 'x' | 'facebook') => {
        const text = encodeURIComponent(`Check out this video on UGC.ai: ${shareUrl}`);
        const encodedUrl = encodeURIComponent(shareUrl);

        const urls = {
            whatsapp: `https://wa.me/?text=${text}`,
            telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent('Check out this video on UGC.ai')}`,
            x: `https://twitter.com/intent/tweet?text=${text}`,
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        }

        window.open(urls[platform], '_blank', 'noopener,noreferrer');
    }

    return (
        <div key={gen.id} className='mb-4 break-inside-avoid'>
            <div className='bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-white/20 transition group'>
                {/* Preview */}
<<<<<<< HEAD
                <div
                    className={`${gen?.aspectRatio === '9:16' ? 'aspect-9/16' : 'aspect-video'} relative w-full overflow-hidden`}
                    onMouseEnter={handleVideoHoverStart}
                    onMouseLeave={handleVideoHoverEnd}
                >
=======
                <div className={`${gen?.aspectRatio === '9:16' ? 'aspect-9/16' : 'aspect-video'} relative w-full overflow-hidden`}>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                    {gen.generatedImage && (
                        <img src={gen.generatedImage} alt={gen.productName} className={`absolute inset-0 w-full h-full object-cover transition duration-500 ${gen.generatedVideo ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`} />
                    )}

                    {gen.generatedVideo && (
                        <video
                            ref={videoRef}
                            src={gen.generatedVideo}
                            loop
                            muted={isVideoMuted}
                            playsInline
                            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-100 transition duration-500"
<<<<<<< HEAD
=======
                            onMouseEnter={(e) => e.currentTarget.play()}
                            onMouseLeave={(e) => {
                                if (isVideoMuted) {
                                    e.currentTarget.pause();
                                }
                            }}
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                        />
                    )}

                    {gen.generatedVideo && (
                        <div className="absolute left-3 bottom-3 z-20 flex items-center gap-2">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
<<<<<<< HEAD
                                    const video = videoRef.current;
                                    if (!video) return;

                                    const nextMuted = !video.muted;
                                    video.muted = nextMuted;
                                    setIsVideoMuted(nextMuted);
                                    if (!nextMuted) {
                                        void playVideo();
=======
                                    const nextMuted = !isVideoMuted;
                                    setIsVideoMuted(nextMuted);
                                    if (!nextMuted) {
                                        void videoRef.current?.play();
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                                    }
                                }}
                                className="rounded-full bg-black/55 p-2 text-white hover:bg-black/75 transition"
                                aria-label={isVideoMuted ? 'Unmute video' : 'Mute video'}
                                title={isVideoMuted ? 'Unmute video' : 'Mute video'}
                            >
                                {isVideoMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                            </button>

                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsShareOpen(true);
                                }}
                                className="rounded-full bg-black/55 p-2 text-white hover:bg-black/75 transition"
                                aria-label="Share video"
                                title="Share video"
                            >
                                <Share2Icon className="size-4" />
                            </button>
                        </div>
                    )}

                    {(!gen?.generatedImage && !gen.generatedVideo) && (
                        <div>
                            <Loader2 className="size-7 animate-spin" />
                        </div>
                    )}

                    {/* Status badges */}
                    <div className="absolute left-3 top-3 flex gap-2 items-center">
                        {gen.isGenerating && (
                            <span className="text-xs px-2 py-1 bg-yellow-600/30 rounded-full">Generating</span>
                        )}

                        {gen.isPublished && (
<<<<<<< HEAD
                            <span className="text-xs px-2 py-1 bg-indigo-600/30 rounded-full">Published</span>
=======
                            <span className="text-xs px-2 py-1 bg-green-600/30 rounded-full">Published</span>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                        )}
                    </div>

                    {/* action menu for my generations only */}
                    {!forCommunity && (
                        <div
                            onMouseOverCapture={() => { setMenuOpen(true) }}
                            onMouseLeave={() => { setMenuOpen(false) }}
                            className="absolute right-3 top-3 sm:opacity-0 group-hover:opacity-100 transition flex items-center gap-2">
                            <div className="absolute right-3 top-3">
                                <EllipsisIcon className="ml-auto bg-black/10 rounded-full p-1 size-7" />
                            </div>
                            <div className="flex flex-col items-end w-32 text-sm">
                                <ul className={`text-xs ${menuOpen ? 'block' : 'hidden'} overflow-hidden right0 peer-focus:block hoverLblock w-40 bg-black/50 backdrop-blur text-white border border-gray-500/50 rounded-lg shadow-md mt-2 py-1 z-10`}>
                                    {
                                        gen.generatedImage && <a href="#" download={gen.generatedImage} className="flex gap-2 items-center px-4 py-2 hover:bg-black/10 cursor-pointer"><Download className="size-4" /> Download Image</a>
                                    }
                                    {
                                        gen.generatedVideo && <a href="#" download={gen.generatedVideo} className="flex gap-2 items-center px-4 py-2 hover:bg-black/10 cursor-pointer"><PlaySquareIcon /> Download Video</a>
                                    }
                                    {
                                        (gen.generatedVideo || gen.generatedImage) && <button onClick={() => setIsShareOpen(true)} className="w-full flex gap-2 items-center px-4 py-2 hover:bg-black/10 cursor-pointer">
                                            <Share2Icon /> Share
                                        </button>
                                    }
                                    <button onClick={() => handleDelete(gen.id)} className="w-full flex gap-2 items-center px-4 py-2 hover:bg-red-950/10 text-red-400 cursor-pointer">
                                        <Trash2Icon /> Delete
                                    </button>
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* Source Images */}
                    <div className="absolute right-3 bottom-3">
                        {productImage && (
                            <img id="img-product" src={productImage} alt="product" className="w-16 h-16 object-cover rounded-full animate-float" />
                        )}
                        {modelImage && (
                            <img id="img-model" src={modelImage} alt="model" className="w-16 h-16 object-cover rounded-full animate-float -ml-8" style={{ animationDelay: '3s' }} />
                        )}
                    </div>
                </div>

                {/* Details */}
                <div className="p-4">
                    {/* product name, date, aspect ratio */}
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                            <h3 className="font-medium text-lg mb-1">{gen.productName}</h3>
                            <p className="text-sm text-gray-400">Created: {new Date(gen.createdAt).toLocaleDateString()}</p>
                            {gen.updatedAt && (
                                <p className="text-xs text-gray-500 mt-1">Updated: {new Date(gen.updatedAt).toLocaleDateString()}</p>
                            )}
                        </div>
                        <div className="text-right">
                            <div className="mt-2 flex flex-col items-end gap-1">
                                <span className="text-xs px-2 py-1 bg-white/5 rounded-full">Aspect: {gen.aspectRatio}</span>
                            </div>
                        </div>
                    </div>
<<<<<<< HEAD
                    {forCommunity && (
                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                            {gen.user?.id ? (
                                <button
                                    onClick={() => navigate(`/creator/${gen.user?.id}`)}
                                    className="flex min-w-0 items-center gap-2 text-left text-xs text-gray-300 transition hover:text-indigo-300"
                                >
                                    {gen.user.image ? (
                                        <img src={gen.user.image} alt="" className="size-7 rounded-full object-cover" />
                                    ) : (
                                        <span className="flex size-7 items-center justify-center rounded-full bg-white/10">
                                            <UserRound className="size-3.5" />
                                        </span>
                                    )}
                                    <span className="flex min-w-0 items-center gap-1">
                                        <span className="truncate">{gen.user.name || 'Community creator'}</span>
                                        <VerifiedBadge isVerified={gen.user.isVerified} className="size-3.5" />
                                    </span>
                                </button>
                            ) : <span className="text-xs text-gray-500">UGC.ai creator</span>}
                            <span className="flex shrink-0 items-center gap-1 text-xs text-gray-500" title="Views">
                                <Eye className="size-3.5" /> {gen.viewCount ?? 0}
                            </span>
                        </div>
                    )}
                </div>
                {showCommunityActions && (
                    <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                        <button
                            onClick={() => void handleLike()}
                            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${isLiked ? 'border-rose-400/30 bg-rose-500/10 text-rose-300' : 'border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/10'}`}
                            aria-pressed={isLiked}
                        >
                            <Heart className={`size-4 ${isLiked ? 'fill-current' : ''}`} /> {likeCount} Like
                        </button>
                        <button
                            onClick={() => void handleBookmark()}
                            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${isBookmarked ? 'border-indigo-400/30 bg-indigo-500/10 text-indigo-300' : 'border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/10'}`}
                            aria-pressed={isBookmarked}
                        >
                            <Bookmark className={`size-4 ${isBookmarked ? 'fill-current' : ''}`} /> {isBookmarked ? 'Saved' : 'Save'}
                        </button>
                        <button
                            onClick={() => void openCollections()}
                            className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300 transition hover:bg-white/10"
                        >
                            <FolderPlus className="size-4" /> Add to collection
                        </button>
                        <button
                            onClick={() => navigate(`/generate?remix=${encodeURIComponent(gen.id)}`)}
                            className="flex items-center justify-center gap-2 rounded-lg bg-indigo-500/10 px-3 py-2 text-xs text-indigo-300 transition hover:bg-indigo-500/20"
                        >
                            <WandSparkles className="size-4" /> Remix
                        </button>
                    </div>
                )}
=======
                </div>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                {/* product description */}
                {gen.productDescription && (
                    <div className="mt-3">
                        <p className="text-xs text-gray-400 mb-1 ml-2">Description</p>
                        <div className="text-sm text-gray-300 bg-white/3 p-2 rounded-md wrap-break-word">{gen.productDescription}</div>
                    </div>
                )}
                {/* user prompt */}
                {gen.userPrompt && (
                    <div className="mt-3">
                        <p className="text-xs text-gray-400 mb-1 ml-2">User Prompt</p>
                        <div className="text-sm text-gray-300 bg-white/3 p-2 rounded-md">{gen.userPrompt}</div>
                    </div>
                )}

                {/* buttons */}
                {!forCommunity && (
<<<<<<< HEAD
                    <div className="mt-4 grid grid-cols-3 gap-3 p-2">
=======
                    <div className="mt-4 grid grid-cols-2 gap-3 p-2">
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                        <button onClick={() => { navigate(`/result/${gen.id}`); scrollTo(0, 0) }} className="text-xs justify-center border border-white  p-2 px-2 rounded-md hover:bg-transparent transition-colors flex items-center gap-2">
                            View Details
                        </button>
                        <button className="bg-indigo-700 p-2 px-2 rounded-md hover:bg-indigo-800 transition-colors flex items-center gap-2 justify-center text-xs" onClick={() => togglePublish(gen.id)}>
                            {gen.isPublished ? 'unpublish' : 'publish'}
                        </button>
<<<<<<< HEAD
                        <button
                            onClick={() => void openCollections()}
                            disabled={!gen.generatedImage && !gen.generatedVideo}
                            title={!gen.generatedImage && !gen.generatedVideo ? 'Save after media is generated' : 'Add to collection'}
                            className="flex items-center justify-center gap-1 rounded-md border border-white/10 p-2 text-xs text-gray-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <FolderPlus className="size-3.5" /> Collection
                        </button>
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                    </div>
                )}
            </div>

            {isShareOpen && (
<<<<<<< HEAD
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
                    onClick={() => setIsShareOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="share-dialog-title"
                        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#10110f] shadow-2xl shadow-black/60"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
                            <div className="flex items-center gap-3">
                                <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                                    <Share2Icon className="size-5" />
                                </span>
                                <div>
                                    <h3 id="share-dialog-title" className="text-base font-semibold text-white">Share this video</h3>
                                    <p className="mt-0.5 text-xs text-gray-400">Send your creation to the world</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="rounded-full p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
                                onClick={() => setIsShareOpen(false)}
                                aria-label="Close share dialog"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-[0.85fr_1.15fr]">
                            <div className="relative min-h-56 overflow-hidden rounded-2xl border border-white/10 bg-black">
                                {gen.generatedVideo ? (
                                    <video
                                        src={gen.generatedVideo}
                                        poster={sharePreviewImage}
                                        controls
                                        playsInline
                                        className={`absolute inset-0 h-full w-full object-cover ${gen.aspectRatio === '9:16' ? 'max-h-80' : ''}`}
                                    />
                                ) : sharePreviewImage ? (
                                    <img src={sharePreviewImage} alt={gen.productName} className="absolute inset-0 h-full w-full object-cover" />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <PlaySquareIcon className="size-10 text-white/40" />
                                    </div>
                                )}
                                <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">
                                    Video preview
                                </span>
                                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-4 pt-12">
                                    <p className="truncate text-sm font-medium text-white">{gen.productName}</p>
                                    <p className="mt-1 text-xs text-white/60">Made with UGC.ai</p>
                                </div>
                            </div>

                            <div className="flex flex-col">
                                <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-gray-500">Share via</p>
                                <div className="grid grid-cols-2 gap-2">
                                    <button className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-sm text-gray-200 transition hover:border-indigo-400/30 hover:bg-indigo-500/10" onClick={() => openSocialShare('whatsapp')}>
                                        <MessageCircle className="size-4 text-indigo-400" /> WhatsApp
                                    </button>
                                    <button className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-sm text-gray-200 transition hover:border-sky-400/30 hover:bg-sky-500/10" onClick={() => openSocialShare('telegram')}>
                                        <Send className="size-4 text-sky-400" /> Telegram
                                    </button>
                                    <button className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-sm text-gray-200 transition hover:border-white/25 hover:bg-white/10" onClick={() => openSocialShare('x')}>
                                        <AtSign className="size-4 text-white/80" /> X
                                    </button>
                                    <button className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-sm text-gray-200 transition hover:border-blue-400/30 hover:bg-blue-500/10" onClick={() => openSocialShare('facebook')}>
                                        <Facebook className="size-4 text-blue-400" /> Facebook
                                    </button>
                                </div>

                                <div className="mt-5">
                                    <label htmlFor={`share-link-${gen.id}`} className="mb-2 block text-xs font-medium uppercase tracking-[0.16em] text-gray-500">Video link</label>
                                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-1.5 pl-3">
                                        <Link2 className="size-4 shrink-0 text-gray-500" />
                                        <input
                                            id={`share-link-${gen.id}`}
                                            readOnly
                                            value={shareUrl}
                                            className="min-w-0 flex-1 bg-transparent py-2 text-xs text-gray-300 outline-none"
                                            onFocus={(e) => e.currentTarget.select()}
                                        />
                                        <button className="flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700" onClick={() => void copyShareLink()}>
                                            <Copy className="size-3.5" /> Copy
                                        </button>
                                    </div>
                                </div>

                                <button
                                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10"
                                    onClick={() => void handleShareProject()}
                                >
                                    <Share2Icon className="size-4" /> More sharing options
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {isCollectionOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
                    onClick={() => setIsCollectionOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={`collection-title-${gen.id}`}
                        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#10110f] p-5 shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h3 id={`collection-title-${gen.id}`} className="font-semibold text-white">Save to a collection</h3>
                                <p className="mt-1 text-xs text-gray-500">Keep useful ideas organized.</p>
                            </div>
                            <button onClick={() => setIsCollectionOpen(false)} aria-label="Close collections" className="rounded-full p-2 text-gray-400 hover:bg-white/10 hover:text-white">
                                <X className="size-4" />
                            </button>
                        </div>
                        <div className="mb-4 max-h-48 space-y-2 overflow-y-auto">
                            {collections.length ? collections.map((collection) => (
                                <button
                                    key={collection.id}
                                    onClick={() => void addToCollection(collection.id)}
                                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-sm text-gray-200 transition hover:border-indigo-400/30 hover:bg-indigo-500/10"
                                >
                                    <span>{collection.name}</span><Check className="size-4 text-gray-600" />
                                </button>
                            )) : (
                                <p className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs text-gray-500">Create your first collection below.</p>
                            )}
                        </div>
                        <form onSubmit={(event) => void createCollection(event)} className="flex gap-2 border-t border-white/10 pt-4">
                            <input
                                value={newCollectionName}
                                onChange={(event) => setNewCollectionName(event.target.value)}
                                placeholder="New collection name"
                                maxLength={60}
                                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none placeholder:text-gray-600 focus:border-indigo-500/50"
                            />
                            <button
                                type="submit"
                                disabled={isSavingCollection || !newCollectionName.trim()}
                                className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {isSavingCollection ? <Loader2 className="size-4 animate-spin" /> : 'Create'}
                            </button>
                        </form>
=======
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setIsShareOpen(false)}>
                    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900 p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-white text-lg font-semibold">Share</h3>
                            <button className="text-gray-300 hover:text-white" onClick={() => setIsShareOpen(false)}>x</button>
                        </div>

                        <div className="bg-white/5 border border-white/10 rounded-lg p-3 mb-4">
                            <div className="flex items-center gap-3">
                                {sharePreviewImage ? (
                                    <img src={sharePreviewImage} alt={gen.productName} className="h-14 w-14 rounded-md object-cover border border-white/10" />
                                ) : (
                                    <div className="h-14 w-14 rounded-md bg-white/10 border border-white/10 flex items-center justify-center">
                                        <PlaySquareIcon className="size-5 text-white/70" />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="text-sm text-white font-medium truncate">{shareTitle}</p>
                                    <p className="text-xs text-gray-400 mt-1 break-all">{shareUrl}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button className="rounded-lg bg-green-600/20 text-green-300 px-3 py-2 text-sm hover:bg-green-600/30" onClick={() => openSocialShare('whatsapp')}>WhatsApp</button>
                            <button className="rounded-lg bg-sky-600/20 text-sky-300 px-3 py-2 text-sm hover:bg-sky-600/30" onClick={() => openSocialShare('telegram')}>Telegram</button>
                            <button className="rounded-lg bg-zinc-700/40 text-zinc-100 px-3 py-2 text-sm hover:bg-zinc-700/60" onClick={() => openSocialShare('x')}>X</button>
                            <button className="rounded-lg bg-blue-700/20 text-blue-300 px-3 py-2 text-sm hover:bg-blue-700/30" onClick={() => openSocialShare('facebook')}>Facebook</button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-2">
                            <button className="rounded-lg bg-white/10 text-white px-3 py-2 text-sm hover:bg-white/20" onClick={() => void copyShareLink()}>Copy Link</button>
                            <button className="rounded-lg bg-indigo-700 text-white px-3 py-2 text-sm hover:bg-indigo-800" onClick={() => void handleShareProject()}>System Share</button>
                        </div>

                        <p className="text-xs text-gray-400 mt-3">Check out this video on UGC.ai</p>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                    </div>
                </div>
            )}
        </div>
    )
}

export default ProjectCard
