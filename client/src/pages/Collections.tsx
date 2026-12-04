import { useEffect, useMemo, useState } from 'react'
import { FolderHeart, FolderPlus, Loader2, Plus, Bookmark } from 'lucide-react'
import { useAuth, useClerk, useUser } from '@clerk/clerk-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../configs/axios'
import ProjectCard from '../components/ProjectCard'
import type { Project } from '../types'

interface CollectionRecord {
  id: string
  name: string
  projects?: (Project | { project: Project })[]
}

const getCollectionProjects = (collection: CollectionRecord): Project[] =>
  (collection.projects ?? []).map((item) => 'project' in item ? item.project : item)

const Collections = () => {
  const { getToken } = useAuth()
  const { openSignIn } = useClerk()
  const { user, isLoaded } = useUser()
  const navigate = useNavigate()
  const [bookmarks, setBookmarks] = useState<Project[]>([])
  const [collections, setCollections] = useState<CollectionRecord[]>([])
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null)
  const [collectionName, setCollectionName] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!user) {
      if (isLoaded) openSignIn()
      return
    }

    const fetchSaved = async () => {
      try {
        const token = await getToken()
        const headers = { Authorization: `Bearer ${token}` }
        const [bookmarkResponse, collectionResponse] = await Promise.all([
          api.get('/api/user/bookmarks', { headers }),
          api.get('/api/user/collections', { headers }),
        ])
        setBookmarks(bookmarkResponse.data.projects)
        setCollections(collectionResponse.data.collections)
      } catch (error: any) {
        toast.error(error?.response?.data?.message || error.message || 'Unable to load saved videos')
      } finally {
        setLoading(false)
      }
    }

    void fetchSaved()
  }, [user, isLoaded, getToken, navigate, openSignIn])

  const selectedCollection = collections.find((collection) => collection.id === selectedCollectionId)
  const selectedProjects = useMemo(
    () => selectedCollection ? getCollectionProjects(selectedCollection) : bookmarks,
    [selectedCollection, bookmarks],
  )

  const createCollection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = collectionName.trim()
    if (!name || creating) return

    setCreating(true)
    try {
      const token = await getToken()
      const { data } = await api.post('/api/user/collections', { name }, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setCollections((items) => [...items, data.collection])
      setCollectionName('')
      setSelectedCollectionId(data.collection.id)
      toast.success('Collection created')
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to create collection')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className='min-h-screen p-6 text-white md:p-12'>
      <div className='mx-auto max-w-6xl'>
        <header className='mb-8'>
          <div className='mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300'>
            <FolderHeart className='size-3.5' /> Your library
          </div>
          <h1 className='text-3xl font-semibold md:text-4xl'>Saved videos</h1>
          <p className='mt-3 text-gray-400'>Keep inspiring community videos and organize them into collections.</p>
        </header>

        <div className='grid gap-6 lg:grid-cols-[260px_1fr]'>
          <aside className='h-fit rounded-2xl border border-white/10 bg-white/[0.03] p-3'>
            <button
              onClick={() => setSelectedCollectionId(null)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition ${!selectedCollectionId ? 'bg-indigo-500/15 text-indigo-300' : 'text-gray-300 hover:bg-white/5'}`}
            >
              <span className='flex items-center gap-2'><Bookmark className='size-4' /> All saved</span>
              <span className='text-xs opacity-70'>{bookmarks.length}</span>
            </button>
            <div className='my-3 border-t border-white/10' />
            <p className='px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-gray-500'>Collections</p>
            <div className='space-y-1'>
              {collections.map((collection) => (
                <button
                  key={collection.id}
                  onClick={() => setSelectedCollectionId(collection.id)}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition ${selectedCollectionId === collection.id ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                >
                  <FolderPlus className='size-4 shrink-0' />
                  <span className='truncate'>{collection.name}</span>
                </button>
              ))}
            </div>
            <form onSubmit={(event) => void createCollection(event)} className='mt-4 flex gap-2 border-t border-white/10 pt-4'>
              <input
                value={collectionName}
                onChange={(event) => setCollectionName(event.target.value)}
                placeholder='New collection'
                maxLength={60}
                aria-label='New collection name'
                className='min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none placeholder:text-gray-600 focus:border-indigo-500/50'
              />
              <button disabled={creating || !collectionName.trim()} aria-label='Create collection' className='rounded-lg bg-indigo-600 px-3 text-white transition hover:bg-indigo-700 disabled:opacity-50'>
                {creating ? <Loader2 className='size-4 animate-spin' /> : <Plus className='size-4' />}
              </button>
            </form>
          </aside>

          <section>
            <div className='mb-4 flex items-center justify-between'>
              <div>
                <h2 className='text-xl font-medium'>{selectedCollection?.name ?? 'All saved videos'}</h2>
                <p className='mt-1 text-xs text-gray-500'>{selectedProjects.length} videos</p>
              </div>
            </div>
            {loading ? (
              <div className='flex min-h-64 items-center justify-center'><Loader2 className='size-7 animate-spin text-indigo-400' /></div>
            ) : selectedProjects.length ? (
              <div className='columns-1 gap-4 sm:columns-2 xl:columns-3'>
                {selectedProjects.map((project) => <ProjectCard key={project.id} gen={project} setGenerations={setBookmarks} forCommunity showCommunityActions={project.isPublished} />)}
              </div>
            ) : (
              <div className='rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center'>
                <Bookmark className='mx-auto size-7 text-gray-600' />
                <p className='mt-4 font-medium text-gray-300'>{selectedCollection ? 'This collection is empty' : 'Nothing saved yet'}</p>
                <p className='mt-2 text-sm text-gray-500'>Save a Community video to find it here later.</p>
                <button onClick={() => navigate('/community')} className='mt-5 rounded-lg bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/15'>Explore Community</button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export default Collections
