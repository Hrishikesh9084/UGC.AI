import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { isAxiosError } from 'axios'
import type { Project } from '../types'
import { useAuth, useClerk, useUser } from '@clerk/clerk-react'
import { useNavigate } from 'react-router-dom'
import { Clapperboard, Download, Heart, Loader2, LockKeyhole, MessageCircle, Pause, Play, Plus, Repeat2, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import api from '../configs/axios'
import toast from 'react-hot-toast'
import VerifiedBadge from '../components/VerifiedBadge'
import { useSettings } from '../contexts/settingsStore'

type ReelComment = {
  id: string
  content: string
  createdAt: string
  user?: { id: string; name?: string; image?: string; isVerified?: boolean }
}

type ReelProject = Project & {
  commentCount?: number
  repostCount?: number
  repostedByMe?: boolean
}

const requestError = (error: unknown, fallback: string) => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

const Reels = () => {
  const { user, isLoaded } = useUser()
  const { getToken, userId } = useAuth()
  const { openSignIn } = useClerk()
  const navigate = useNavigate()
  const [projects, setProjects] = useState<ReelProject[]>([])
  const [loading, setLoading] = useState(true)
  const [isPremium, setIsPremium] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [myProjects, setMyProjects] = useState<Project[]>([])
  const [loadingMine, setLoadingMine] = useState(false)
  const [publishingId, setPublishingId] = useState<string | null>(null)
  const [activeComments, setActiveComments] = useState<ReelProject | null>(null)

  const fetchReels = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const token = await getToken()
      const [reelsResponse, entitlementResponse] = await Promise.all([
        api.get('/api/project/reels', { headers: { Authorization: `Bearer ${token}` } }),
        api.get('/api/user/entitlements', { headers: { Authorization: `Bearer ${token}` } }),
      ])
      setProjects(reelsResponse.data.projects)
      setIsPremium(Boolean(entitlementResponse.data.isPremium))
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to load Reels'))
    } finally {
      setLoading(false)
    }
  }, [getToken, userId])

  useEffect(() => {
    if (!user && isLoaded) {
      openSignIn()
      setLoading(false)
      return
    }
    if (userId) void fetchReels()
  }, [fetchReels, isLoaded, openSignIn, user, userId])

  const openCreateReel = async () => {
    setCreateOpen(true)
    setLoadingMine(true)
    try {
      const token = await getToken()
      const { data } = await api.get('/api/user/projects', {
        headers: { Authorization: `Bearer ${token}` },
      })
      setMyProjects(data.projects.filter((project: Project) => project.generatedVideo && !project.isPublished))
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to load your videos'))
    } finally {
      setLoadingMine(false)
    }
  }

  const publishReel = async (projectId: string) => {
    setPublishingId(projectId)
    try {
      const token = await getToken()
      await api.get(`/api/user/publish/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      toast.success('Your video is now live as a Reel')
      setCreateOpen(false)
      await fetchReels()
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to publish Reel'))
    } finally {
      setPublishingId(null)
    }
  }

  return (
    <div className='relative isolate h-full min-h-0 w-full overflow-hidden bg-[#050505] text-white'>
      <div className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(79,70,229,0.09),transparent_55%)]' />
      <button
        type='button'
        onClick={() => void openCreateReel()}
        className='absolute right-4 top-4 z-40 inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white shadow-lg backdrop-blur-md transition hover:border-indigo-300/40 hover:bg-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:right-6'
        aria-label='Create a Reel'
        title='Create a Reel'
      >
        <Plus className='size-5' />
      </button>

      {loading ? (
        <div className='absolute inset-0 flex flex-col items-center justify-center gap-4'>
          <span className='flex size-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300'>
            <Loader2 className='size-6 animate-spin' />
          </span>
          <p className='text-sm text-gray-400'>Loading Reels...</p>
        </div>
      ) : projects.length ? (
        <div
          data-reels-scroller
          aria-label='Reels feed'
          className='absolute inset-0 snap-y snap-mandatory overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
        >
          {projects.map((project) => (
            <ReelCard
              key={project.id}
              project={project}
              isPremium={isPremium}
              setProjects={setProjects}
              onComments={() => setActiveComments(project)}
            />
          ))}
        </div>
      ) : (
        <div className='absolute inset-0 flex flex-col items-center justify-center px-6 text-center'>
          <div className='mb-5 flex size-16 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300 shadow-lg shadow-indigo-950/30'>
            <Clapperboard className='size-7' />
          </div>
          <h1 className='text-2xl font-semibold tracking-tight'>Your next scroll starts here</h1>
          <p className='mt-2 max-w-md text-sm leading-6 text-gray-400'>There aren’t any Reels yet. Share a generated video and give the community a little inspiration.</p>
          <button
            type='button'
            onClick={() => void openCreateReel()}
            className='mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-indigo-500'
          >
            <Sparkles className='size-4' /> Share a generated video
          </button>
        </div>
      )}

      {createOpen && (
        <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm' onClick={() => setCreateOpen(false)}>
          <section
            role='dialog'
            aria-modal='true'
            aria-labelledby='create-reel-title'
            className='w-full max-w-xl rounded-2xl border border-white/10 bg-[#111] p-5 shadow-2xl'
            onClick={(event) => event.stopPropagation()}
          >
            <div className='mb-5 flex items-start justify-between gap-4'>
              <div>
                <h2 id='create-reel-title' className='text-lg font-semibold'>Create a Reel</h2>
                <p className='mt-1 text-sm text-gray-400'>Choose one of your generated videos to publish.</p>
              </div>
              <button type='button' onClick={() => setCreateOpen(false)} className='rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white' aria-label='Close'>
                <X className='size-5' />
              </button>
            </div>
            {loadingMine ? (
              <div className='flex min-h-36 items-center justify-center'><Loader2 className='size-6 animate-spin text-indigo-400' /></div>
            ) : myProjects.length ? (
              <div className='max-h-[55vh] space-y-3 overflow-y-auto'>
                {myProjects.map((project) => (
                  <div key={project.id} className='flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3'>
                    {project.generatedImage ? (
                      <img src={project.generatedImage} alt='' className='size-16 rounded-lg object-cover' />
                    ) : (
                      <div className='flex size-16 items-center justify-center rounded-lg bg-white/5'><Play className='size-5 text-gray-400' /></div>
                    )}
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-sm font-medium'>{project.productName}</p>
                      <p className='mt-1 text-xs text-gray-500'>{project.aspectRatio} · generated video</p>
                    </div>
                    <button
                      type='button'
                      disabled={publishingId === project.id}
                      onClick={() => void publishReel(project.id)}
                      className='shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium hover:bg-indigo-500 disabled:opacity-50'
                    >
                      {publishingId === project.id ? <Loader2 className='size-4 animate-spin' /> : 'Publish'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className='rounded-xl border border-white/10 bg-white/[0.03] px-5 py-8 text-center'>
                <p className='text-sm text-gray-300'>No unpublished generated videos found.</p>
                <button type='button' onClick={() => navigate('/generate')} className='mt-3 text-sm font-medium text-indigo-300 hover:text-white'>
                  Create a video
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {activeComments && (
        <CommentsDialog
          project={activeComments}
          getToken={getToken}
          userId={userId}
          onClose={() => setActiveComments(null)}
          onCountChange={(count) => setProjects((items) => items.map((item) => item.id === activeComments.id ? { ...item, commentCount: count } : item))}
        />
      )}
    </div>
  )
}

const ReelCard = ({
  project,
  isPremium,
  setProjects,
  onComments,
}: {
  project: ReelProject
  isPremium: boolean
  setProjects: Dispatch<SetStateAction<ReelProject[]>>
  onComments: () => void
}) => {
  const { getToken, userId } = useAuth()
  const { openSignIn } = useClerk()
  const navigate = useNavigate()
  const { settings } = useSettings()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [muted, setMuted] = useState(true)
  const [paused, setPaused] = useState(true)
  const [heartVisible, setHeartVisible] = useState(false)
  const [downloadOpen, setDownloadOpen] = useState(false)
  const heartTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (heartTimeout.current) clearTimeout(heartTimeout.current)
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const feed = video.closest<HTMLElement>('[data-reels-scroller]')
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        void video.play()
          .then(() => setPaused(false))
          .catch(() => setPaused(true))
      } else {
        video.pause()
        setPaused(true)
      }
    }, { root: feed, threshold: [0, 0.6] })

    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  const requireUser = () => {
    if (userId) return true
    openSignIn()
    return false
  }

  const like = async () => {
    if (!requireUser()) return
    try {
      const token = await getToken()
      const { data } = await api.post(`/api/project/${project.id}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setProjects((items) => items.map((item) => item.id === project.id ? { ...item, likedByMe: data.liked, likeCount: data.likeCount } : item))
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to update like'))
    }
  }

  const doubleClickLike = () => {
    setHeartVisible(true)
    if (heartTimeout.current) clearTimeout(heartTimeout.current)
    heartTimeout.current = setTimeout(() => setHeartVisible(false), 700)
    if (!project.likedByMe) void like()
  }

  const toggleRepost = async () => {
    if (!requireUser()) return
    try {
      const token = await getToken()
      const { data } = await api.post(`/api/project/${project.id}/repost`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setProjects((items) => items.map((item) => item.id === project.id ? { ...item, repostedByMe: data.reposted, repostCount: data.repostCount } : item))
      toast.success(data.reposted ? 'Reel reposted to your profile' : 'Repost removed')
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to repost Reel'))
    }
  }

  const download = async (quality: '480p' | '720p' | '1080p') => {
    if (!requireUser()) return
    try {
      const token = await getToken()
      const { data } = await api.get(`/api/project/${project.id}/download`, {
        params: { quality },
        headers: { Authorization: `Bearer ${token}` },
      })
      const anchor = document.createElement('a')
      anchor.href = data.url
      anchor.download = `${project.productName || 'ugc-reel'}-${quality}.mp4`
      anchor.target = '_blank'
      anchor.rel = 'noopener noreferrer'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setDownloadOpen(false)
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to download Reel'))
    }
  }

  const share = async () => {
    const url = `${window.location.origin}/share/${project.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${project.productName} - UGC Reel`, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success('Reel link copied')
      }
    } catch (error: unknown) {
      if (!(error instanceof Error && error.name === 'AbortError')) toast.error('Unable to share Reel')
    }
  }

  const togglePlayback = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play().then(() => setPaused(false)).catch(() => toast.error('Unable to play this Reel'))
    } else {
      video.pause()
      setPaused(true)
    }
  }

  return (
    <article className='relative flex h-full min-h-full w-full snap-start snap-always items-center justify-center bg-[#050505]'>
      <div className='group relative h-full w-full overflow-hidden bg-black md:h-[calc(100%-1.5rem)] md:aspect-[9/16] md:w-auto md:max-w-[28rem] md:rounded-3xl md:border md:border-white/10 md:shadow-2xl md:shadow-black/70'>
        <video
          ref={videoRef}
          src={project.generatedVideo}
          poster={project.generatedImage}
          loop
          muted={muted}
          playsInline
          preload='metadata'
          onClick={togglePlayback}
          onDoubleClick={doubleClickLike}
          className='absolute inset-0 size-full cursor-pointer object-contain'
        />
        <div className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20' />
        {heartVisible && (
          <Heart className='pointer-events-none absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 animate-ping fill-white text-white' />
        )}

        <button
          type='button'
          onClick={togglePlayback}
          className='absolute left-4 top-4 z-20 flex size-10 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white shadow-lg backdrop-blur-md transition hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60'
          aria-label={paused ? 'Play Reel' : 'Pause Reel'}
        >
          {paused ? <Play className='size-4 fill-current' /> : <Pause className='size-4 fill-current' />}
        </button>
        <button
          type='button'
          onClick={() => {
            const nextMuted = !muted
            setMuted(nextMuted)
            if (videoRef.current) videoRef.current.muted = nextMuted
          }}
          className='absolute left-16 top-4 z-20 flex size-10 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white shadow-lg backdrop-blur-md transition hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60'
          aria-label={muted ? 'Unmute Reel' : 'Mute Reel'}
        >
          {muted ? <VolumeX className='size-4' /> : <Volume2 className='size-4' />}
        </button>

        <div className='absolute bottom-0 left-0 right-20 z-10 bg-gradient-to-t from-black/95 via-black/55 to-transparent px-5 pb-6 pt-24 md:right-4'>
          <div className='mb-3 flex items-center gap-2.5'>
            {project.user?.image ? (
              <img src={project.user.image} alt='' className='size-9 rounded-full border border-white/30 object-cover ring-2 ring-white/10' />
            ) : (
              <span className='flex size-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-sm font-semibold ring-2 ring-white/5'>
                {(project.user?.name || 'C').slice(0, 1).toUpperCase()}
              </span>
            )}
            <button
              type='button'
              onClick={() => project.user?.id && navigate(`/creator/${project.user.id}`)}
              className='max-w-[180px] truncate text-sm font-semibold text-white hover:underline'
            >
              <span className='truncate'>{project.user?.name || 'Community creator'}</span>
              <VerifiedBadge isVerified={project.user?.isVerified} className='size-4' />
            </button>
          </div>
          <h2 className='truncate text-lg font-semibold tracking-tight'>{project.productName}</h2>
          {project.productDescription && <p className='mt-1.5 line-clamp-2 text-sm leading-5 text-white/75'>{project.productDescription}</p>}
        </div>

        <div className='absolute bottom-6 right-3 z-20 flex flex-col items-center gap-3 md:bottom-auto md:right-[-4.5rem] md:top-1/2 md:-translate-y-1/2'>
          <button type='button' onClick={() => void like()} className='flex flex-col items-center gap-1 text-white transition hover:scale-105' aria-pressed={project.likedByMe}>
            <span className={`flex size-11 items-center justify-center rounded-full border border-white/10 bg-black/50 shadow-lg backdrop-blur-md ${project.likedByMe ? 'text-rose-400' : ''}`}>
              <Heart className={`size-6 ${project.likedByMe ? 'fill-current' : ''}`} />
            </span>
            <span className='text-xs font-medium'>{project.likeCount ?? 0}</span>
          </button>
          <button type='button' onClick={onComments} className='flex flex-col items-center gap-1 text-white transition hover:scale-105' aria-label='Open comments'>
            <span className='flex size-11 items-center justify-center rounded-full border border-white/10 bg-black/50 shadow-lg backdrop-blur-md'><MessageCircle className='size-6' /></span>
            <span className='text-xs font-medium'>{project.commentCount ?? 0}</span>
          </button>
          <button type='button' onClick={() => void toggleRepost()} className={`flex flex-col items-center gap-1 transition hover:scale-105 ${project.repostedByMe ? 'text-indigo-300' : 'text-white'}`} aria-pressed={project.repostedByMe}>
            <span className='flex size-11 items-center justify-center rounded-full border border-white/10 bg-black/50 shadow-lg backdrop-blur-md'><Repeat2 className='size-6' /></span>
            <span className='text-xs font-medium'>{project.repostCount ?? 0}</span>
          </button>
          <button type='button' onClick={() => void share()} className='flex size-11 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white shadow-lg backdrop-blur-md transition hover:scale-105' aria-label='Share Reel'>
            <Send className='size-5' />
          </button>
          <div className='relative'>
            <button type='button' onClick={() => setDownloadOpen((open) => !open)} className='flex size-11 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white shadow-lg backdrop-blur-md transition hover:scale-105' aria-label='Download Reel'>
              <Download className='size-5' />
            </button>
            {downloadOpen && (
              <div className='absolute bottom-0 right-14 z-30 w-48 overflow-hidden rounded-xl border border-white/10 bg-[#121212]/95 p-1 shadow-xl backdrop-blur-xl'>
                <button type='button' onClick={() => void download('480p')} className='flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-white/10'>
                  <Download className='size-3.5' /> Download 480p {settings.defaultVideoQuality === '480p' ? '(default)' : ''}
                </button>
                <button type='button' onClick={() => void download('720p')} className='flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-white/10'>
                  <Download className='size-3.5' /> Download 720p {settings.defaultVideoQuality === '720p' ? '(default)' : ''}
                </button>
                {isPremium ? (
                  <button type='button' onClick={() => void download('1080p')} className='flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-white/10'>
                    <Download className='size-3.5' /> Download HD 1080p {settings.defaultVideoQuality === '1080p' ? '(default)' : ''}
                  </button>
                ) : (
                  <button type='button' onClick={() => navigate('/plans')} className='flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-indigo-200 hover:bg-indigo-500/10'>
                    <LockKeyhole className='size-3.5' /> Unlock HD 1080p
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

const CommentsDialog = ({
  project,
  getToken,
  userId,
  onClose,
  onCountChange,
}: {
  project: ReelProject
  getToken: () => Promise<string | null>
  userId: string | null | undefined
  onClose: () => void
  onCountChange: (count: number) => void
}) => {
  const { openSignIn } = useClerk()
  const [comments, setComments] = useState<ReelComment[]>([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const fetchComments = useCallback(async () => {
    try {
      const token = await getToken()
      const { data } = await api.get(`/api/project/${project.id}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setComments(data.comments)
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to load comments'))
    } finally {
      setLoading(false)
    }
  }, [getToken, project.id])

  useEffect(() => { void fetchComments() }, [fetchComments])

  const addComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = content.trim()
    if (!trimmed) return
    if (!userId) {
      openSignIn()
      return
    }
    setSubmitting(true)
    try {
      const token = await getToken()
      const { data } = await api.post(`/api/project/${project.id}/comments`, { content: trimmed }, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setComments((items) => [...items, data.comment])
      setContent('')
      onCountChange(comments.length + 1)
    } catch (error: unknown) {
      toast.error(requestError(error, 'Unable to post comment'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm' onClick={onClose}>
      <section
        role='dialog'
        aria-modal='true'
        aria-labelledby='comments-title'
        className='flex max-h-[min(80vh,700px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111]'
        onClick={(event) => event.stopPropagation()}
      >
        <header className='flex items-center justify-between border-b border-white/10 px-5 py-4'>
          <div>
            <h2 id='comments-title' className='font-semibold'>Comments</h2>
            <p className='mt-1 max-w-xs truncate text-xs text-gray-500'>{project.productName}</p>
          </div>
          <button type='button' onClick={onClose} className='rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white' aria-label='Close comments'>
            <X className='size-5' />
          </button>
        </header>
        <div className='flex-1 space-y-4 overflow-y-auto p-5'>
          {loading ? (
            <div className='flex justify-center py-10'><Loader2 className='size-5 animate-spin text-indigo-400' /></div>
          ) : comments.length ? comments.map((comment) => (
            <article key={comment.id} className='flex gap-3'>
              {comment.user?.image ? (
                <img src={comment.user.image} alt='' className='size-8 shrink-0 rounded-full object-cover' />
              ) : (
                <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs'>
                  {(comment.user?.name || 'C').slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-baseline gap-2'>
                  <p className='flex items-center gap-1.5 text-sm font-medium'>
                    {comment.user?.name || 'Creator'}
                    <VerifiedBadge isVerified={comment.user?.isVerified} className='size-3.5' />
                  </p>
                  <time className='text-[10px] text-gray-500'>{new Date(comment.createdAt).toLocaleString()}</time>
                </div>
                <p className='mt-1 break-words text-sm text-gray-300'>{comment.content}</p>
              </div>
            </article>
          )) : (
            <p className='py-10 text-center text-sm text-gray-500'>No comments yet. Start the conversation.</p>
          )}
        </div>
        <form onSubmit={addComment} className='flex gap-2 border-t border-white/10 p-4'>
          <input
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={1000}
            placeholder='Add a comment...'
            className='min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-indigo-500/50'
          />
          <button type='submit' disabled={!content.trim() || submitting} className='rounded-xl bg-indigo-600 px-4 text-sm font-medium disabled:opacity-50'>
            {submitting ? <Loader2 className='size-4 animate-spin' /> : 'Post'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default Reels
