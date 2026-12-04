<<<<<<< HEAD
import { useEffect, useMemo, useState } from 'react'
import type { Project } from '../types'
import { Loader2, Search, Sparkles } from 'lucide-react'
import ProjectCard from '../components/ProjectCard'
import { useAuth, useClerk, useUser } from '@clerk/clerk-react'
import { useNavigate } from 'react-router-dom'
import api from '../configs/axios'
import toast from 'react-hot-toast'

const Community = () => {
  const { user, isLoaded } = useUser()
  const { getToken } = useAuth()
  const { openSignIn } = useClerk()
  const navigate = useNavigate()
  const [generations, setGenerations] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [aspectRatio, setAspectRatio] = useState('all')
  const [sort, setSort] = useState('recent')

  useEffect(() => {
    if (!user) {
      if (isLoaded) openSignIn()
      return
    }

    const fetchProjects = async () => {
      setLoading(true)
      try {
        const token = await getToken()
        const { data } = await api.get('/api/project/published', {
          headers: { Authorization: `Bearer ${token}` },
        })
        setGenerations(data.projects)
      } catch (error: any) {
        toast.error(error?.response?.data?.message || error.message || 'Unable to load community videos')
      } finally {
        setLoading(false)
      }
    }

    void fetchProjects()
  }, [user, isLoaded, getToken, navigate, openSignIn])

  const visibleProjects = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return generations
      .filter((project) => aspectRatio === 'all' || project.aspectRatio === aspectRatio)
      .filter((project) => {
        if (!normalizedSearch) return true
        return [
          project.productName,
          project.name,
          project.productDescription,
          project.user?.name,
        ].some((value) => value?.toLowerCase().includes(normalizedSearch))
      })
      .sort((a, b) => {
        if (sort === 'popular') {
          return (b.likeCount ?? 0) + (b.viewCount ?? 0) - (a.likeCount ?? 0) - (a.viewCount ?? 0)
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
  }, [generations, search, aspectRatio, sort])

  return (
    <div className='min-h-screen text-white p-6 md:p-12'>
      <div className='max-w-6xl mx-auto'>
        <header className='mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between'>
          <div>
            <div className='mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300'>
              <Sparkles className='size-3.5' /> Creator community
            </div>
            <h1 className='text-3xl md:text-4xl font-semibold mb-3'>Community</h1>
            <p className='text-gray-400'>Discover, save, and remix ideas from the UGC.ai community.</p>
          </div>
          <button
            onClick={() => navigate('/collections')}
            className='rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-gray-200 transition hover:bg-white/10'
          >
            Saved videos &amp; collections
          </button>
        </header>

        <section className='mb-8 grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-[1fr_auto_auto] sm:p-4'>
          <label className='flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-3'>
            <Search className='size-4 shrink-0 text-gray-500' />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder='Search videos, products, or creators'
              className='w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-gray-500'
              aria-label='Search community'
            />
          </label>
          <select
            value={aspectRatio}
            onChange={(event) => setAspectRatio(event.target.value)}
            className='rounded-xl border border-white/10 bg-[#151515] px-4 py-3 text-sm text-gray-200 outline-none focus:border-indigo-500/50'
            aria-label='Filter by aspect ratio'
          >
            <option value='all'>All formats</option>
            <option value='9:16'>Portrait · 9:16</option>
            <option value='16:9'>Landscape · 16:9</option>
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className='rounded-xl border border-white/10 bg-[#151515] px-4 py-3 text-sm text-gray-200 outline-none focus:border-indigo-500/50'
            aria-label='Sort community videos'
          >
            <option value='recent'>Recently shared</option>
            <option value='popular'>Popular</option>
          </select>
        </section>

        {loading ? (
          <div className='flex min-h-72 items-center justify-center'>
            <Loader2 className='size-7 animate-spin text-indigo-400' />
          </div>
        ) : visibleProjects.length ? (
          <>
            <p className='mb-4 text-xs text-gray-500'>{visibleProjects.length} videos</p>
            <div className='columns-1 gap-4 sm:columns-2 lg:columns-3'>
              {visibleProjects.map((project) => (
                <ProjectCard key={project.id} gen={project} setGenerations={setGenerations} forCommunity />
              ))}
            </div>
          </>
        ) : (
          <div className='rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center'>
            <div className='mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-white/5 text-gray-400'>
              <Search className='size-5' />
            </div>
            <h2 className='text-lg font-medium text-white'>No videos found</h2>
            <p className='mt-2 text-sm text-gray-400'>Try another search or clear the selected format.</p>
            <button
              onClick={() => { setSearch(''); setAspectRatio('all') }}
              className='mt-5 text-sm font-medium text-indigo-400 hover:text-white'
            >
              Clear filters
            </button>
          </div>
        )}
=======
import { useEffect, useState } from 'react'
import type { Project } from '../types';
import { Loader2 } from 'lucide-react';
import ProjectCard from '../components/ProjectCard';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import api from '../configs/axios';
import toast from 'react-hot-toast';

const Community = () => {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const [generations, setGenerations] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    try {
      const token = await getToken();
      const { data } = await api.get('/api/project/published', { headers: { Authorization: `Bearer ${token}` } });
      setGenerations(data.projects);
      setLoading(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message);
      console.log(error)
    }
  }

  useEffect(() => {
    if(user){
      fetchProjects();
    }else if(isLoaded && !user){
      navigate('/login');
    }
  }, [user])

  return loading ? (
    <div className='flex items-center justify-center min-h-screen'>
      <Loader2 className='size-7 animate-spin text-white' />
    </div>
  ) : (
    <div className='min-h-screen text-white p-6 md:p-12'>
      <div className='max-w-6xl mx-auto'>
        <header className='mb-12'>
          <h1 className='text-3xl md:text-4xl font-semibold mb-4'>Community</h1>
          <p className='text-gray-400 '>See what others are creating with UGC.ai</p>
        </header>
        {/* Project List */}
        <div className='columns-1 sm:columns-2 lg:columns-3 gap-4'>
          {generations?.map((project) => (
            <ProjectCard key={project.id} gen={project} setGenerations={setGenerations} forCommunity={true} />
          ))}
        </div>
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
      </div>
    </div>
  )
}

export default Community
