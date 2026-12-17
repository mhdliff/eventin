
<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  MapPin,
  Calendar,
  Clock,
  User,
  DoorOpen,
  ArrowLeft,
  CheckCircle2,
  Ticket,
  ArrowUpRight,
  Users
} from 'lucide-vue-next'

import { supabase } from '../lib/supabase'
import { authState } from '../stores/auth'
import eventBanner from '../assets/banner.jpeg'

const route = useRoute()

const event = ref(null)
const registeredSessionIds = ref([])
const loading = ref(true)
const registeringId = ref(null)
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

const loadData = async () => {
  loading.value = true

  try {
    let userId = authState.user?.id
    if (!userId) {
      const { data: userData } = await supabase.auth.getUser()
      userId = userData?.user?.id
    }

    const eventPromise = supabase
      .from('events')
      .select('*, organizer:profiles(id, name), sessions(*, remaining_quota)')
      .eq('slug', route.params.slug)
      .eq('is_published', true)
      .maybeSingle()

    const regPromise = userId
      ? supabase
          .from('registrations')
          .select('session_id, status')
          .eq('user_id', userId)
          .neq('status', 'cancelled')
      : Promise.resolve({ data: [], error: null })

    const [eventRes, myRegRes] = await Promise.all([eventPromise, regPromise])

    if (eventRes.error) {
      throw eventRes.error
    }

    if (!eventRes.data) {
      event.value = null
      registeredSessionIds.value = []
      return
    }

    const sortedSessions = [...(eventRes.data.sessions || [])].sort(
      (a, b) => new Date(a.start_time) - new Date(b.start_time)
    )

    event.value = {
      ...eventRes.data,
      sessions: sortedSessions
    }

    if (myRegRes.error) {
      throw myRegRes.error
    }

    registeredSessionIds.value = (myRegRes.data || []).map((r) => r.session_id)
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err?.message || 'Failed to load event details.'
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
watch(() => route.params.slug, loadData)

const handleRegister = async (sessionId) => {
  registeringId.value = sessionId
  feedback.value = { type: '', message: '' }

  try {
    let userId = authState.user?.id
    if (!userId) {
      const { data: userData } = await supabase.auth.getUser()
      userId = userData?.user?.id
    }

    if (!userId) {
      throw new Error('Please sign in to register for this session.')
    }

    const { data, error: insertError } = await supabase
      .from('registrations')
      .insert({
        user_id: userId,
        session_id: sessionId
      })
      .select('id, ticket_code, status')
      .single()

    if (insertError) {
      throw insertError
    }

    feedback.value = {
      type: 'success',
      message: `Registered! Ticket Code: ${data.ticket_code}`
    }

    await loadData()
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err?.message || 'Unable to register for this session.'
    }
  } finally {
    registeringId.value = null
  }
}

const getRemainingPercent = (session) => {
  if (!session.quota || session.quota <= 0) return 0

  return Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (session.remaining_quota / session.quota) * 100
      )
    )
  )
}

</script>

