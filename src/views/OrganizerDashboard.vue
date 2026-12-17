
<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  CalendarDays,
  MapPin,
  Plus,
  Ticket,
  Users,
  CheckCircle2,
  Clock3,
  DoorOpen,
  UserRound,
  ScanLine,
  CalendarPlus,
  ArrowUpRight,
  ChevronRight,
  X,
  Send,
  LayoutDashboard,
  CircleAlert,
  RefreshCw,
  FileText,
  Wallet,
  BadgeCheck
} from 'lucide-vue-next'

import { supabase } from '../lib/supabase'
import { authState, initAuth } from '../stores/auth'

const router = useRouter()

// Main state
const loading = ref(true)
const errorMsg = ref('')
const events = ref([])
const selectedEvent = ref(null)
const registrations = ref([])
const registrationStatus = ref('')
const activeTab = ref('events')

// Event form
const showEventModal = ref(false)
const eventForm = ref({
  name: '',
  slug: '',
  description: '',
  city: 'Bandung',
  start_date: '',
  end_date: ''
})

// Session form
const sessionForm = ref({
  title: '',
  speaker: '',
  room: '',
  start_time: '',
  end_time: '',
  quota: 50,
  type: 'free',
  price: 0
})

// Check-in
const ticketCodeInput = ref('')
const checkinMessage = ref({ type: '', text: '' })

const slugify = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const formatDateTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const checkAuthAndRole = async () => {
  await initAuth()

  if (!authState.session || !authState.user) {
    router.push('/login')
    return false
  }

  if (authState.user.role !== 'organizer') {
    alert('Akses ditolak: Halaman ini khusus Organizer.')
    router.push('/events')
    return false
  }

  return true
}

const fetchEvents = async (preferredEventId = selectedEvent.value?.id) => {
  loading.value = true
  errorMsg.value = ''

  try {
    if (!authState.user?.id) {
      router.push('/login')
      return
    }

    const { data, error } = await supabase
      .from('events')
      .select('*, sessions(*)')
      .eq('organizer_id', authState.user.id)
      .order('start_date', { ascending: true })

    if (error) {
      throw error
    }

    events.value = (data || []).map((ev) => ({
      ...ev,
      sessions: [...(ev.sessions || [])].sort(
        (a, b) => new Date(a.start_time) - new Date(b.start_time)
      )
    }))

    selectedEvent.value =
      events.value.find(item => item.id === preferredEventId) ||
      events.value[0] ||
      null

    if (selectedEvent.value) {
      await fetchRegistrations(selectedEvent.value.id)
    } else {
      registrations.value = []
    }
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal memuat event organizer.'
  } finally {
    loading.value = false
  }
}

const selectEvent = async (eventItem) => {
  selectedEvent.value = eventItem
  await fetchRegistrations(eventItem.id)
}

const createEvent = async () => {
  try {
    const payload = {
      organizer_id: authState.user.id,
      name: eventForm.value.name.trim(),
      slug: eventForm.value.slug.trim() || slugify(eventForm.value.name),
      description: eventForm.value.description.trim(),
      city: eventForm.value.city.trim(),
      start_date: eventForm.value.start_date,
      end_date: eventForm.value.end_date,
      is_published: false
    }

    const { data, error } = await supabase
      .from('events')
      .insert(payload)
      .select('*')
      .single()

    if (error) {
      throw error
    }

    showEventModal.value = false

    eventForm.value = {
      name: '',
      slug: '',
      description: '',
      city: 'Bandung',
      start_date: '',
      end_date: ''
    }

    await fetchEvents(data.id)
  } catch (err) {
    alert(err?.message || 'Terjadi kesalahan saat membuat event.')
  }
}

const publishEvent = async (slug) => {
  try {
    const { error } = await supabase
      .from('events')
      .update({ is_published: true })
      .eq('slug', slug)
      .eq('organizer_id', authState.user.id)

    if (error) {
      throw error
    }

    await fetchEvents(selectedEvent.value?.id)
    alert('Event berhasil dipublikasikan!')
  } catch (err) {
    alert(err?.message || 'Gagal mempublikasikan event.')
  }
}

const createSession = async () => {
  if (!selectedEvent.value) return

  try {
    const startTime = new Date(sessionForm.value.start_time)
    const endTime = new Date(sessionForm.value.end_time)

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new Error('Waktu mulai dan selesai wajib diisi.')
    }

    if (endTime <= startTime) {
      throw new Error('Waktu selesai harus setelah waktu mulai.')
    }

    const eventStart = new Date(`${selectedEvent.value.start_date}T00:00:00`)
    const eventEnd = new Date(`${selectedEvent.value.end_date}T23:59:59`)
    if (startTime < eventStart || endTime > eventEnd) {
      throw new Error('Waktu sesi harus berada di dalam rentang tanggal event.')
    }

    const { error } = await supabase
      .from('sessions')
      .insert({
        event_id: selectedEvent.value.id,
        title: sessionForm.value.title.trim(),
        speaker: sessionForm.value.speaker.trim(),
        room: sessionForm.value.room.trim(),
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        quota: Number(sessionForm.value.quota),
        type: sessionForm.value.type,
        price: sessionForm.value.type === 'paid' ? Number(sessionForm.value.price || 0) : 0
      })

    if (error) {
      throw error
    }

    sessionForm.value = {
      title: '',
      speaker: '',
      room: '',
      start_time: '',
      end_time: '',
      quota: 50,
      type: 'free',
      price: 0
    }

    await fetchEvents(selectedEvent.value?.id)
    alert('Sesi berhasil ditambahkan!')
  } catch (err) {
    alert(err?.message || 'Kesalahan saat menambah sesi.')
  }
}

