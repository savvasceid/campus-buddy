import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthProvider'

const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
const fmt = (t) => t.slice(0, 5)

export default function Reminders() {
  const { session } = useAuth()
  const myId = session.user.id
  const todayDow = new Date().getDay() // 0=Κυριακή, ίδιο με extract(dow)

  const [buildings, setBuildings] = useState([])
  const [selected, setSelected] = useState('')
  const [courses, setCourses] = useState([])
  const [reminders, setReminders] = useState([])
  const [message, setMessage] = useState(null)
  const [pending, setPending] = useState(null)
  const [minutesBefore, setMinutesBefore] = useState(10)

  useEffect(() => {
    supabase.from('buildings').select('*').then(({ data }) => setBuildings(data || []))
    loadReminders()
  }, [])

  async function loadReminders() {
    const { data } = await supabase
      .from('reminders')
      .select('*, courses(name, start_time)')
      .eq('student_id', myId)
    setReminders(data || [])
  }

  async function loadCourses(buildingId) {
    setSelected(buildingId); setCourses([]); setMessage(null); setPending(null)
    if (!buildingId) return
    const { data } = await supabase
      .from('courses')
      .select('*, rooms!inner(name, building_id)')
      .eq('rooms.building_id', buildingId)
      .eq('day_of_week', todayDow)
      .order('start_time', { ascending: true })
    setCourses((data || []).filter((c) => toMin(c.end_time) >= nowMin()))
  }

  async function confirmReminder() {
    const c = pending
    const minsUntil = toMin(c.start_time) - nowMin()
    if (minsUntil < 10) {
      setMessage({ type: 'error', text: 'Αδυναμία ορισμού υπενθύμισης: Το μάθημα ξεκινά άμεσα ή είναι σε εξέλιξη.' })
      setPending(null); return
    }
    const { error } = await supabase.from('reminders').upsert(
      { student_id: myId, course_id: c.id, minutes_before: minutesBefore },
      { onConflict: 'student_id,course_id' }
    )
    if (error) { setMessage({ type: 'error', text: error.message }); return }
    setMessage({ type: 'success', text: `Η υπενθύμιση για «${c.name}» ορίστηκε (${minutesBefore} λεπτά πριν).` })
    setPending(null); loadReminders()
  }

  return (
    <div className="h-full overflow-auto bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Υπενθυμίσεις Μαθημάτων</h1>

        {/* Επιλογή κτιρίου */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <label className="block text-sm font-medium mb-2">Επίλεξε κτίριο:</label>
          <select value={selected} onChange={(e) => loadCourses(e.target.value)}
            className="w-full border rounded-lg px-3 py-2">
            <option value="">— Επίλεξε —</option>
            {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>

        {message && (
          <p className={`text-sm mb-4 p-3 rounded-lg ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message.text}
          </p>
        )}

        {/* Μαθήματα της ημέρας */}
        {selected && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-3">Σημερινά μαθήματα</h2>
            {courses.length === 0 ? (
              <p className="text-gray-500">Δεν υπάρχουν τρέχοντα/επερχόμενα μαθήματα σήμερα.</p>
            ) : (
              <ul className="space-y-3">
                {courses.map((c) => {
                  const upcoming = toMin(c.start_time) > nowMin()
                  return (
                    <li key={c.id} className="bg-white rounded-lg shadow p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold">{c.name}</h3>
                          <p className="text-sm text-gray-500">
                            {fmt(c.start_time)}–{fmt(c.end_time)} · {c.rooms.name}
                            {upcoming
                              ? <span className="ml-2 text-blue-600">επερχόμενο</span>
                              : <span className="ml-2 text-orange-600">σε εξέλιξη</span>}
                          </p>
                        </div>
                        {upcoming && (
                          <button onClick={() => { setMessage(null); setMinutesBefore(10); setPending(c) }}
                            className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700">
                            🔔 Υπενθύμιση
                          </button>
                        )}
                      </div>

                      {pending?.id === c.id && (
                        <div className="mt-3 border-t pt-3">
                          <p className="text-sm mb-2">Ειδοποίηση πόσα λεπτά πριν;</p>
                          <div className="flex gap-2 mb-3">
                            {[10, 15, 30].map((m) => (
                              <button key={m} onClick={() => setMinutesBefore(m)}
                                className={`rounded-lg px-3 py-1 text-sm ${minutesBefore === m ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>
                                {m} λεπτά
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <button onClick={confirmReminder}
                              className="bg-green-600 text-white rounded-lg px-4 py-1 text-sm font-medium hover:bg-green-700">
                              Επιβεβαίωση
                            </button>
                            <button onClick={() => setPending(null)}
                              className="bg-gray-200 rounded-lg px-4 py-1 text-sm font-medium hover:bg-gray-300">
                              Άκυρο
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {/* Οι υπενθυμίσεις μου */}
        <h2 className="text-lg font-semibold mb-3">Οι υπενθυμίσεις μου ({reminders.length})</h2>
        {reminders.length === 0 ? (
          <p className="text-gray-500">Δεν έχεις ορίσει υπενθυμίσεις.</p>
        ) : (
          <ul className="space-y-2">
            {reminders.map((r) => (
              <li key={r.id} className="bg-white rounded-lg shadow p-3 text-sm flex justify-between">
                <span>🔔 {r.courses?.name} (στις {r.courses ? fmt(r.courses.start_time) : ''})</span>
                <span className="text-gray-500">{r.minutes_before} λεπτά πριν</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}