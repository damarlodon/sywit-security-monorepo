import React, { useState } from 'react'
import { Hash, Send, CheckCircle2, Circle, Plus } from 'lucide-react'
import Avatar from '../components/Avatar'

const CHANNEL_META = [
  { id: 'keuangan', label: 'keuangan', dept: 'Keuangan', desc: 'Diskusi laporan finansial, audit & rekonsiliasi' },
  { id: 'operasional', label: 'operasional', dept: 'Operasional', desc: 'Koordinasi kegiatan lapangan & logistik' },
  { id: 'sdm', label: 'sdm', dept: 'SDM', desc: 'Kebijakan internal, absensi & onboarding' },
  { id: 'rnd', label: 'r&d', dept: 'R&D', desc: 'Riset produk, evaluasi data & inovasi' },
  { id: 'umum', label: 'umum', dept: 'Umum', desc: 'Pengumuman kolaborasi lintas seluruh departemen' },
]

const INITIAL_MESSAGES = {
  keuangan: [
    {
      id: 1,
      sender: 'Siti Rahma',
      role: 'Financial Analyst',
      time: '09:14',
      text: 'Rekapitulasi penjualan Q4 sudah diunggah ke folder Keuangan. Mohon tinjauan dari Administrator.',
    },
    {
      id: 2,
      sender: 'Damar N.',
      role: 'Administrator',
      time: '09:28',
      text: 'Terima kasih Siti. Pastikan Laporan Audit Internal diberi label akses Terbatas (Manajemen).',
    },
  ],
  operasional: [
    {
      id: 3,
      sender: 'Andi Pratama',
      role: 'Operations Lead',
      time: '08:45',
      text: 'Foto kunjungan klien Bandung sudah masuk di repositori Arsip Media & Foto Lapangan.',
    },
  ],
  sdm: [
    {
      id: 4,
      sender: 'Dewi Lestari',
      role: 'HR Specialist',
      time: 'Kemarin',
      text: 'Pedoman Kerja Internal 2026 versi terbaru telah terverifikasi dan berlaku untuk seluruh divisi.',
    },
  ],
  rnd: [
    {
      id: 5,
      sender: 'Budi Santoso',
      role: 'Product Researcher',
      time: '10:15',
      text: 'Draft ringkasan riset produk Q1 sedang disiapkan untuk tinjauan kuartal depan.',
    },
  ],
  umum: [
    {
      id: 6,
      sender: 'Damar N.',
      role: 'Administrator',
      time: '10:02',
      text: 'Pengingat: seluruh karyawan wajib mengaktifkan autentikasi dua faktor (MFA) di menu Pengaturan Akun.',
    },
  ],
}

const INITIAL_TASKS_BY_CHANNEL = {
  keuangan: [
    { id: 101, title: 'Verifikasi laporan audit internal Q4 2026', dept: 'Keuangan', done: true },
    { id: 102, title: 'Rekonsiliasi transaksi penjualan Desember', dept: 'Keuangan', done: false },
    { id: 103, title: 'Finalisasi arsip pajak tahunan', dept: 'Keuangan', done: false },
  ],
  operasional: [
    { id: 201, title: 'Sinkronisasi arsip foto kunjungan klien Bandung', dept: 'Operasional', done: true },
    { id: 202, title: 'Cek jadwal distribusi lapangan minggu ini', dept: 'Operasional', done: false },
  ],
  sdm: [
    { id: 301, title: 'Pembaruan materi onboarding karyawan Q1', dept: 'SDM', done: false },
    { id: 302, title: 'Sosialisasi Pedoman Kerja Internal 2026', dept: 'SDM', done: true },
  ],
  rnd: [
    { id: 401, title: 'Review hasil survei kebutuhan pelanggan Q4', dept: 'R&D', done: false },
    { id: 402, title: 'Dokumentasi eksperimen fitur baru Q1', dept: 'R&D', done: false },
  ],
  umum: [
    { id: 501, title: 'Persiapan agenda rapat koordinasi bulanan', dept: 'Umum', done: false },
    { id: 502, title: 'Konfirmasi keaktifan MFA seluruh staf', dept: 'Umum', done: true },
  ],
}