const fetchRegistrations = async (eventId) => {
  if (!eventId) {
    registrations.value = []
    return
  }

  try {
    let query = supabase
      .from('registrations')
      .select(`
        id,
        ticket_code,
        status,
        created_at,
        session_id,
        participant_name,
        session:sessions!inner (
          id,
          event_id,
          title,
          room,
          start_time,
          end_time
        )
      `)
      .eq('session.event_id', eventId)
      .order('created_at', { ascending: false })

    if (registrationStatus.value) {
      query = query.eq('status', registrationStatus.value)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    registrations.value = data || []
    errorMsg.value = ''
  } catch (err) {
    registrations.value = []
    errorMsg.value = err?.message || 'Gagal mengambil data registrasi.'
  }
}

const handleCheckIn = async () => {
  const code = ticketCodeInput.value.trim()
  if (!code) return

  checkinMessage.value = { type: '', text: '' }

  try {
    const { data, error } = await supabase.rpc('check_in_ticket', {
      p_ticket_code: code
    })

    if (error) {
      throw error
    }

    checkinMessage.value = {
      type: 'success',
      text: `Tiket ${data?.ticket_code || code} (${data?.participant_name || 'Peserta'}) berhasil Check-In!`
    }

    ticketCodeInput.value = ''

    if (selectedEvent.value) {
      await fetchRegistrations(selectedEvent.value.id)
    }
  } catch (err) {
    checkinMessage.value = {
      type: 'error',
      text: err?.message || 'Kode tiket tidak valid atau sudah digunakan.'
    }
  }
}

const totalCheckedIn = computed(() =>
  registrations.value.filter(r => r.status === 'checked_in').length
)

const totalRegistered = computed(() =>
  registrations.value.filter(r => r.status === 'registered').length
)

const tabItems = [
  { id: 'events', label: 'Sesi Acara', icon: CalendarDays },
  { id: 'registrations', label: 'Peserta', icon: Users },
  { id: 'checkin', label: 'Check-In', icon: ScanLine }
]

const formatDate = (date) => {
  if (!date) return '-'

  return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const formatStatus = (status) => status?.replaceAll('_', ' ') || '-'

onMounted(async () => {
  if (await checkAuthAndRole()) {
    fetchEvents()
  }
})
</script>

<template>
  <div class="organizer-page min-h-screen bg-[#F0EFE0] text-[#304B8E]">

    <!-- Main -->
    <main class="max-w-[1600px] mx-auto px-5 sm:px-8 py-8 sm:py-10">

      <!-- Intro -->
      <section class="mb-8 sm:mb-10">
        <div class="flex items-center gap-2 mb-4">
          <span class="w-7 h-[2px] bg-[#4688BD]"></span>
          <span class="text-[10px] uppercase tracking-[0.23em] text-[#4688BD] font-bold">
            Organizer control center
          </span>
        </div>

        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h2 class="display-font text-4xl sm:text-5xl lg:text-6xl tracking-[-0.055em] leading-[1.02]">
              Your events,<br class="sm:hidden" />
              <span class="editorial-font italic font-normal text-[#4688BD]">your stage.</span>
            </h2>
            <p class="mt-4 text-sm text-[#304B8E]/65 max-w-lg leading-relaxed">
              Manage your events, organize sessions, monitor registrations, and welcome your attendees.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-4">
            <div class="flex items-center gap-3 text-[10px] uppercase tracking-[0.15em] text-[#304B8E]/55">
              <LayoutDashboard :size="16" />
              <span>Dashboard overview</span>
            </div>

            <button
              @click="showEventModal = true"
              class="primary-button flex items-center gap-2"
            >
              <Plus :size="16" />
              <span>Buat Event</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Error -->
      <div
        v-if="errorMsg"
        class="mb-6 flex items-start gap-3 border border-red-200 bg-red-50 text-red-700 p-4 text-sm"
      >
        <CircleAlert :size="18" class="shrink-0 mt-0.5" />
        <div class="flex-1">{{ errorMsg }}</div>
        <button
          @click="fetchEvents()"
          class="flex items-center gap-1 text-xs font-bold hover:underline shrink-0"
        >
          <RefreshCw :size="13" /> Retry
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        <div class="space-y-4">
          <div class="h-7 w-36 bg-[#304B8E]/10 animate-pulse"></div>
          <div v-for="i in 3" :key="i" class="h-32 bg-white/60 border border-[#304B8E]/10 animate-pulse"></div>
        </div>
        <div class="h-[500px] bg-white/50 border border-[#304B8E]/10 animate-pulse"></div>
      </div>

      <div v-else class="dashboard-grid">

        <!-- Event Sidebar -->
        <aside class="event-sidebar">
          <div class="flex items-end justify-between mb-4">
            <div>
              <p class="text-[9px] uppercase tracking-[0.2em] text-[#4688BD] font-bold mb-1">
                Workspace
              </p>
              <h3 class="display-font text-xl">My Events</h3>
            </div>

            <span class="count-badge">{{ events.length }}</span>
          </div>

          <div v-if="events.length === 0" class="empty-sidebar">
            <CalendarPlus :size="25" class="text-[#4688BD] mb-3" />
            <p class="font-semibold text-sm">Belum ada event</p>
            <p class="text-xs text-[#304B8E]/55 mt-1 leading-relaxed">
              Mulai buat event pertamamu dan kelola semuanya dari sini.
            </p>
            <button @click="showEventModal = true" class="text-xs font-bold text-[#4688BD] mt-4 hover:underline">
              + Buat event
            </button>
          </div>

          <div v-else class="space-y-3">
            <button
              v-for="(ev, index) in events"
              :key="ev.id"
              @click="selectEvent(ev)"
              :class="[
                'event-item w-full text-left',
                selectedEvent?.id === ev.id ? 'event-item-active' : ''
              ]"
            >
              <div class="flex justify-between items-center gap-2 mb-3">
                <span class="text-[9px] uppercase tracking-[0.15em] text-[#4688BD] font-bold">
                  Event / {{ String(index + 1).padStart(2, '0') }}
                </span>

                <span :class="['event-status', ev.is_published ? 'status-published' : 'status-draft']">
                  {{ ev.is_published ? 'Published' : 'Draft' }}
                </span>
              </div>

              <h4 class="display-font text-base leading-snug font-bold">
                {{ ev.name }}
              </h4>

              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[10px] text-[#304B8E]/55">
                <span class="flex items-center gap-1">
                  <MapPin :size="11" /> {{ ev.city }}
                </span>
                <span class="flex items-center gap-1">
                  <CalendarDays :size="11" /> {{ formatDate(ev.start_date) }}
                </span>
              </div>

              <div
                v-if="!ev.is_published"
                class="mt-4 pt-3 border-t border-[#304B8E]/10"
              >
                <span class="text-[10px] font-bold text-[#4688BD] flex items-center gap-1.5">
                  <Send :size="12" /> Siap dipublikasikan
                </span>
              </div>

              <div
                v-if="selectedEvent?.id === ev.id"
                class="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <ChevronRight :size="17" />
              </div>
            </button>

            <button
              @click="showEventModal = true"
              class="add-event-button w-full"
            >
              <Plus :size="15" /> Tambah event baru
            </button>
          </div>
        </aside>

        <!-- Main Content -->
        <section v-if="selectedEvent" class="content-area">

          <!-- Event Overview -->
          <div class="event-overview">
            <div class="flex flex-col xl:flex-row xl:items-start justify-between gap-6">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 mb-3">
                  <span class="text-[9px] uppercase tracking-[0.2em] text-[#4688BD] font-bold">
                    Selected event
                  </span>
                  <span class="w-1 h-1 rounded-full bg-[#4688BD]"></span>
                  <span
                    :class="[
                      'text-[9px] uppercase tracking-[0.12em] font-bold',
                      selectedEvent.is_published ? 'text-emerald-700' : 'text-amber-700'
                    ]"
                  >
                    {{ selectedEvent.is_published ? 'Published' : 'Draft' }}
                  </span>
                </div>

                <h2 class="display-font text-3xl sm:text-4xl tracking-tight leading-tight break-words">
                  {{ selectedEvent.name }}
                </h2>

                <p class="text-sm text-[#304B8E]/60 mt-3 leading-relaxed max-w-2xl">
                  {{ selectedEvent.description }}
                </p>

                <div class="flex flex-wrap gap-x-5 gap-y-2 mt-5 text-[11px] text-[#304B8E]/65">
                  <span class="flex items-center gap-1.5">
                    <MapPin :size="14" class="text-[#4688BD]" />
                    {{ selectedEvent.city }}
                  </span>
                  <span class="flex items-center gap-1.5">
                    <CalendarDays :size="14" class="text-[#4688BD]" />
                    {{ formatDate(selectedEvent.start_date) }}
                    <span class="opacity-50">—</span>
                    {{ formatDate(selectedEvent.end_date) }}
                  </span>
                </div>
              </div>

              <button
                v-if="!selectedEvent.is_published"
                @click="publishEvent(selectedEvent.slug)"
                class="publish-button shrink-0"
              >
                <Send :size="14" /> Publish Event
              </button>
            </div>

            <!-- Statistics -->
            <div class="stats-grid mt-8">
              <div class="stat-card">
                <div class="flex items-center justify-between">
                  <span class="stat-label">Total peserta</span>
                  <Users :size="17" class="text-[#4688BD]" />
                </div>
                <strong class="stat-number">{{ registrations.length }}</strong>
                <span class="stat-footnote">Data registrasi saat ini</span>
              </div>

              <div class="stat-card">
                <div class="flex items-center justify-between">
                  <span class="stat-label">Checked-in</span>
                  <CheckCircle2 :size="17" class="text-emerald-600" />
                </div>
                <strong class="stat-number">{{ totalCheckedIn }}</strong>
                <span class="stat-footnote">Peserta sudah hadir</span>
              </div>

              <div class="stat-card">
                <div class="flex items-center justify-between">
                  <span class="stat-label">Belum check-in</span>
                  <Clock3 :size="17" class="text-amber-600" />
                </div>
                <strong class="stat-number">{{ totalRegistered }}</strong>
                <span class="stat-footnote">Menunggu kedatangan</span>
              </div>

              <div class="stat-card stat-card-accent">
                <div class="flex items-center justify-between">
                  <span class="stat-label">Sesi acara</span>
                  <CalendarDays :size="17" />
                </div>
                <strong class="stat-number">
                  {{ selectedEvent.sessions?.length || 0 }}
                </strong>
                <span class="stat-footnote">Sesi dalam event ini</span>
              </div>
            </div>
          </div>

          <!-- Tabs -->
          <div class="dashboard-tabs">
            <button
              v-for="tab in tabItems"
              :key="tab.id"
              @click="activeTab = tab.id"
              :class="['dashboard-tab', activeTab === tab.id ? 'dashboard-tab-active' : '']"
            >
              <component :is="tab.icon" :size="15" />
              {{ tab.label }}

              <span v-if="activeTab === tab.id" class="tab-indicator"></span>
            </button>
          </div>

          <!-- Sessions Tab -->
          <div v-if="activeTab === 'events'" class="tab-content">

            <div class="section-heading">
              <div>
                <p class="section-kicker">Event program</p>
                <h3 class="display-font text-2xl">Kelola Sesi</h3>
              </div>
              <span class="count-badge">
                {{ selectedEvent.sessions?.length || 0 }} sesi
              </span>
            </div>

            <!-- Create Session Form -->
            <form @submit.prevent="createSession" class="form-panel">
              <div class="flex items-start gap-3 mb-5">
                <div class="form-icon">
                  <Plus :size="18" />
                </div>
                <div>
                  <h4 class="font-bold text-sm">Tambah sesi baru</h4>
                  <p class="text-[11px] text-[#304B8E]/55 mt-1">
                    Lengkapi informasi sesi yang ingin ditambahkan.
                  </p>
                </div>
              </div>

              <div class="form-grid">
                <div class="field-group field-span-2">
                  <label>Judul sesi</label>
                  <input v-model="sessionForm.title" type="text" placeholder="Contoh: Introduction to UI Design" required />
                </div>

                <div class="field-group">
                  <label>Pembicara / Seniman</label>
                  <input v-model="sessionForm.speaker" type="text" placeholder="Nama pembicara" required />
                </div>

                <div class="field-group">
                  <label>Ruangan</label>
                  <input v-model="sessionForm.room" type="text" placeholder="Aula Utama" required />
                </div>

                <div class="field-group">
                  <label>Waktu mulai</label>
                  <input v-model="sessionForm.start_time" type="datetime-local" required />
                </div>

                <div class="field-group">
                  <label>Waktu selesai</label>
                  <input v-model="sessionForm.end_time" type="datetime-local" required />
                </div>

                <div class="field-group">
                  <label>Kuota peserta</label>
                  <input v-model.number="sessionForm.quota" type="number" min="1" placeholder="50" required />
                </div>

                <div class="field-group">
                  <label>Tipe sesi</label>
                  <select v-model="sessionForm.type">
                    <option value="free">Gratis (Free)</option>
                    <option value="paid">Berbayar (Paid)</option>
                  </select>
                </div>

                <div v-if="sessionForm.type === 'paid'" class="field-group">
                  <label>Harga tiket (Rp)</label>
                  <input v-model.number="sessionForm.price" type="number" min="0" placeholder="100000" />
                </div>
              </div>

              <div class="flex justify-end mt-5">
                <button type="submit" class="primary-button">
                  <Plus :size="15" /> Simpan Sesi
                </button>
              </div>
            </form>

            <!-- Session List -->
            <div class="mt-9">
              <div class="flex items-center justify-between gap-3 mb-4">
                <h4 class="font-bold text-sm">Daftar sesi</h4>
                <span class="text-[10px] text-[#304B8E]/50 uppercase tracking-wider">
                  {{ selectedEvent.sessions?.length || 0 }} total
                </span>
              </div>

              <div v-if="selectedEvent.sessions?.length" class="session-list">
                <div
                  v-for="(s, index) in selectedEvent.sessions"
                  :key="s.id"
                  class="session-item"
                >
                  <div class="session-index">
                    {{ String(index + 1).padStart(2, '0') }}
                  </div>

                  <div class="flex-1 min-w-0">
                    <h5 class="font-bold text-sm break-words">{{ s.title }}</h5>
                    <p class="text-xs text-[#304B8E]/55 mt-1">
                      {{ s.speaker }}
                    </p>

                    <div class="flex flex-wrap gap-x-4 gap-y-2 mt-3 text-[10px] text-[#304B8E]/60">
                      <span class="flex items-center gap-1">
                        <DoorOpen :size="12" /> {{ s.room }}
                      </span>
                      <span class="flex items-center gap-1">
                        <Clock3 :size="12" /> {{ formatDateTime(s.start_time) }}
                      </span>
                    </div>
                  </div>

                  <div class="text-right shrink-0">
                    <span :class="['price-label', s.type === 'free' ? 'price-free' : 'price-paid']">
                      {{ s.type === 'free' ? 'FREE' : 'PAID' }}
                    </span>
                    <p class="font-bold text-xs mt-2">
                      {{ s.type === 'free' ? 'Gratis' : `Rp ${Number(s.price).toLocaleString('id-ID')}` }}
                    </p>
                  </div>
                </div>
              </div>

              <div v-else class="empty-content">
                <CalendarDays :size="26" class="text-[#4688BD] mb-3" />
                <p class="font-semibold text-sm">Belum ada sesi</p>
                <p class="text-xs text-[#304B8E]/55 mt-1">
                  Tambahkan sesi pertama untuk event ini.
                </p>
              </div>
            </div>
          </div>

          <!-- Registrations Tab -->
          <div v-if="activeTab === 'registrations'" class="tab-content">
            <div class="section-heading">
              <div>
                <p class="section-kicker">Attendee directory</p>
                <h3 class="display-font text-2xl">Daftar Peserta</h3>
              </div>
              <span class="count-badge">{{ registrations.length }} peserta</span>
            </div>

            <div class="filter-bar">
              <div>
                <p class="text-xs font-bold">Filter status registrasi</p>
                <p class="text-[10px] text-[#304B8E]/50 mt-1">
                  Tampilkan peserta berdasarkan status tiket.
                </p>
              </div>

              <select
                v-model="registrationStatus"
                @change="fetchRegistrations(selectedEvent.id)"
                class="filter-select"
              >
                <option value="">Semua status</option>
                <option value="registered">Registered</option>
                <option value="checked_in">Checked in</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div v-if="registrations.length" class="table-wrapper">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Kode tiket</th>
                    <th>Nama peserta</th>
                    <th>Sesi</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  <tr v-for="reg in registrations" :key="reg.id">
                    <td>
                      <code class="ticket-code">{{ reg.ticket_code }}</code>
                    </td>
                    <td>
                      <div class="flex items-center gap-2">
                        <div class="avatar-placeholder">
                          <UserRound :size="14" />
                        </div>
                        <span class="font-semibold">{{ reg.participant_name }}</span>
                      </div>
                    </td>
                    <td>
                      {{ reg.session ? reg.session.title : `Session #${reg.session_id}` }}
                    </td>
                    <td>
                      <span :class="['status-pill', reg.status]">
                        {{ formatStatus(reg.status) }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-else class="empty-content">
              <Users :size="26" class="text-[#4688BD] mb-3" />
              <p class="font-semibold text-sm">Belum ada peserta</p>
              <p class="text-xs text-[#304B8E]/55 mt-1">
                Belum ada peserta dengan status yang dipilih.
              </p>
            </div>
          </div>

          <!-- Check-in Tab -->
          <div v-if="activeTab === 'checkin'" class="tab-content">
            <div class="section-heading">
              <div>
                <p class="section-kicker">Admission control</p>
                <h3 class="display-font text-2xl">Ticket Check-In</h3>
              </div>
              <span class="checkin-live">
                <span></span> Validation
              </span>
            </div>

            <div class="checkin-panel">
              <div class="checkin-visual">
                <div class="scan-frame">
                  <ScanLine :size="48" :stroke-width="1.2" />
                </div>
                <p class="text-[9px] uppercase tracking-[0.2em] font-bold mt-4">
                  EventIn / Entry validation
                </p>
              </div>

              <div class="checkin-form">
                <p class="section-kicker">Verify attendee</p>
                <h4 class="display-font text-2xl sm:text-3xl mt-1">
                  Validate a ticket.
                </h4>
                <p class="text-xs text-[#304B8E]/60 mt-3 leading-relaxed">
                  Masukkan kode tiket peserta untuk memverifikasi dan mencatat kehadiran.
                </p>

                <div class="mt-7">
                  <label class="field-label">Ticket code</label>
                  <div class="checkin-input-row">
                    <input
                      v-model="ticketCodeInput"
                      type="text"
                      placeholder="Contoh: JWN-BDG-2027-001"
                      @keyup.enter="handleCheckIn"
                    />
                    <button
                      @click="handleCheckIn"
                      :disabled="!ticketCodeInput.trim()"
                      class="primary-button"
                    >
                      <CheckCircle2 :size="15" />
                      Check-In
                    </button>
                  </div>
                </div>

                <div
                  v-if="checkinMessage.text"
                  :class="[
                    'checkin-feedback',
                    checkinMessage.type === 'success' ? 'feedback-success' : 'feedback-error'
                  ]"
                >
                  <CheckCircle2 v-if="checkinMessage.type === 'success'" :size="16" />
                  <CircleAlert v-else :size="16" />
                  {{ checkinMessage.text }}
                </div>
              </div>
            </div>

            <div class="checkin-note">
              <CircleAlert :size="16" />
              <p>
                Pastikan kode tiket sesuai dengan tiket peserta. Tiket yang sudah digunakan tidak dapat di-check-in kembali.
              </p>
            </div>
          </div>
        </section>

        <!-- No selected event -->
        <section v-else class="no-event-panel">
          <div class="no-event-icon">
            <CalendarDays :size="30" />
          </div>
          <p class="section-kicker">Your workspace starts here</p>
          <h3 class="display-font text-3xl sm:text-4xl mt-2">
            Make something<br />
            <span class="editorial-font italic text-[#4688BD]">happen.</span>
          </h3>
          <p class="text-sm text-[#304B8E]/55 mt-4 max-w-sm mx-auto leading-relaxed">
            Buat event pertamamu dan mulai kelola sesi, peserta, serta check-in dari satu tempat.
          </p>
          <button @click="showEventModal = true" class="primary-button mt-7">
            <Plus :size="15" /> Buat Event Pertama
          </button>
        </section>
      </div>
    </main>

    <!-- Create Event Modal -->
    <div
      v-if="showEventModal"
      class="modal-backdrop"
      @click.self="showEventModal = false"
    >
      <div class="modal-card">
        <div class="flex items-start justify-between gap-4 mb-7">
          <div>
            <p class="section-kicker">New event / Workspace</p>
            <h3 class="display-font text-3xl mt-1">Create an event.</h3>
            <p class="text-xs text-[#304B8E]/55 mt-2">
              Isi informasi dasar untuk event barumu.
            </p>
          </div>

          <button
            @click="showEventModal = false"
            class="modal-close"
            aria-label="Tutup modal"
          >
            <X :size="18" />
          </button>
        </div>

        <form @submit.prevent="createEvent" class="space-y-4">
          <div class="field-group">
            <label>Nama event</label>
            <input
              v-model="eventForm.name"
              type="text"
              placeholder="Contoh: Creative Tech Festival"
              required
            />
          </div>

          <div class="field-group">
            <label>Slug URL <span class="normal-case opacity-50">(Opsional)</span></label>
            <input
              v-model="eventForm.slug"
              type="text"
              placeholder="Otomatis dari nama event"
              pattern="[a-z0-9-]+"
              title="Gunakan huruf kecil, angka, dan tanda hubung."
            />
          </div>

          <div class="field-group">
            <label>Deskripsi event</label>
            <textarea
              v-model="eventForm.description"
              rows="3"
              placeholder="Ceritakan tentang event ini..."
              required
            ></textarea>
          </div>

          <div class="field-group">
            <label>Kota</label>
            <input
              v-model="eventForm.city"
              type="text"
              placeholder="Bandung"
              required
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="field-group">
              <label>Tanggal mulai</label>
              <input v-model="eventForm.start_date" type="date" required />
            </div>
            <div class="field-group">
              <label>Tanggal selesai</label>
              <input v-model="eventForm.end_date" type="date" required />
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-4 border-t border-[#304B8E]/15">
            <button
              type="button"
              @click="showEventModal = false"
              class="secondary-button"
            >
              Batal
            </button>
            <button type="submit" class="primary-button">
              <Plus :size="15" /> Simpan Event
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display:ital@0;1&family=Space+Grotesk:wght@400;500;600;700&display=swap');

.organizer-page {
  font-family: 'DM Sans', sans-serif;
}

.display-font {
  font-family: 'Space Grotesk', sans-serif;
}

.editorial-font {
  font-family: 'DM Serif Display', serif;
}

.primary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 16px;
  background: #304B8E;
  color: #FAF8ED;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.025em;
  border: 1px solid #304B8E;
  transition: background 0.2s, color 0.2s, transform 0.2s;
  cursor: pointer;
}

.primary-button:hover:not(:disabled) {
  background: #4688BD;
  border-color: #4688BD;
  transform: translateY(-2px);
}

.primary-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 285px minmax(0, 1fr);
  gap: 26px;
  align-items: start;
}

