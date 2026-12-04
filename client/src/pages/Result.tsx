import { useEffect, useState } from 'react'
import type { Project } from '../types'
<<<<<<< HEAD
import { Bookmark, Download, Eye, FileText, Heart, ImageIcon, Loader2, RefreshCwIcon, Save, Sparkle, Video, VideoIcon, Volume2, VolumeX } from 'lucide-react'
=======
import { ImageIcon, Loader2, RefreshCwIcon, Sparkle, Video, VideoIcon, Volume2, VolumeX } from 'lucide-react'
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth, useUser } from '@clerk/clerk-react'
import api from '../configs/axios'
import toast from 'react-hot-toast'

const Result = () => {

    const { projectId } = useParams();
    const { getToken } = useAuth()
    const { user, isLoaded } = useUser();
    const navigate = useNavigate();

    const [project, setProjectData] = useState<Project>({} as Project)
    const [loading, setLoading] = useState(true)
    const [isGenerating, setIsGenerating] = useState(false)
    const [isVideoMuted, setIsVideoMuted] = useState(true)
<<<<<<< HEAD
    const [captionsDraft, setCaptionsDraft] = useState('')
    const [isSavingCaptions, setIsSavingCaptions] = useState(false)
    const [analytics, setAnalytics] = useState({ viewCount: 0, likeCount: 0, bookmarkCount: 0 })
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

    const fetchProjectData = async () => {
        try {
            const token = await getToken()
            const { data } = await api.get(`/api/user/projects/${projectId}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            setProjectData(data.project)
<<<<<<< HEAD
            setCaptionsDraft(data.project.captions || data.project.voiceScript || '')
            setIsGenerating(data.project.isGenerating)
            setLoading(false)
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message)
            console.log(error)
        }
    }

    const saveCaptions = async () => {
        setIsSavingCaptions(true)
        try {
            const token = await getToken()
            const { data } = await api.put(`/api/project/${project.id}/captions`, { captions: captionsDraft }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            setProjectData((current) => ({ ...current, captions: data.captions ?? captionsDraft }))
            toast.success('Captions saved')
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message || 'Unable to save captions')
        } finally {
            setIsSavingCaptions(false)
        }
    }

    const downloadCaptions = () => {
        const segments = captionsDraft.split(/(?<=[.!?])\s+|\r?\n+/).map((line) => line.trim()).filter(Boolean)
        if (!segments.length) {
            toast.error('Add caption text before downloading')
            return
        }

        const duration = Math.max(project.targetLength || 5, segments.length)
        const timecode = (seconds: number) => {
            const hours = Math.floor(seconds / 3600).toString().padStart(2, '0')
            const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0')
            const wholeSeconds = Math.floor(seconds % 60).toString().padStart(2, '0')
            const milliseconds = Math.floor((seconds % 1) * 1000).toString().padStart(3, '0')
            return `${hours}:${minutes}:${wholeSeconds},${milliseconds}`
        }
        const subtitle = segments.map((line, index) => {
            const start = index * duration / segments.length
            const end = (index + 1) * duration / segments.length
            return `${index + 1}\n${timecode(start)} --> ${timecode(end)}\n${line}`
        }).join('\n\n')
        const url = URL.createObjectURL(new Blob([subtitle], { type: 'text/plain;charset=utf-8' }))
        const link = document.createElement('a')
        link.href = url
        const fileName = (project.name || project.productName || 'video').replace(/[<>:"/\\|?*]+/g, '-').trim()
        link.download = `${fileName}-captions.srt`
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

=======
            setIsGenerating(data.project.isGenerating);
            setLoading(false)
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message);
            console.log(error);
        }
    }

>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
    const handleGenerateVideo = async () => {
        setIsGenerating(true);

        try {
            const token = await getToken()
            const { data } = await api.post('/api/project/video', { projectId }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            setProjectData(prev => ({ ...prev, generatedVideo: data.videoUrl, isGenerating: false }))


            toast.success(data.message);
            setIsGenerating(false);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error.message);
            console.log(error);
        }
    }

    useEffect(() => {
        if (user && !project.id) {
            fetchProjectData()
        } else if (isLoaded && !user) {
            navigate('/')
        }
    }, [user])

<<<<<<< HEAD
    useEffect(() => {
        if (!user || !project.id || !projectId) return

        const loadAnalytics = async () => {
            try {
                const token = await getToken()
                const { data } = await api.get(`/api/project/${projectId}/analytics`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                setAnalytics(data)
            } catch (error: any) {
                toast.error(error?.response?.data?.message || error.message || 'Unable to load analytics')
            }
        }

        void loadAnalytics()
    }, [user, project.id, projectId, getToken])

=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
    // Fetch project every 10 seconds

    useEffect(() => {
        if (user && isGenerating) {
            const interval = setInterval(() => {
                fetchProjectData();
            }, 10000);
            return () => clearInterval(interval);
        }
    }, [user, isGenerating])

    return loading ? (
        <div className='h-screen w-full flex items-center justify-center'>
            <Loader2 className='animate-spin text-white size-9' />
        </div>
    ) : (
        <div className='min-h-screen text-white p-6 md:p-12'>
            <div className='max-w-6xl mx-auto'>
                <header className='flex justify-between items-center mb-8 '>
                    <h1 className='text-2xl md:text-3xl font-medium'>Generation Result</h1>
                    <Link to='/generate' className='btn-secondary text-sm flex items-center gap-2 border border-white rounded-md px-2 py-1'>
                        <RefreshCwIcon className='w-4 h-4' />
                        <p className='max-sm:hidden'>New Generation</p>
                    </Link>
                </header>
                {/* grid layout */}
                <div className='grid lg:grid-cols-3 gap-8'>
                    {/* Main result display */}
                    <div className='lg:col-span-2 space-y-6'>
                        <div className='glass-panel inline-block p-2 rounded-2xl'>
                            <div className={`${project.aspectRatio === '9:16' ? 'aspect-9/16' : 'aspect-video'} sm:max-h-200 rounded-xl bg-gray-900 overflow-hidden relative`}>
                                {project.generatedVideo ? (
                                    <>
                                        <video
                                            src={project.generatedVideo}
                                            controls
                                            autoPlay
                                            loop
                                            muted={isVideoMuted}
                                            className='w-full h-full object-cover'
                                        />
                                        <button
                                            type='button'
                                            onClick={() => setIsVideoMuted((prev) => !prev)}
                                            className='absolute left-3 bottom-3 z-10 rounded-full bg-black/55 p-2 text-white hover:bg-black/75 transition'
                                            aria-label={isVideoMuted ? 'Unmute video' : 'Mute video'}
                                            title={isVideoMuted ? 'Unmute video' : 'Mute video'}
                                        >
                                            {isVideoMuted ? <VolumeX className='size-4' /> : <Volume2 className='size-4' />}
                                        </button>
                                    </>
                                ) : (
                                    <img src={project.generatedImage} alt="Generated Result" className='w-full h-full object-cover' />
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Actions */}
                    <div className='space-y-6 '>
                        {/* Download Button */}
                        <div className='glass-panel p-6 rounded-2xl border border-white/10'>
                            <h3 className='text-xl font-semibold mb-4'>Actions</h3>
                            <div className='flex flex-col gap-3'>
                                <a href={project.generatedImage} download>
                                    <button disabled={!project.generatedImage}
                                        className='w-full flex justify-center rounded-md py-3 disabled:opacity-50 disabled:cursor-not-allowed bg-indigo-700 gap-2'><ImageIcon className='size-4.5' /> Download Image
                                    </button>
                                </a>
                                <a href={project.generatedVideo} download>
                                    <button disabled={!project.generatedVideo}
                                        className='w-full flex justify-center rounded-md py-3 disabled:opacity-50 disabled:cursor-not-allowed bg-indigo-700 gap-2'><Video className='size-4.5' /> Download Video
                                    </button>
                                </a>
                            </div>
                        </div>
                        {/* Generate video button */}
                        <div className='glass-panel p-6 rounded-2xl relative overflow-hidden border border-white/10'>
                            <div className='absolute top-0 right-0 p-4 opacity-10'>
                                <VideoIcon className='size-24' />
                            </div>
                            <h3 className='text-xl font-semibold mb-2'>Video Magic</h3>
                            <p className='text-gray-400 text-sm mb-6'>Turn this static image into a dynamic video for social media.</p>
                            {!project.generatedVideo ? (
                                <button onClick={handleGenerateVideo} disabled={isGenerating} className='w-full bg-indigo-700 p-2 flex items-center justify-center rounded-md gap-2'>
                                    {isGenerating ? (
                                        <>Generating video...</>
                                    ) : (
                                        <>
                                            <Sparkle className='size-4' /> Generate Video
                                        </>
                                    )}
                                </button>
                            ) : (
<<<<<<< HEAD
                                <div className='p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-300 text-center text-sm font-medium'>
=======
                                <div className='p-3 bg-green-500/10 border border-indigo-500/20 rounded-xl text-green-400 text-center text-sm font-medium'>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
                                    <h3>Video Generated Successfully!</h3>
                                </div>
                            )}
                        </div>
<<<<<<< HEAD
                        <div className='glass-panel rounded-2xl border border-white/10 p-6'>
                            <h3 className='mb-4 text-lg font-semibold'>Video analytics</h3>
                            <div className='grid grid-cols-3 gap-2'>
                                <div className='rounded-xl bg-white/[0.04] p-3'>
                                    <Eye className='mb-3 size-4 text-sky-300' />
                                    <p className='text-lg font-semibold'>{analytics.viewCount}</p>
                                    <p className='mt-1 text-[10px] text-gray-500'>Views</p>
                                </div>
                                <div className='rounded-xl bg-white/[0.04] p-3'>
                                    <Heart className='mb-3 size-4 text-rose-300' />
                                    <p className='text-lg font-semibold'>{analytics.likeCount}</p>
                                    <p className='mt-1 text-[10px] text-gray-500'>Likes</p>
                                </div>
                                <div className='rounded-xl bg-white/[0.04] p-3'>
                                    <Bookmark className='mb-3 size-4 text-indigo-300' />
                                    <p className='text-lg font-semibold'>{analytics.bookmarkCount}</p>
                                    <p className='mt-1 text-[10px] text-gray-500'>Saves</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <section className='mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:p-6'>
                    <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
                        <div className='flex items-start gap-3'>
                            <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300'>
                                <FileText className='size-5' />
                            </span>
                            <div>
                                <h2 className='font-semibold'>Captions &amp; subtitles</h2>
                                <p className='mt-1 text-xs text-gray-500'>Start with your narration script, edit it, then export an SRT subtitle file.</p>
                            </div>
                        </div>
                        <span className='w-fit rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-gray-500'>SRT export</span>
                    </div>
                    <textarea
                        value={captionsDraft}
                        onChange={(event) => setCaptionsDraft(event.target.value)}
                        rows={5}
                        maxLength={5000}
                        placeholder='Enter or edit the narration text to use as subtitles…'
                        className='w-full resize-y rounded-xl border border-white/10 bg-black/30 p-4 text-sm leading-6 text-gray-200 outline-none placeholder:text-gray-600 focus:border-indigo-500/50'
                    />
                    <div className='mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between'>
                        <p className='text-xs text-gray-600'>{captionsDraft.length}/5000 characters · Captions are timed across the target video length.</p>
                        <div className='flex gap-2'>
                            <button
                                onClick={downloadCaptions}
                                disabled={!captionsDraft.trim()}
                                className='flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5 disabled:opacity-40'
                            >
                                <Download className='size-3.5' /> Download SRT
                            </button>
                            <button
                                onClick={() => void saveCaptions()}
                                disabled={isSavingCaptions}
                                className='flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50'
                            >
                                {isSavingCaptions ? <Loader2 className='size-3.5 animate-spin' /> : <Save className='size-3.5' />}
                                Save captions
                            </button>
                        </div>
                    </div>
                </section>
=======
                    </div>
                </div>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
            </div>
        </div>
    )
}

export default Result