<template>
  <main class="min-h-screen bg-[#F0EFE0] text-[#304B8E]">

    <!-- LOADING STATE -->
    <div
      v-if="loading"
      class="max-w-6xl mx-auto px-5 py-10 animate-pulse"
    >
      <div class="h-5 w-32 bg-[#304B8E]/10 mb-8 rounded-sm" />
      <div class="h-[300px] sm:h-[400px] bg-[#304B8E]/10 rounded-sm" />
      <div class="h-10 w-2/3 bg-[#304B8E]/10 mt-8 rounded-sm" />
      <div class="h-5 w-1/3 bg-[#304B8E]/10 mt-4 rounded-sm" />
      <div class="h-40 bg-[#304B8E]/10 mt-10 rounded-sm" />
    </div>

    <!-- EVENT NOT FOUND -->
    <div
      v-else-if="!event"
      class="max-w-6xl mx-auto px-5 py-20"
    >
      <div class="border-l-4 border-red-500 bg-white/60 p-6">
        <h2 class="font-semibold text-lg">Unable to display event</h2>
        <p class="text-sm text-[#304B8E]/65 mt-2">
          {{ feedback.message || 'Event not found.' }}
        </p>

        <router-link
          to="/events"
          class="inline-flex items-center gap-2 mt-5 text-sm font-semibold text-[#4688BD]"
        >
          <ArrowLeft class="w-4 h-4" />
          Back to events
        </router-link>
      </div>
    </div>

    <!-- MAIN CONTENT -->
    <div v-else>

      <!-- TOP NAVIGATION -->
      <header class="max-w-6xl mx-auto px-5 pt-7 pb-5">
        <router-link
          to="/events"
          class="inline-flex items-center gap-2 text-sm text-[#304B8E]/65 hover:text-[#4688BD] transition-colors"
        >
          <ArrowLeft class="w-4 h-4" />
          Back to Events
        </router-link>
      </header>

      <!-- HERO BANNER -->
      <section class="max-w-6xl mx-auto px-5">

        <div class="relative h-[260px] sm:h-[360px] lg:h-[440px] overflow-hidden bg-[#304B8E] group">

          <img
            :src="event.banner || eventBanner"
            :alt="event.name"
            class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />

          <div class="absolute inset-0 bg-gradient-to-t from-[#172D61]/85 via-[#172D61]/15 to-transparent" />

          <div class="absolute bottom-0 left-0 right-0 p-6 sm:p-10">

            <div class="flex flex-wrap items-center gap-2 mb-4">

              <span class="bg-[#83D7EA] text-[#304B8E] px-3 py-1.5 text-xs font-semibold">
                EVENT EXPERIENCE
              </span>

              <span class="text-white/80 text-xs font-medium flex items-center gap-1.5">
                <MapPin class="w-3.5 h-3.5" />
                {{ event.city }}
              </span>

            </div>

            <h1 class="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight tracking-tight max-w-3xl">
              {{ event.name }}
            </h1>

            <p class="text-white/75 text-sm mt-4 flex items-center gap-2">
              <Calendar class="w-4 h-4 text-[#83D7EA]" />
              {{ event.start_date }} — {{ event.end_date }}
            </p>

          </div>
        </div>

      </section>

      <!-- EVENT CONTENT -->
      <section class="max-w-6xl mx-auto px-5 py-10 lg:py-14">

        <div class="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-12 lg:gap-16">

          <!-- LEFT CONTENT -->
          <div class="min-w-0">

            <!-- ABOUT EVENT -->
            <section class="mb-12">

              <div class="flex items-center gap-3 mb-5">
                <span class="w-1 h-7 bg-[#4688BD]" />
                <h2 class="text-xl font-bold tracking-tight">
                  About this event
                </h2>
              </div>

              <p class="text-sm sm:text-base text-[#304B8E]/75 leading-8 whitespace-pre-line">
                {{ event.description }}
              </p>

              <div class="grid grid-cols-2 gap-4 mt-8">

                <div class="border-t border-[#304B8E]/20 pt-4">
                  <Calendar class="w-5 h-5 text-[#4688BD] mb-3" />

                  <p class="text-xs text-[#304B8E]/50 uppercase tracking-wider">
                    Event date
                  </p>

                  <p class="text-sm font-semibold mt-1">
                    {{ event.start_date }}
                  </p>
                </div>

                <div class="border-t border-[#304B8E]/20 pt-4">
                  <MapPin class="w-5 h-5 text-[#4688BD] mb-3" />

                  <p class="text-xs text-[#304B8E]/50 uppercase tracking-wider">
                    Location
                  </p>

                  <p class="text-sm font-semibold mt-1">
                    {{ event.city }}
                  </p>
                </div>

              </div>
            </section>

            <!-- SESSION HEADER -->
            <section>

              <div class="flex justify-between items-end border-b border-[#304B8E]/20 pb-5 mb-2">

                <div>
                  <p class="text-xs font-semibold text-[#4688BD] uppercase tracking-[0.16em]">
                    Event schedule
                  </p>

                  <h2 class="text-2xl font-bold mt-2 tracking-tight">
                    Sessions
                  </h2>
                </div>

                <span class="text-xs text-[#304B8E]/55">
                  {{ event.sessions?.length || 0 }} available sessions
                </span>

              </div>

              <!-- FEEDBACK -->
              <div
                v-if="feedback.message"
                role="status"
                :class="[
                  'my-5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4',
                  feedback.type === 'success'
                    ? 'bg-[#83D7EA]/20 border-[#4688BD]'
                    : 'bg-red-50 border-red-500'
                ]"
              >

                <div class="flex items-start gap-3">
                  <CheckCircle2
                    v-if="feedback.type === 'success'"
                    class="w-5 h-5 text-[#4688BD] shrink-0"
                  />

                  <p
                    :class="[
                      'text-sm break-all',
                      feedback.type === 'success'
                        ? 'text-[#304B8E]'
                        : 'text-red-700'
                    ]"
                  >
                    {{ feedback.message }}
                  </p>
                </div>

                <router-link
                  v-if="feedback.type === 'success'"
                  to="/my-tickets"
                  class="text-sm font-bold text-[#4688BD] hover:text-[#304B8E] shrink-0"
                >
                  View Ticket →
                </router-link>

              </div>

              <!-- EMPTY SESSIONS -->
              <div
                v-if="!event.sessions?.length"
                class="py-14 text-center border-b border-[#304B8E]/15"
              >
                <Ticket class="w-8 h-8 mx-auto text-[#4688BD]/50 mb-3" />
                <p class="font-semibold">No sessions available</p>
                <p class="text-sm text-[#304B8E]/55 mt-1">
                  There are currently no sessions for this event.
                </p>
              </div>

              <!-- SESSION LIST -->
              <div
                v-for="(session, index) in event.sessions"
                :key="session.id"
                class="group py-7 border-b border-[#304B8E]/15"
              >

                <div class="flex gap-4 sm:gap-6">

                  <!-- INDEX -->
                  <div class="hidden sm:block pt-1">
                    <span class="text-sm font-semibold text-[#4688BD]/60 tabular-nums">
                      {{ String(index + 1).padStart(2, '0') }}
                    </span>
                  </div>

                  <!-- SESSION DETAILS -->
                  <div class="flex-1 min-w-0">

                    <div class="flex flex-wrap items-center gap-2 mb-3">

                      <span
                        :class="[
                          'text-xs font-bold px-2.5 py-1',
                          session.type === 'paid'
                            ? 'bg-[#304B8E] text-white'
                            : 'bg-[#83D7EA]/40 text-[#304B8E]'
                        ]"
                      >
                        {{
                          session.type === 'paid'
                            ? `Rp ${Number(session.price).toLocaleString('id-ID')}`
                            : 'FREE'
                        }}
                      </span>

                      <span class="text-xs text-[#304B8E]/55 flex items-center gap-1">
                        <DoorOpen class="w-3.5 h-3.5" />
                        {{ session.room }}
                      </span>

                    </div>

                    <h3 class="text-lg sm:text-xl font-bold text-[#304B8E] tracking-tight group-hover:text-[#4688BD] transition-colors">
                      {{ session.title }}
                    </h3>

                    <div class="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-xs text-[#304B8E]/65">

                      <span class="flex items-center gap-1.5">
                        <User class="w-4 h-4 text-[#4688BD]" />
                        {{ session.speaker }}
                      </span>

                      <span class="flex items-center gap-1.5">
                        <Clock class="w-4 h-4 text-[#4688BD]" />
                        {{ formatDateTime(session.start_time) }} — {{ formatDateTime(session.end_time) }}
                      </span>

                    </div>

                    <!-- QUOTA -->
                    <div class="mt-6 max-w-md">

                      <div class="flex justify-between items-center text-xs mb-2">

                        <span class="text-[#304B8E]/55 flex items-center gap-1.5">
                          <Users class="w-3.5 h-3.5" />
                          Remaining seats
                        </span>

                        <span class="font-semibold tabular-nums">
                          {{ session.remaining_quota }} / {{ session.quota }}
                        </span>

                      </div>

                      <div class="w-full h-1.5 bg-[#304B8E]/10 overflow-hidden">
                        <div
                          :class="[
                            'h-full transition-all duration-500',
                            session.remaining_quota <= 0
                              ? 'bg-red-500'
                              : getRemainingPercent(session) <= 25
                                ? 'bg-[#4688BD]'
                                : 'bg-[#4688BD]'
                          ]"
                          :style="{
                            width: `${getRemainingPercent(session)}%`
                          }"
                        />
                      </div>

                      <p
                        v-if="session.remaining_quota <= 0"
                        class="text-xs text-red-600 mt-2"
                      >
                        This session is fully booked.
                      </p>

                      <p
                        v-else-if="getRemainingPercent(session) <= 25"
                        class="text-xs text-[#4688BD] mt-2"
                      >
                        Limited seats remaining.
                      </p>

                    </div>

                    <!-- MOBILE REGISTER -->
                    <div class="sm:hidden mt-6">

                      <button
                        :disabled="
                          session.remaining_quota <= 0 ||
                          registeredSessionIds.includes(session.id) ||
                          registeringId === session.id
                        "
                        @click="handleRegister(session.id)"
                        :class="[
                          'w-full h-11 flex items-center justify-center gap-2 text-sm font-semibold transition-colors',
                          registeredSessionIds.includes(session.id)
                            ? 'bg-[#83D7EA]/30 text-[#304B8E]'
                            : session.remaining_quota <= 0
                              ? 'bg-[#304B8E]/10 text-[#304B8E]/40'
                              : 'bg-[#304B8E] hover:bg-[#4688BD] text-white'
                        ]"
                      >
                        <template v-if="registeringId === session.id">
                          Registering...
                        </template>

                        <template v-else-if="registeredSessionIds.includes(session.id)">
                          <CheckCircle2 class="w-4 h-4" />
                          Registered
                        </template>

                        <template v-else-if="session.remaining_quota <= 0">
                          Quota Full
                        </template>

                        <template v-else>
                          <Ticket class="w-4 h-4" />
                          Register Now
                        </template>
                      </button>

                    </div>

                  </div>

                  <!-- DESKTOP REGISTER -->
                  <div class="hidden sm:flex flex-col items-end justify-start shrink-0">

                    <button
                      :disabled="
                        session.remaining_quota <= 0 ||
                        registeredSessionIds.includes(session.id) ||
                        registeringId === session.id
                      "
                      @click="handleRegister(session.id)"
                      :class="[
                        'px-5 py-3 min-w-[140px] text-sm font-semibold flex items-center justify-center gap-2 transition-colors',
                        registeredSessionIds.includes(session.id)
                          ? 'bg-[#83D7EA]/30 text-[#304B8E]'
                          : session.remaining_quota <= 0
                            ? 'bg-[#304B8E]/10 text-[#304B8E]/40'
                            : 'bg-[#304B8E] hover:bg-[#4688BD] text-white'
                      ]"
                    >

                      <template v-if="registeringId === session.id">
                        Registering...
                      </template>

                      <template v-else-if="registeredSessionIds.includes(session.id)">
                        <CheckCircle2 class="w-4 h-4" />
                        Registered
                      </template>

                      <template v-else-if="session.remaining_quota <= 0">
                        Quota Full
                      </template>

                      <template v-else>
                        Register
                        <ArrowUpRight class="w-4 h-4" />
                      </template>

                    </button>

                  </div>

                </div>
              </div>

            </section>
          </div>

          <!-- RIGHT SIDEBAR -->
          <aside class="space-y-8">

            <!-- EVENT SUMMARY -->
            <div class="lg:sticky lg:top-8">

              <div class="border-t-4 border-[#4688BD] bg-white/55 p-6">

                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-[#4688BD]">
                  Event overview
                </p>

                <h3 class="text-xl font-bold mt-3 leading-snug">
                  {{ event.name }}
                </h3>

                <div class="space-y-5 mt-7">

                  <div class="flex gap-3 items-start">
                    <Calendar class="w-5 h-5 text-[#4688BD] shrink-0" />

                    <div>
                      <p class="text-xs text-[#304B8E]/50">Event dates</p>
                      <p class="text-sm font-semibold mt-1">
                        {{ event.start_date }}
                      </p>
                      <p class="text-sm text-[#304B8E]/60">
                        Until {{ event.end_date }}
                      </p>
                    </div>
                  </div>

                  <div class="flex gap-3 items-start">
                    <MapPin class="w-5 h-5 text-[#4688BD] shrink-0" />

                    <div>
                      <p class="text-xs text-[#304B8E]/50">City</p>
                      <p class="text-sm font-semibold mt-1">
                        {{ event.city }}
                      </p>
                    </div>
                  </div>

                  <div class="flex gap-3 items-start">
                    <Ticket class="w-5 h-5 text-[#4688BD] shrink-0" />

                    <div>
                      <p class="text-xs text-[#304B8E]/50">Available sessions</p>
                      <p class="text-sm font-semibold mt-1">
                        {{ event.sessions?.length || 0 }} sessions
                      </p>
                    </div>
                  </div>

                </div>

                <div class="border-t border-[#304B8E]/15 mt-7 pt-5">
                  <p class="text-xs text-[#304B8E]/55 leading-relaxed">
                    Choose your preferred session from the schedule
                    and register to secure your spot.
                  </p>
                </div>

              </div>

              <!-- TICKET REMINDER -->
              <router-link
                to="/my-tickets"
                class="flex items-center justify-between gap-3 mt-4 p-4 border border-[#304B8E]/20 hover:border-[#4688BD] transition-colors group"
              >
                <div class="flex items-center gap-3">
                  <Ticket class="w-5 h-5 text-[#4688BD]" />
                  <div>
                    <p class="text-sm font-semibold">My Tickets</p>
                    <p class="text-xs text-[#304B8E]/50 mt-1">
                      View your registrations
                    </p>
                  </div>
                </div>

                <ArrowUpRight class="w-4 h-4 text-[#4688BD] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </router-link>

            </div>
          </aside>

        </div>

      </section>

      <!-- FOOTER -->
      <footer class="border-t border-[#304B8E]/15 mt-10">
        <div class="max-w-6xl mx-auto px-5 py-7 flex flex-col sm:flex-row justify-between gap-3 text-xs text-[#304B8E]/50">
          <span>© 2026 EventIn</span>
          <span>Make every experience meaningful.</span>
        </div>
      </footer>

    </div>
  </main>
</template>
