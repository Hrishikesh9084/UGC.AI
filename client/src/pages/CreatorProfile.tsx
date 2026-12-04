import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth, useClerk, useUser } from '@clerk/clerk-react'
import { ArrowLeft, Ban, Loader2, UserCheck, UserPlus, UserRound, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../configs/axios'
import ProjectCard from '../components/ProjectCard'
import VerifiedBadge from '../components/VerifiedBadge'
import type { Project } from '../types'

interface CreatorProfileData {
  user: {
    id: string;
    name?: string;
    image?: string;
    isVerified?: boolean;
    bio?: string;
    portfolioUrl?: string;
    socialLinks?: Record<string, string>;
  }
  projects: Project[]
  followerCount: number
  followingCount: number
  isFollowing: boolean
}

const CreatorProfile = () => {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { getToken } = useAuth()
  const { openSignIn } = useClerk()
  const { user } = useUser()
  const [profile, setProfile] = useState<CreatorProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [followPending, setFollowPending] = useState(false)

  useEffect(() => {
    if (!userId) return

    const fetchProfile = async () => {
      try {
        const token = await getToken()
        const { data } = await api.get(`/api/user/${userId}/profile`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
        setProfile(data)
      } catch (error: any) {
        toast.error(error?.response?.data?.message || error.message || 'Unable to load creator profile')
      } finally {
        setLoading(false)
      }
    }

    void fetchProfile()
  }, [userId, getToken])

  const blockCreator = async () => {
    if (!userId || !user) {
      openSignIn()
      return
    }
    if (!window.confirm(`Block ${profile?.user.name || 'this creator'}? Their content and interactions will be hidden from you.`)) return
    try {
      const token = await getToken()
      await api.post(`/api/user/blocked-users/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      toast.success('Creator blocked')
      navigate('/community')
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to block creator')
    }
  }

  const toggleFollow = async () => {
    if (!profile || !userId || followPending) return
    if (!user) {
      openSignIn()
      return
    }
    setFollowPending(true)
    try {
      const token = await getToken()
      const { data } = await api.post(`/api/user/${userId}/follow`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setProfile((current) => current ? {
        ...current,
        isFollowing: data.following,
        followerCount: data.followerCount,
      } : current)
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to update follow')
    } finally {
      setFollowPending(false)
    }
  }

  if (loading) {
    return <div className='flex min-h-screen items-center justify-center'><Loader2 className='size-7 animate-spin text-indigo-400' /></div>
  }

  if (!profile) {
    return (
      <div className='min-h-screen px-6 py-20 text-center text-white'>
        <p className='text-lg font-medium'>Creator not found</p>
        <button onClick={() => navigate('/community')} className='mt-4 text-sm text-indigo-400'>Back to Community</button>
      </div>
    )
  }

  return (
    <div className='min-h-screen p-6 text-white md:p-12'>
      <div className='mx-auto max-w-6xl'>
        <button onClick={() => navigate(-1)} className='mb-7 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white'>
          <ArrowLeft className='size-4' /> Back
        </button>
        <section className='mb-10 flex flex-col gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8'>
          <div className='flex items-center gap-5'>
            {profile.user.image ? (
              <img src={profile.user.image} alt='' className='size-20 rounded-2xl border border-white/10 object-cover' />
            ) : (
              <span className='flex size-20 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-gray-400'>
                <UserRound className='size-8' />
              </span>
            )}
            <div>
              <p className='text-xs uppercase tracking-[0.18em] text-indigo-300'>Creator profile</p>
              <h1 className='mt-2 flex items-center gap-2 text-2xl font-semibold sm:text-3xl'>
                {profile.user.name || 'UGC.ai creator'}
                <VerifiedBadge isVerified={profile.user.isVerified} />
              </h1>
              <p className='mt-2 flex items-center gap-2 text-sm text-gray-400'>
                <Users className='size-4' /> {profile.followerCount} followers <span className='text-gray-700'>·</span> {profile.followingCount} following
              </p>
              {profile.user.bio && <p className='mt-3 max-w-xl text-sm text-gray-300'>{profile.user.bio}</p>}
              <div className='mt-3 flex flex-wrap gap-3 text-xs text-indigo-300'>
                {profile.user.portfolioUrl && <a href={profile.user.portfolioUrl} target='_blank' rel='noreferrer'>Portfolio</a>}
                {Object.entries(profile.user.socialLinks || {}).map(([network, url]) => (
                  <a key={network} href={url} target='_blank' rel='noreferrer' className='capitalize'>{network}</a>
                ))}
              </div>
            </div>
          </div>
          {user?.id !== profile.user.id && (
            <div className='flex gap-2'>
              <button
                onClick={() => void toggleFollow()}
                disabled={followPending}
                aria-pressed={profile.isFollowing}
                aria-label={profile.isFollowing ? `Unfollow ${profile.user.name || 'creator'}` : `Follow ${profile.user.name || 'creator'}`}
                className={`inline-flex min-w-32 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-wait disabled:opacity-60 ${profile.isFollowing ? 'border border-white/15 bg-white/5 text-white hover:bg-white/10' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
              >
                {followPending ? (
                  <><Loader2 className='size-4 animate-spin' /> Updating</>
                ) : profile.isFollowing ? (
                  <><UserCheck className='size-4' /> Following</>
                ) : (
                  <><UserPlus className='size-4' /> Follow</>
                )}
              </button>
              {user && (
                <button onClick={() => void blockCreator()} className='inline-flex items-center gap-2 rounded-xl border border-red-400/20 px-4 py-3 text-sm text-red-300 hover:bg-red-500/10'>
                  <Ban className='size-4' /> Block
                </button>
              )}
            </div>
          )}
        </section>

        <div className='mb-5 flex items-end justify-between'>
          <div>
            <h2 className='text-xl font-semibold'>Published videos</h2>
            <p className='mt-1 text-sm text-gray-500'>{profile.projects.length} creations</p>
          </div>
        </div>
        {profile.projects.length ? (
          <div className='columns-1 gap-4 sm:columns-2 lg:columns-3'>
            {profile.projects.map((project) => <ProjectCard key={project.id} gen={project} setGenerations={() => {}} forCommunity />)}
          </div>
        ) : (
          <div className='rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center text-sm text-gray-500'>No public videos yet.</div>
        )}
      </div>
    </div>
  )
}

export default CreatorProfile
