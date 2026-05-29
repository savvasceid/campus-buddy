import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthProvider'

const TITLE_LIMIT = 100
const CONTENT_LIMIT = 1000
const REPLY_LIMIT = 500

export default function Posts() {
  const { session } = useAuth()
  const [posts, setPosts] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const [replyingTo, setReplyingTo] = useState(null)
  const [replyContent, setReplyContent] = useState('')
  const [replyError, setReplyError] = useState(null)

  async function loadPosts() {
    const { data } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: true })
    setPosts(data || [])
  }

  useEffect(() => {
    loadPosts()
  }, [])

  async function handleCreate(e) {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Παρακαλώ συμπληρώστε το υποχρεωτικό πεδίο (Τίτλος).') // Use Case C - εναλλ. ροή 1
      return
    }
    if (!content.trim()) {
      setError('Παρακαλώ συμπληρώστε το περιεχόμενο.')
      return
    }
    if (title.length > TITLE_LIMIT || content.length > CONTENT_LIMIT) {
      setError('Έχετε υπερβεί το όριο χαρακτήρων.') // Use Case C - εναλλ. ροή 2
      return
    }

    setSaving(true)
    const { error } = await supabase.from('posts').insert({
      author_id: session.user.id,
      title: title.trim(),
      content: content.trim(),
      parent_post_id: null,
    })
    setSaving(false)
    if (error) { setError(error.message); return }

    setTitle('')
    setContent('')
    loadPosts()
  }

  async function handleReply(parentId) {
    setReplyError(null)
    if (!replyContent.trim()) {
      setReplyError('Γράψε κάτι πριν τη δημοσίευση.')
      return
    }
    if (replyContent.length > REPLY_LIMIT) {
      setReplyError('Έχετε υπερβεί το όριο χαρακτήρων.')
      return
    }
    const { error } = await supabase.from('posts').insert({
      author_id: session.user.id,
      title: null,
      content: replyContent.trim(),
      parent_post_id: parentId,
    })
    if (error) { setReplyError(error.message); return }

    setReplyContent('')
    setReplyingTo(null)
    loadPosts()
  }

  const mainPosts = posts.filter((p) => !p.parent_post_id)
  const repliesOf = (postId) => posts.filter((p) => p.parent_post_id === postId)

  return (
    <div className="h-full overflow-auto bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Posts</h1>

        {/* Φόρμα δημιουργίας */}
        <form onSubmit={handleCreate} className="bg-white rounded-xl shadow p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Νέα ανάρτηση</h2>

          <input type="text" placeholder="Τίτλος *" value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 mb-1" />
          <p className={`text-xs text-right mb-3 ${title.length > TITLE_LIMIT ? 'text-red-600' : 'text-gray-400'}`}>
            {title.length}/{TITLE_LIMIT}
          </p>

          <textarea placeholder="Περιεχόμενο *" value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 mb-1" rows={4} />
          <p className={`text-xs text-right mb-3 ${content.length > CONTENT_LIMIT ? 'text-red-600' : 'text-gray-400'}`}>
            {content.length}/{CONTENT_LIMIT}
          </p>

          {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

          <button type="submit" disabled={saving}
            className="bg-blue-600 text-white rounded-lg px-5 py-2 font-semibold hover:bg-blue-700 disabled:opacity-50">
            {saving ? 'Δημοσίευση...' : 'Δημοσίευση'}
          </button>
        </form>

        {/* Λίστα posts */}
        <h2 className="text-lg font-semibold mb-3">Αναρτήσεις ({mainPosts.length})</h2>
        {mainPosts.length === 0 ? (
          <p className="text-gray-500">Δεν υπάρχουν αναρτήσεις ακόμα.</p>
        ) : (
          <ul className="space-y-4">
            {mainPosts.map((post) => (
              <li key={post.id} className="bg-white rounded-lg shadow p-4">
                <h3 className="font-semibold text-lg">{post.title}</h3>
                <p className="text-gray-700 mt-1 whitespace-pre-wrap">{post.content}</p>

                {repliesOf(post.id).length > 0 && (
                  <div className="mt-4 pl-4 border-l-2 border-gray-200 space-y-2">
                    {repliesOf(post.id).map((reply) => (
                      <div key={reply.id} className="text-sm text-gray-700">
                        <span className="text-gray-400">↳ </span>
                        <span className="whitespace-pre-wrap">{reply.content}</span>
                      </div>
                    ))}
                  </div>
                )}

                {replyingTo === post.id ? (
                  <div className="mt-3">
                    <textarea value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder="Η απάντησή σου..."
                      className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
                    <p className={`text-xs text-right ${replyContent.length > REPLY_LIMIT ? 'text-red-600' : 'text-gray-400'}`}>
                      {replyContent.length}/{REPLY_LIMIT}
                    </p>
                    {replyError && <p className="text-red-600 text-xs mb-2">{replyError}</p>}
                    <div className="flex gap-2">
                      <button onClick={() => handleReply(post.id)}
                        className="bg-blue-600 text-white rounded-lg px-3 py-1 text-sm font-medium hover:bg-blue-700">
                        Απάντηση
                      </button>
                      <button onClick={() => { setReplyingTo(null); setReplyContent(''); setReplyError(null) }}
                        className="bg-gray-200 rounded-lg px-3 py-1 text-sm font-medium hover:bg-gray-300">
                        Άκυρο
                      </button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => { setReplyingTo(post.id); setReplyContent(''); setReplyError(null) }}
                    className="mt-3 text-sm text-blue-600 hover:underline">
                    💬 Απάντηση
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}