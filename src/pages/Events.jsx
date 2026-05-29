import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthProvider'

export default function Events() {
  const { session } = useAuth()
  const [events, setEvents] = useState([])
  const [title, setTitle] = useState('')
  const [eventType, setEventType] = useState('')
  const [description, setDescription] = useState('')
  const [locationName, setLocationName] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function loadEvents() {
    const { data } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })
    setEvents(data || [])
  }

  useEffect(() => {
    loadEvents()
  }, [])

  async function handleCreate(e) {
    e.preventDefault()
    setError(null)

    // Έλεγχος υποχρεωτικών πεδίων (Use Case B - εναλλακτική ροή 1)
    if (!title.trim() || !eventType.trim()) {
      setError('Παρακαλώ συμπληρώστε τα υποχρεωτικά πεδία (Τίτλος και Είδος).')
      return
    }

    setSaving(true)
    const { error } = await supabase.from('events').insert({
      creator_id: session.user.id,
      title: title.trim(),
      event_type: eventType.trim(),
      description: description.trim() || null,
      location_name: locationName.trim() || null,
    })
    setSaving(false)

    if (error) {
      setError(error.message)
      return
    }

    // Καθάρισμα φόρμας + ανανέωση λίστας
    setTitle('')
    setEventType('')
    setDescription('')
    setLocationName('')
    loadEvents()
  }

  return (
    <div className="h-full overflow-auto bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Events</h1>

        {/* Φόρμα δημιουργίας */}
        <form onSubmit={handleCreate} className="bg-white rounded-xl shadow p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Δημιουργία νέου Event</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" placeholder="Τίτλος *" value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border rounded-lg px-3 py-2" />
            <input type="text" placeholder="Είδος (π.χ. Πάρτι, Ομάδα μελέτης) *" value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="border rounded-lg px-3 py-2" />
            <input type="text" placeholder="Τοποθεσία (προαιρετικό)" value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="border rounded-lg px-3 py-2 sm:col-span-2" />
            <textarea placeholder="Περιγραφή (προαιρετικό)" value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border rounded-lg px-3 py-2 sm:col-span-2" rows={3} />
          </div>

          {error && <p className="text-red-600 text-sm mt-3">{error}</p>}

          <button type="submit" disabled={saving}
            className="mt-4 bg-blue-600 text-white rounded-lg px-5 py-2 font-semibold hover:bg-blue-700 disabled:opacity-50">
            {saving ? 'Δημοσίευση...' : 'Δημοσίευση'}
          </button>
        </form>

        {/* Λίστα events */}
        <h2 className="text-lg font-semibold mb-3">Όλα τα Events ({events.length})</h2>
        {events.length === 0 ? (
          <p className="text-gray-500">Δεν υπάρχουν events ακόμα.</p>
        ) : (
          <ul className="space-y-3">
            {events.map((ev) => (
              <li key={ev.id} className="bg-white rounded-lg shadow p-4">
                <div className="flex justify-between items-start">
                  <h3 className="font-semibold">{ev.title}</h3>
                  <span className="text-xs bg-blue-100 text-blue-700 rounded-full px-2 py-1">
                    {ev.event_type}
                  </span>
                </div>
                {ev.location_name && (
                  <p className="text-sm text-gray-500 mt-1">📍 {ev.location_name}</p>
                )}
                {ev.description && (
                  <p className="text-sm text-gray-700 mt-2">{ev.description}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}