.event-sidebar {
  min-width: 0;
}

.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 27px;
  height: 25px;
  padding: 0 7px;
  background: rgba(131, 215, 234, 0.28);
  color: #304B8E;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 11px;
  font-weight: 700;
}

.event-item {
  position: relative;
  display: block;
  padding: 16px;
  background: rgba(250, 248, 237, 0.8);
  border: 1px solid rgba(48, 75, 142, 0.13);
  transition: border-color 0.2s, background 0.2s, transform 0.2s;
}

.event-item:hover {
  border-color: rgba(70, 136, 189, 0.65);
  transform: translateY(-2px);
}

.event-item-active {
  background: #FAF8ED;
  border-color: #4688BD;
  box-shadow: inset 3px 0 #4688BD;
}

.event-status {
  padding: 4px 7px;
  font-size: 8px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 800;
}

.status-published {
  background: #dff1e5;
  color: #276844;
}

.status-draft {
  background: #f8ebce;
  color: #8b641e;
}

.add-event-button {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 13px;
  border: 1px dashed rgba(48, 75, 142, 0.3);
  color: #4688BD;
  font-size: 11px;
  font-weight: 700;
  transition: 0.2s;
}

.add-event-button:hover {
  background: rgba(131, 215, 234, 0.15);
  border-color: #4688BD;
}

