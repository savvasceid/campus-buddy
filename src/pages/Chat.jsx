import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthProvider'

export default function Chat() {
  const { session } = useAuth()
  const myId = session.user.id

  const [chat, setChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [names, setNames] = useState({})
  const [input, setInput] = useState('')

  const [drafts, setDrafts] = useState([])
  const [showDrafts, setShowDrafts] = useState(false)

  const endRef = useRef(null)

  // Φόρτωση ονομάτων χρηστών (για εμφάνιση στα μηνύματα)
  useEffect(() => {
    supabase.from('profiles').select('id, full_name').then(({ data }) => {
      const map = {}
      ;(data || []).forEach((p) => { map[p.id] = p.full_name })
      setNames(map)
    })
  }, [])

  // Φόρτωση του group chat (το πρώτο διαθέσιμο)
  useEffect(() => {
    supabase.from('group_chats').select('*').limit(1).single().then(({ data }) => {
      setChat(data)
    })
  }, [])

  // Φόρτωση μηνυμάτων + real-time συνδρομή
  useEffect(() => {
    if (!chat) return

    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('group_chat_id', chat.id)
        .eq('is_draft', false)
        .order('created_at', { ascending: true })
      setMessages(data || [])
    }
    loadMessages()

    // Real-time: ακούμε για νέα μηνύματα στο συγκεκριμένο chat
    const channel = supabase
      .channel(`chat-${chat.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `group_chat_id=eq.${chat.id}`,
        },
        (payload) => {
          const msg = payload.new
          if (msg.is_draft) return // τα drafts δεν μπαίνουν στη ροή
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          )
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [chat])

  // Auto-scroll στο τέλος όταν έρχονται νέα μηνύματα
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function loadDrafts() {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('is_draft', true)
      .eq('sender_id', myId)
      .order('created_at', { ascending: false })
    setDrafts(data || [])
  }

  async function handleSend(isDraft) {
    if (!input.trim() || !chat) return
    const { error } = await supabase.from('messages').insert({
      group_chat_id: chat.id,
      sender_id: myId,
      content: input.trim(),
      is_draft: isDraft,
    })
    if (error) { alert(error.message); return }
    setInput('')
    if (isDraft) { loadDrafts(); setShowDrafts(true) }
  }

  function nameFor(senderId) {
    if (senderId === myId) return 'Εσύ'
    return names[senderId] || 'Φοιτητής'
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header του chat */}
      <div className="flex justify-between items-center px-6 py-3 bg-white border-b">
        <h1 className="text-lg font-bold">{chat ? chat.name : 'Φόρτωση...'}</h1>
        <button
          onClick={() => { if (!showDrafts) loadDrafts(); setShowDrafts((s) => !s) }}
          className="text-sm bg-gray-100 hover:bg-gray-200 rounded-lg px-3 py-1 font-medium">
          {showDrafts ? 'Πίσω στο Chat' : '📝 Τα Πρόχειρά Μου'}
        </button>
      </div>

      {/* Περιοχή μηνυμάτων ή προχείρων */}
      <div className="flex-1 overflow-auto p-6 space-y-3">
        {showDrafts ? (
          drafts.length === 0 ? (
            <p className="text-gray-500">Δεν έχεις πρόχειρα μηνύματα.</p>
          ) : (
            drafts.map((d) => (
              <div key={d.id} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 max-w-md">
                <p className="text-xs text-yellow-700 mb-1">Πρόχειρο</p>
                <p className="text-sm whitespace-pre-wrap">{d.content}</p>
              </div>
            ))
          )
        ) : (
          <>
            {messages.map((m) => {
              const mine = m.sender_id === myId
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-md rounded-2xl px-4 py-2 ${mine ? 'bg-blue-600 text-white' : 'bg-white border'}`}>
                    <p className={`text-xs mb-0.5 ${mine ? 'text-blue-100' : 'text-gray-400'}`}>
                      {nameFor(m.sender_id)}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                </div>
              )
            })}
            <div ref={endRef} />
          </>
        )}
      </div>

      {/* Input */}
      {!showDrafts && (
        <div className="bg-white border-t p-4">
          <div className="max-w-3xl mx-auto flex gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(false) }
              }}
              placeholder="Γράψε μήνυμα... (Enter για αποστολή)"
              className="flex-1 border rounded-lg px-3 py-2 resize-none"
              rows={1}
            />
            <button onClick={() => handleSend(false)}
              className="bg-blue-600 text-white rounded-lg px-4 py-2 font-semibold hover:bg-blue-700">
              Αποστολή
            </button>
            <button onClick={() => handleSend(true)}
              className="bg-gray-200 rounded-lg px-3 py-2 text-sm font-medium hover:bg-gray-300"
              title="Αποθήκευση στο πρόχειρο">
              Πρόχειρο
            </button>
          </div>
        </div>
      )}
    </div>
  )
}