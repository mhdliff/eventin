
<script setup>
import { ref, onMounted } from 'vue'
import QrcodeVue from 'qrcode.vue'
import {
  Calendar,
  MapPin,
  Clock,
  DoorOpen,
  Ticket,
  ArrowUpRight,
  XCircle,
  CheckCircle2,
  CircleAlert,
  ScanLine,
  ArrowRight
} from 'lucide-vue-next'
import { supabase } from '../lib/supabase'
import { authState } from '../stores/auth'

const groups = ref([])
const loading = ref(true)
const cancellingId = ref(null)
const feedback = ref({ type: '', message: '' })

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

const fetchTickets = async () => {
  loading.value = true

  try {
    let userId = authState.user?.id
    if (!userId) {
      const { data: userData } = await supabase.auth.getUser()
      userId = userData?.user?.id
    }

    if (!userId) {
      groups.value = []
      return
    }

    const { data, error } = await supabase
      .from('registrations')
      .select(`
        id,
        ticket_code,
        status,
        created_at,
        session:sessions (
          id,
          title,
          speaker,
          room,
          start_time,
          end_time,
          type,
          price,
          event:events (
            id,
            name,
            slug,
            city,
            start_date,
            end_date,
            banner
          )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

    const groupedMap = new Map()
    for (const reg of data || []) {
      const ev = reg.session?.event
      if (!ev) continue
      if (!groupedMap.has(ev.id)) {
        groupedMap.set(ev.id, {
          event: ev,
          registrations: []
        })
      }
      groupedMap.get(ev.id).registrations.push(reg)
    }

    groups.value = Array.from(groupedMap.values())
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err?.message || 'Failed to load tickets.'
    }
  } finally {
    loading.value = false
  }
}

onMounted(fetchTickets)

const handleCancel = async (regId) => {
  if (!window.confirm('Cancel this session registration?')) return

  cancellingId.value = regId
  feedback.value = { type: '', message: '' }

  try {
    let userId = authState.user?.id
    if (!userId) {
      const { data: userData } = await supabase.auth.getUser()
      userId = userData?.user?.id
    }

    const { error } = await supabase
      .from('registrations')
      .update({ status: 'cancelled' })
      .eq('id', regId)
      .eq('user_id', userId)

    if (error) {
      throw error
    }

    feedback.value = {
      type: 'success',
      message: 'Registration cancelled successfully.'
    }
    await fetchTickets()
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err?.message || 'Failed to cancel registration.'
    }
  } finally {
    cancellingId.value = null
  }
}

const formatStatus = (status) => {
  return status.replaceAll('_', ' ')
}
</script>

<template>
  <main class="min-h-screen bg-[#F0EFE0] text-[#304B8E]">
    <div class="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">

      <!-- Page Heading -->
      <header class="mb-10 sm:mb-14">
        <div class="flex items-center gap-2 mb-4">
          <span class="w-7 h-[2px] bg-[#4688BD]"></span>
          <span class="text-[10px] uppercase tracking-[0.25em] font-bold text-[#4688BD]">
            Your event collection
          </span>
        </div>

        <div class="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h1 class="display-font text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-[-0.06em]">
              My <span class="editorial-font italic font-normal text-[#4688BD]">Tickets.</span>
            </h1>
            <p class="mt-5 text-sm text-[#304B8E]/65 max-w-md leading-relaxed">
              Every event starts with a ticket. Keep yours ready and enjoy the experience.
            </p>
          </div>

          <div class="flex items-center gap-3 border-t md:border-t-0 md:border-l border-[#304B8E]/20 pt-4 md:pt-0 md:pl-6">
            <Ticket :size="23" :stroke-width="1.5" />
            <div>
              <p class="display-font text-3xl leading-none">{{ groups.reduce((total, group) => total + (group.registrations?.length || 0), 0) }}</p>
              <p class="text-[9px] uppercase tracking-[0.18em] mt-1 text-[#304B8E]/60">
                Total tickets
              </p>
            </div>
          </div>
        </div>
      </header>

      <!-- Feedback -->
      <div
        v-if="feedback.message"
        :class="[
          'mb-8 flex items-start gap-3 p-4 border text-sm',
          feedback.type === 'success'
            ? 'bg-[#83D7EA]/20 border-[#4688BD]/30 text-[#304B8E]'
            : 'bg-red-50 border-red-200 text-red-700'
        ]"
      >
        <CheckCircle2 v-if="feedback.type === 'success'" :size="18" class="shrink-0 mt-0.5" />
        <CircleAlert v-else :size="18" class="shrink-0 mt-0.5" />
        <span>{{ feedback.message }}</span>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="space-y-10">
        <div v-for="i in 2" :key="i" class="animate-pulse">
          <div class="h-7 w-52 bg-[#304B8E]/10 mb-5"></div>
          <div class="h-48 bg-white/60 border border-[#304B8E]/10"></div>
        </div>
      </div>

      <!-- Empty State -->
      <section
        v-else-if="groups.length === 0"
        class="border border-dashed border-[#304B8E]/25 bg-white/30 py-20 px-5 text-center"
      >
        <div class="w-16 h-16 mx-auto border border-[#304B8E]/20 rounded-full flex items-center justify-center mb-6">
          <Ticket :size="27" :stroke-width="1.3" />
        </div>

        <p class="text-[10px] uppercase tracking-[0.2em] text-[#4688BD] font-bold mb-3">
          Nothing collected yet
        </p>
        <h2 class="display-font text-3xl sm:text-4xl tracking-tight">
          Your next adventure awaits.
        </h2>
        <p class="text-sm text-[#304B8E]/60 mt-3">
          You have not registered for any sessions yet.
        </p>
      </section>

      <!-- Ticket Groups -->
      <div v-else class="space-y-14">
        <section
          v-for="(group, index) in groups"
          :key="group.event.id"
          class="space-y-5"
        >
          <!-- Event Heading -->
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#304B8E]/25 pb-4">
            <div>
              <p class="text-[10px] uppercase tracking-[0.2em] text-[#4688BD] font-bold mb-2">
                Event collection / {{ String(index + 1).padStart(2, '0') }}
              </p>
              <h2 class="display-font text-2xl sm:text-3xl tracking-tight">
                {{ group.event.name }}
              </h2>
            </div>

            <div class="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[#304B8E]/65">
              <span class="flex items-center gap-1.5">
                <MapPin :size="13" />
                {{ group.event.city }}
              </span>
              <span class="flex items-center gap-1.5">
                <Calendar :size="13" />
                {{ group.event.start_date }}
              </span>
            </div>
          </div>

          <!-- Individual Tickets -->
          <div class="space-y-4">
            <article
              v-for="reg in group.registrations"
              :key="reg.id"
              class="ticket-card bg-[#FAF8ED] border border-[#304B8E]/15 overflow-hidden transition-all duration-300 hover:border-[#4688BD]/60 hover:-translate-y-1"
            >
              <div class="grid grid-cols-1 md:grid-cols-[190px_1fr]">

                <!-- QR Section -->
                <div class="qr-panel relative bg-[#83D7EA]/20 p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-dashed border-[#4688BD]/40">
                  <div class="absolute top-3 left-4 text-[9px] uppercase tracking-[0.2em] text-[#4688BD] font-bold">
                    Entry pass
                  </div>

                  <div class="bg-white p-3 mt-5 shadow-sm border border-[#304B8E]/10">
                    <qrcode-vue
                      :value="reg.ticket_code"
                      :size="112"
                      level="M"
                    />
                  </div>

                  <div class="mt-4 text-center">
                    <p class="font-mono text-[11px] font-bold tracking-[0.13em] break-all">
                      {{ reg.ticket_code }}
                    </p>
                    <p class="text-[9px] uppercase tracking-[0.18em] text-[#304B8E]/45 mt-1">
                      Scan at entrance
                    </p>
                  </div>

                  <div class="hidden md:block absolute -right-[9px] -top-2 w-4 h-4 rounded-full bg-[#F0EFE0] border-b border-[#304B8E]/10"></div>
                  <div class="hidden md:block absolute -right-[9px] -bottom-2 w-4 h-4 rounded-full bg-[#F0EFE0] border-t border-[#304B8E]/10"></div>
                </div>

                <!-- Ticket Information -->
                <div class="p-5 sm:p-7 flex flex-col justify-between gap-7">
                  <div>
                    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <span class="text-[9px] uppercase tracking-[0.2em] font-bold text-[#4688BD]">
                        Session ticket
                      </span>

                      <span
                        :class="[
                          'inline-flex items-center gap-1.5 px-3 py-1 text-[9px] uppercase tracking-[0.12em] font-bold',
                          reg.status === 'checked_in'
                            ? 'bg-emerald-100 text-emerald-800'
                            : reg.status === 'cancelled'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-[#83D7EA]/35 text-[#304B8E]'
                        ]"
                      >
                        <CheckCircle2 v-if="reg.status === 'checked_in'" :size="12" />
                        <XCircle v-else-if="reg.status === 'cancelled'" :size="12" />
                        <ScanLine v-else :size="12" />
                        {{ formatStatus(reg.status) }}
                      </span>
                    </div>

                    <h3 class="display-font text-2xl sm:text-3xl tracking-tight leading-tight">
                      {{ reg.session.title }}
                    </h3>

                    <p class="text-xs text-[#304B8E]/60 mt-2">
                      Presented by
                      <span class="font-semibold text-[#304B8E]">
                        {{ reg.session.speaker }}
                      </span>
                    </p>
                  </div>

                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-[#304B8E]/15 pt-5">
                    <div>
                      <div class="flex items-center gap-1.5 text-[#4688BD] mb-2">
                        <DoorOpen :size="14" />
                        <span class="text-[9px] uppercase tracking-[0.15em] font-bold">Venue</span>
                      </div>
                      <p class="text-xs font-semibold">{{ reg.session.room }}</p>
                    </div>

                    <div>
                      <div class="flex items-center gap-1.5 text-[#4688BD] mb-2">
                        <Clock :size="14" />
                        <span class="text-[9px] uppercase tracking-[0.15em] font-bold">Start time</span>
                      </div>
                      <p class="text-xs font-semibold">{{ formatDateTime(reg.session.start_time) }}</p>
                    </div>

                    <div class="col-span-2 sm:col-span-1 flex items-end sm:justify-end">
                      <button
                        v-if="reg.status === 'registered'"
                        :disabled="cancellingId === reg.id"
                        @click="handleCancel(reg.id)"
                        class="group inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 border border-red-200 text-red-600 text-[10px] uppercase tracking-[0.12em] font-bold hover:bg-red-50 hover:border-red-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {{ cancellingId === reg.id ? 'Cancelling...' : 'Cancel ticket' }}
                        <ArrowUpRight v-if="cancellingId !== reg.id" :size="14" />
                      </button>

                      <span
                        v-else-if="reg.status === 'checked_in'"
                        class="text-[10px] uppercase tracking-[0.12em] font-bold text-emerald-700"
                      >
                        Attendance confirmed
                      </span>

                      <span
                        v-else
                        class="text-[10px] uppercase tracking-[0.12em] font-bold text-red-600"
                      >
                        Registration cancelled
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Ticket Bottom Detail -->
              <div class="flex items-center justify-between gap-3 px-5 sm:px-7 py-3 bg-[#304B8E] text-[#F0EFE0]">
                <span class="text-[9px] uppercase tracking-[0.2em] opacity-70">
                  EventIn / Official ticket
                </span>
                <span class="font-mono text-[10px] tracking-wider">
                  #{{ String(reg.id).padStart(5, '0') }}
                </span>
              </div>
            </article>
          </div>
        </section>
      </div>

      <!-- Footer -->
      <footer v-if="!loading && groups.length" class="mt-16 pt-5 border-t border-[#304B8E]/20 flex items-center justify-between gap-4">
        <p class="text-[10px] uppercase tracking-[0.16em] text-[#304B8E]/50">
          Keep your QR code ready at the entrance.
        </p>
        <Ticket :size="18" class="text-[#4688BD]" />
      </footer>

    </div>
  </main>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display:ital@0;1&family=Space+Grotesk:wght@400;500;600;700&display=swap');

.display-font {
  font-family: 'Space Grotesk', sans-serif;
}

.editorial-font {
  font-family: 'DM Serif Display', serif;
}

.ticket-card {
  box-shadow: 0 3px 0 rgba(48, 75, 142, 0.035);
}

.ticket-card:hover {
  box-shadow: 0 12px 25px rgba(48, 75, 142, 0.07);
}

.qr-panel {
  background-image: radial-gradient(rgba(70, 136, 189, 0.12) 0.8px, transparent 0.8px);
  background-size: 12px 12px;
}

@media (prefers-reduced-motion: reduce) {
  .ticket-card {
    transition: none;
  }

  .ticket-card:hover {
    transform: none;
  }
}
</style>