.empty-sidebar,
.empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 36px 20px;
  border: 1px dashed rgba(48, 75, 142, 0.2);
  background: rgba(250, 248, 237, 0.5);
}

.content-area {
  min-width: 0;
}

.event-overview {
  padding: 27px;
  background: #FAF8ED;
  border: 1px solid rgba(48, 75, 142, 0.15);
}

.publish-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 15px;
  background: #83D7EA;
  color: #304B8E;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  transition: 0.2s;
}

.publish-button:hover {
  background: #4688BD;
  color: white;
  transform: translateY(-2px);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.stat-card {
  padding: 15px;
  min-width: 0;
  border: 1px solid rgba(48, 75, 142, 0.12);
  background: #F0EFE0;
}

.stat-card-accent {
  background: #304B8E;
  color: #FAF8ED;
  border-color: #304B8E;
}

.stat-label {
  font-size: 10px;
  color: rgba(48, 75, 142, 0.65);
  font-weight: 600;
}

.stat-card-accent .stat-label,
.stat-card-accent .stat-footnote {
  color: rgba(250, 248, 237, 0.65);
}

.stat-number {
  display: block;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 31px;
  line-height: 1;
  margin-top: 17px;
  letter-spacing: -0.06em;
}

.stat-footnote {
  display: block;
  margin-top: 8px;
  font-size: 9px;
  color: rgba(48, 75, 142, 0.5);
}

.dashboard-tabs {
  display: flex;
  gap: 5px;
  margin-top: 25px;
  border-bottom: 1px solid rgba(48, 75, 142, 0.2);
  overflow-x: auto;
}

.dashboard-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 17px;
  color: rgba(48, 75, 142, 0.55);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  transition: 0.2s;
}