export default function CollaborationPage({ user }) {
  const isAdmin = user?.role === 'administrator'
  const userDept = user?.department || ''

  const visibleChannels = isAdmin
    ? CHANNEL_META
    : CHANNEL_META.filter((c) => c.id === 'umum' || c.dept === userDept)

  const [channel, setChannel] = useState(visibleChannels[0]?.id || 'umum')
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [draft, setDraft] = useState('')
  const [tasksByChannel, setTasksByChannel] = useState(INITIAL_TASKS_BY_CHANNEL)
  const [newTask, setNewTask] = useState('')

  const activeMeta = CHANNEL_META.find((c) => c.id === channel) || CHANNEL_META[0]
  const currentTasks = tasksByChannel[channel] || []

  const handleSend = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    const nextMsg = {
      id: Date.now(),
      sender: user?.full_name || 'Damar N.',
      role: isAdmin ? 'Administrator' : 'Karyawan',
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      text: draft.trim(),
    }
    setMessages((prev) => ({
      ...prev,
      [channel]: [...(prev[channel] || []), nextMsg],
    }))
    setDraft('')
  }

  const toggleTask = (id) => {
    setTasksByChannel((prev) => ({
      ...prev,
      [channel]: (prev[channel] || []).map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }))
  }

  const addTask = (e) => {
    e.preventDefault()
    if (!newTask.trim()) return
    setTasksByChannel((prev) => ({
      ...prev,
      [channel]: [
        { id: Date.now(), title: newTask.trim(), dept: activeMeta.dept, done: false },
        ...(prev[channel] || []),
      ],
    }))
    setNewTask('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-bold tracking-tight text-slate-900">Kolaborasi Tim</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Diskusi dan daftar tugas harian yang terpisah untuk setiap kanal departemen.
          {!isAdmin && ` (Menampilkan kanal ${userDept} & #umum)`}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Channels + Chat */}
        <div className="xl:col-span-8 sywit-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[500px]">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-100 p-4 bg-[#F8FAFE]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 px-2">
              Kanal Departemen
            </h2>
            <div className="space-y-1">
              {visibleChannels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-colors ${
                    channel === ch.id
                      ? 'bg-sywit-600 text-white shadow-blueBtn'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Hash className="w-4 h-4 opacity-80" />
                    <span>{ch.label}</span>
                  </span>
                  <span
                    className={`text-[10.5px] px-1.5 py-0.5 rounded-full ${
                      channel === ch.id ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {(tasksByChannel[ch.id] || []).filter((t) => !t.done).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-8 flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-sywit-600" />
                <span className="font-bold text-slate-900">{activeMeta.label}</span>
              </div>
              <p className="text-[11.5px] text-slate-400 mt-0.5">{activeMeta.desc}</p>
            </div>

            <div className="flex-1 p-5 space-y-4 overflow-y-auto sywit-scrollbar">
              {(messages[channel] || []).map((m) => (
                <div key={m.id} className="flex items-start gap-3">
                  <Avatar name={m.sender} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[13px] font-bold text-slate-900">{m.sender}</span>
                      <span className="text-[11px] text-slate-400">{m.role} · {m.time}</span>
                    </div>
                    <p className="text-[13px] text-slate-700 mt-1 leading-relaxed bg-[#F4F7FC] border border-[#E5ECF6] rounded-2xl rounded-tl-sm px-3.5 py-2.5 inline-block">
                      {m.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSend} className="p-4 border-t border-slate-100 flex items-center gap-2.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Kirim pesan ke #${activeMeta.label}...`}
                className="flex-1 h-10 px-4 rounded-xl bg-[#F4F7FC] border border-[#E5ECF6] text-xs focus:outline-none focus:bg-white focus:border-sywit-600"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-sywit-600 hover:bg-sywit-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-blueBtn"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim
              </button>
            </form>
          </div>
        </div>

        {/* Daily Tasks scoped per active channel */}
        <div className="xl:col-span-4 sywit-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15.5px] font-bold text-slate-900">
              Tugas #{activeMeta.label}
            </h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-sywit-700">
              {currentTasks.filter((t) => !t.done).length} aktif
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Daftar tugas khusus divisi {activeMeta.dept}.
          </p>

          <form onSubmit={addTask} className="flex items-center gap-2 mb-4">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder={`Tambah tugas #${activeMeta.label}...`}
              className="flex-1 h-9 px-3 rounded-lg bg-[#F4F7FC] border border-[#E5ECF6] text-xs focus:outline-none focus:bg-white focus:border-sywit-600"
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-lg bg-sywit-600 hover:bg-sywit-700 text-white flex items-center justify-center shrink-0"
              title="Tambah tugas"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2.5 flex-1">
            {currentTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                className="w-full text-left p-3 rounded-xl border border-[#E5ECF6] hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
              >
                {task.done ? (
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4.5 h-4.5 text-slate-300 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-xs font-semibold ${
                      task.done ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}
                  >
                    {task.title}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-slate-500">
                    {task.dept}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