.dashboard-tab:hover {
  color: #4688BD;
}

.dashboard-tab-active {
  color: #304B8E;
  background: rgba(131, 215, 234, 0.17);
}

.tab-indicator {
  position: absolute;
  height: 2px;
  bottom: -1px;
  left: 12px;
  right: 12px;
  background: #4688BD;
}

.tab-content {
  padding: 28px 0 10px;
  min-width: 0;
}

.section-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 22px;
}

.section-kicker {
  color: #4688BD;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.19em;
  font-weight: 800;
}

.form-panel {
  padding: 22px;
  background: #FAF8ED;
  border: 1px solid rgba(48, 75, 142, 0.15);
}

.form-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  background: rgba(131, 215, 234, 0.35);
  color: #304B8E;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.field-span-2 {
  grid-column: span 2;
}

.field-group label,
.field-label {
  color: rgba(48, 75, 142, 0.7);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.field-group input,
.field-group select,
.field-group textarea,
.checkin-input-row input {
  width: 100%;
  min-width: 0;
  padding: 11px 12px;
  background: #F0EFE0;
  border: 1px solid rgba(48, 75, 142, 0.18);
  color: #304B8E;
  outline: none;
  border-radius: 0;
  font-family: 'DM Sans', sans-serif;
  font-size: 12px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.field-group input:focus,
.field-group select:focus,
.field-group textarea:focus,
.checkin-input-row input:focus {
  border-color: #4688BD;
  box-shadow: 0 0 0 2px rgba(70, 136, 189, 0.1);
}

.field-group input::placeholder,
.field-group textarea::placeholder,
.checkin-input-row input::placeholder {
  color: rgba(48, 75, 142, 0.35);
}

.field-group textarea {
  resize: vertical;
}

.session-list {
  border-top: 1px solid rgba(48, 75, 142, 0.16);
}

.session-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 12px;
  border-bottom: 1px solid rgba(48, 75, 142, 0.13);
  transition: background 0.2s;
}

.session-item:hover {
  background: rgba(250, 248, 237, 0.65);
}

.session-index {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  background: rgba(131, 215, 234, 0.28);
  color: #4688BD;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 12px;
  font-weight: 700;
}

.price-label {
  display: inline-block;
  padding: 4px 7px;
  font-size: 8px;
  letter-spacing: 0.1em;
  font-weight: 800;
}

.price-free {
  background: #dff1e5;
  color: #276844;
}

.price-paid {
  background: #f8ebce;
  color: #8b641e;
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 15px;
  padding: 15px;
  background: #FAF8ED;
  border: 1px solid rgba(48, 75, 142, 0.13);
  margin-bottom: 18px;
}

.filter-select {
  padding: 9px 12px;
  background: #F0EFE0;
  border: 1px solid rgba(48, 75, 142, 0.2);
  color: #304B8E;
  font-size: 11px;
  min-width: 155px;
  outline: none;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
  border: 1px solid rgba(48, 75, 142, 0.13);
  background: #FAF8ED;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 11px;
  min-width: 600px;
}

.data-table th {
  padding: 14px 16px;
  background: rgba(131, 215, 234, 0.18);
  color: rgba(48, 75, 142, 0.7);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-size: 9px;
  font-weight: 800;
}

.data-table td {
  padding: 15px 16px;
  border-top: 1px solid rgba(48, 75, 142, 0.1);
  color: #304B8E;
}

.data-table tbody tr {
  transition: background 0.2s;
}

.data-table tbody tr:hover {
  background: rgba(131, 215, 234, 0.1);
}

.ticket-code {
  padding: 5px 7px;
  background: #F0EFE0;
  font-family: monospace;
  font-size: 10px;
  color: #4688BD;
}

.avatar-placeholder {
  width: 27px;
  height: 27px;
  display: grid;
  place-items: center;
  background: rgba(131, 215, 234, 0.3);
  color: #4688BD;
  flex-shrink: 0;
}

.status-pill {
  display: inline-block;
  padding: 5px 8px;
  font-size: 8px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 800;
  white-space: nowrap;
}

.status-pill.checked_in {
  background: #dff1e5;
  color: #276844;
}

.status-pill.registered {
  background: rgba(131, 215, 234, 0.3);
  color: #304B8E;
}

.status-pill.cancelled {
  background: #f9e2df;
  color: #a33b35;
}

.checkin-live {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-weight: 800;
  color: #276844;
}

.checkin-live span {
  width: 7px;
  height: 7px;
  background: #42a36a;
  border-radius: 50%;
}

.checkin-panel {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  background: #FAF8ED;
  border: 1px solid rgba(48, 75, 142, 0.15);
}

.checkin-visual {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 15px;
  background: #304B8E;
  color: #83D7EA;
  text-align: center;
}

.scan-frame {
  width: 100px;
  height: 100px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(131, 215, 234, 0.45);
  position: relative;
}

.scan-frame::before,
.scan-frame::after {
  content: '';
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: #83D7EA;
  border-style: solid;
}

.scan-frame::before {
  top: -1px;
  left: -1px;
  border-width: 2px 0 0 2px;
}

.scan-frame::after {
  bottom: -1px;
  right: -1px;
  border-width: 0 2px 2px 0;
}

.checkin-form {
  padding: 30px;
  min-width: 0;
}

.checkin-input-row {
  display: flex;
  gap: 8px;
  margin-top: 9px;
}

.checkin-input-row input {
  flex: 1;
}

.checkin-feedback {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 12px;
  margin-top: 15px;
  font-size: 11px;
  line-height: 1.5;
}

.feedback-success {
  background: #e5f3e9;
  color: #276844;
  border: 1px solid #c4e4ce;
}

.feedback-error {
  background: #f9e9e6;
  color: #a33b35;
  border: 1px solid #efcfca;
}

.checkin-note {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-top: 15px;
  color: rgba(48, 75, 142, 0.6);
  font-size: 10px;
  line-height: 1.6;
}

.checkin-note svg {
  flex-shrink: 0;
  color: #4688BD;
}

.no-event-panel {
  min-height: 480px;
  padding: 50px 20px;
  background: #FAF8ED;
  border: 1px solid rgba(48, 75, 142, 0.15);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.no-event-icon {
  width: 65px;
  height: 65px;
  display: grid;
  place-items: center;
  color: #4688BD;
  background: rgba(131, 215, 234, 0.25);
  margin-bottom: 25px;
}

.secondary-button {
  padding: 10px 15px;
  border: 1px solid rgba(48, 75, 142, 0.2);
  color: #304B8E;
  font-size: 11px;
  font-weight: 700;
}

.secondary-button:hover {
  background: #F0EFE0;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(24, 39, 76, 0.58);
  backdrop-filter: blur(4px);
  overflow-y: auto;
}

.modal-card {
  width: 100%;
  max-width: 530px;
  max-height: calc(100vh - 36px);
  overflow-y: auto;
  padding: 26px;
  background: #FAF8ED;
  border: 1px solid rgba(131, 215, 234, 0.6);
  box-shadow: 0 20px 60px rgba(20, 34, 70, 0.2);
  animation: modal-enter 0.22s ease-out;
}

.modal-close {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(48, 75, 142, 0.15);
  color: #304B8E;
  transition: 0.2s;
}

.modal-close:hover {
  background: #304B8E;
  color: white;
}

@keyframes modal-enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 1100px) {
  .dashboard-grid {
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 18px;
  }

  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 800px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }

  .event-sidebar {
    min-width: 0;
  }

  .event-sidebar > .space-y-3 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .add-event-button {
    grid-column: 1 / -1;
  }

  .event-overview {
    padding: 21px;
  }
}

@media (max-width: 560px) {
  .organizer-page main {
    padding-top: 25px;
  }

  .event-sidebar > .space-y-3 {
    grid-template-columns: 1fr;
  }

  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stat-card {
    padding: 12px;
  }

  .stat-number {
    font-size: 27px;
  }

  .dashboard-tab {
    padding: 13px 11px;
    font-size: 10px;
  }

  .tab-content {
    padding-top: 22px;
  }

  .form-panel {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .field-span-2 {
    grid-column: auto;
  }

  .session-item {
    gap: 10px;
    padding: 15px 5px;
  }

  .session-index {
    width: 32px;
    height: 32px;
  }

  .checkin-panel {
    grid-template-columns: 1fr;
  }

  .checkin-visual {
    padding: 22px 15px;
  }

  .scan-frame {
    width: 75px;
    height: 75px;
  }

  .checkin-form {
    padding: 20px;
  }

  .checkin-input-row {
    flex-direction: column;
  }

  .checkin-input-row .primary-button {
    width: 100%;
  }

  .modal-card {
    padding: 20px;
  }

  .filter-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .filter-select {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
</style>
