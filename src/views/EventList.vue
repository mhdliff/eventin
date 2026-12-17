
<script setup>
import { ref, onMounted, watch } from 'vue'
import {
  Search,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  X
} from 'lucide-vue-next'
import { supabase } from '../lib/supabase'
import { authState } from '../stores/auth'
import eventBanner from '../assets/banner.jpeg'

const PAGE_SIZE = 6
const events = ref([])
const pagination = ref({ current_page: 1, last_page: 1 })
const research = ref('')
const city = ref('')
const page = ref(1)
const loading = ref(true)
const error = ref('')

const fetchEvents = async () => {
  loading.value = true
  error.value = ''

  try {
    const from = (page.value - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('events')
      .select(
        'id, organizer_id, name, slug, description, city, start_date, end_date, banner, is_published, organizer:profiles(id, name)',
        { count: 'exact' }
      )
      .eq('is_published', true)
      .order('start_date', { ascending: true })
      .range(from, to)

    const cityFilter = city.value.trim()
    if (cityFilter) {
      query = query.ilike('city', `%${cityFilter}%`)
    }

    const keyword = research.value.trim().replace(/[,%()]/g, ' ').trim()
    if (keyword) {
      query = query.or(
        `name.ilike.%${keyword}%,description.ilike.%${keyword}%,city.ilike.%${keyword}%`
      )
    }

    const { data, count, error: queryError } = await query

    if (queryError) {
      throw queryError
    }

    events.value = data || []

    pagination.value = {
      current_page: page.value,
      last_page: Math.max(1, Math.ceil((count || 0) / PAGE_SIZE))
    }
  } catch (err) {
    error.value = err?.message || 'Failed to load events.'
  } finally {
    loading.value = false
  }
}

onMounted(fetchEvents)
watch(page, fetchEvents)

const handleFilterSubmit = () => {
  if (page.value === 1) {
    fetchEvents()
  } else {
    page.value = 1
  }
}

const clearFilters = () => {
  research.value = ''
  city.value = ''

  if (page.value === 1) {
    fetchEvents()
  } else {
    page.value = 1
  }
}

</script>

<template>
  <main class="event-page min-h-screen bg-[#F0EFE0] text-[#304B8E]">

    <!-- HERO -->
    <header class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 pt-12 sm:pt-20">

      <div class="flex items-center justify-between border-b border-[#304B8E]/25 pb-4">
        <div class="flex items-center gap-3">
          <span class="w-2 h-2 rounded-full bg-[#4688BD]"></span>
          <span class="text-[10px] sm:text-xs font-bold tracking-[0.22em] uppercase">
            EventIn / Discover
          </span>
        </div>

        <div v-if="!authState.user" class="flex items-center gap-4 text-[11px] font-bold uppercase tracking-[0.14em]">
          <router-link to="/" class="text-[#304B8E]/70 hover:text-[#304B8E] transition-colors">
            Beranda
          </router-link>
          <router-link to="/login" class="text-[#4688BD] hover:text-[#304B8E] transition-colors">
            Masuk
          </router-link>
          <router-link to="/register" class="px-3 py-1.5 bg-[#304B8E] text-[#F0EFE0] hover:bg-[#4688BD] transition-colors">
            Daftar
          </router-link>
        </div>

        <span v-else class="text-[10px] tracking-[0.18em] uppercase text-[#304B8E]/50">
          A world of experiences
        </span>
      </div>

      <div class="grid lg:grid-cols-[1fr_250px] gap-8 lg:gap-12 pt-12 sm:pt-20 pb-12">

        <div>
          <p class="text-xs sm:text-sm uppercase tracking-[0.25em] font-semibold text-[#4688BD] mb-5">
            Discover something extraordinary
          </p>

          <h1 class="display-font text-[clamp(3.6rem,9vw,8.5rem)] leading-[0.88] tracking-[-0.065em] font-bold">
            Find your
            <span class="block italic font-normal text-[#4688BD]">next big</span>
            experience<span class="text-[#83D7EA]">.</span>
          </h1>

          <p class="mt-8 max-w-md text-sm sm:text-base leading-7 text-[#304B8E]/65">
            From inspiring conversations to unforgettable gatherings.
            There's always something happening around you.
          </p>
        </div>

        <div class="hidden lg:flex flex-col justify-between border-l border-[#304B8E]/20 pl-7 pt-2 pb-2">

          <div>
            <span class="text-[10px] uppercase tracking-[0.2em] text-[#304B8E]/50">
              The EventIn Journal
            </span>
            <p class="editorial-font text-3xl italic leading-tight mt-5">
              Good things happen when people come together.
            </p>
          </div>

          <div>
            <div class="w-full h-px bg-[#304B8E]/20 mb-4"></div>
            <span class="text-xs uppercase tracking-widest text-[#4688BD]">
              Explore · Connect · Experience
            </span>
          </div>

        </div>

      </div>

    </header>

    <!-- SEARCH -->
    <section class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16">

      <div class="bg-[#304B8E] p-5 sm:p-7 relative overflow-hidden">

        <div class="absolute right-0 top-0 w-40 h-full opacity-[0.07] pointer-events-none">
          <div class="absolute right-10 top-[-50px] w-40 h-40 border border-white rounded-full"></div>
          <div class="absolute right-[-20px] top-10 w-40 h-40 border border-white rounded-full"></div>
        </div>

        <div class="relative z-10">

          <div class="flex items-center justify-between mb-5">
            <span class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#83D7EA]">
              Find your event
            </span>
            <span class="text-[10px] uppercase tracking-widest text-white/40">
              Search / Filter
            </span>
          </div>

          <form
            @submit.prevent="handleFilterSubmit"
            class="grid grid-cols-1 md:grid-cols-[1fr_0.65fr_auto] gap-2"
          >

            <label class="relative">
              <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4688BD]" />

              <input
                v-model="research"
                type="text"
                placeholder="What are you looking for?"
                aria-label="Search event title or keyword"
                class="w-full h-14 bg-[#F0EFE0] text-[#304B8E] pl-12 pr-4 text-sm outline-none placeholder:text-[#304B8E]/45 focus:ring-2 focus:ring-[#83D7EA] transition"
              />
            </label>

            <label class="relative">
              <MapPin class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4688BD]" />

              <input
                v-model="city"
                type="text"
                placeholder="Enter a city"
                aria-label="Filter by city"
                class="w-full h-14 bg-[#F0EFE0] text-[#304B8E] pl-12 pr-4 text-sm outline-none placeholder:text-[#304B8E]/45 focus:ring-2 focus:ring-[#83D7EA] transition"
              />
            </label>

            <button
              type="submit"
              :disabled="loading"
              class="h-14 px-8 bg-[#83D7EA] hover:bg-white text-[#304B8E] text-sm font-bold flex items-center justify-center gap-3 transition-colors disabled:opacity-50"
            >
              Find Events
              <ArrowRight class="w-4 h-4" />
            </button>

          </form>

          <div class="flex justify-between items-center mt-4">
            <span class="text-[10px] text-white/45 tracking-wide">
              Search by title, keyword or location.
            </span>

            <button
              v-if="research || city"
              @click="clearFilters"
              type="button"
              class="text-xs text-[#83D7EA] hover:text-white flex items-center gap-1"
            >
              <X class="w-3 h-3" />
              Reset
            </button>
          </div>

        </div>
      </div>

    </section>

    <!-- EVENT CONTENT -->
    <section class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 pt-20 pb-24">

      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-9">

        <div>
          <span class="text-[10px] uppercase tracking-[0.22em] text-[#4688BD] font-bold">
            The collection
          </span>

          <h2 class="display-font text-4xl sm:text-5xl tracking-tight font-bold mt-3">
            Upcoming <span class="editorial-font italic font-normal">events.</span>
          </h2>
        </div>

        <span class="text-xs uppercase tracking-widest text-[#304B8E]/45">
          Your next experience starts here ↗
        </span>

      </div>

      <div class="h-px bg-[#304B8E]/25"></div>

      <!-- LOADING -->
      <div v-if="loading" class="space-y-7">

        <div
          v-for="i in 3"
          :key="i"
          class="grid sm:grid-cols-[40%_1fr] gap-7 py-8 border-b border-[#304B8E]/15 animate-pulse"
        >
          <div class="h-56 bg-[#304B8E]/10"></div>
          <div class="space-y-5 py-3">
            <div class="h-3 w-24 bg-[#304B8E]/10"></div>
            <div class="h-8 w-3/4 bg-[#304B8E]/10"></div>
            <div class="h-3 w-full bg-[#304B8E]/10"></div>
            <div class="h-3 w-1/2 bg-[#304B8E]/10"></div>
          </div>
        </div>

      </div>

      <!-- ERROR -->
      <div
        v-else-if="error"
        class="py-24 text-center border-b border-[#304B8E]/20"
      >
        <p class="editorial-font text-3xl italic">Something went wrong.</p>
        <p class="text-sm text-[#304B8E]/60 mt-3">{{ error }}</p>

        <button
          @click="fetchEvents"
          class="mt-7 px-7 py-3 bg-[#304B8E] text-white text-sm hover:bg-[#4688BD] transition"
        >
          Try Again
        </button>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="events.length === 0"
        class="py-24 text-center border-b border-[#304B8E]/20"
      >
        <span class="text-xs tracking-[0.2em] text-[#4688BD] uppercase">
          Nothing to discover
        </span>

        <h3 class="editorial-font text-4xl italic mt-4">
          No events found.
        </h3>

        <p class="text-sm text-[#304B8E]/55 mt-3">
          Try another keyword or explore a different city.
        </p>

        <button
          @click="clearFilters"
          class="mt-7 text-sm font-bold border-b border-[#304B8E] pb-1 hover:text-[#4688BD]"
        >
          Clear all filters
        </button>
      </div>

      <!-- EVENT LIST -->
      <template v-else>

        <div class="divide-y divide-[#304B8E]/20">

          <router-link
            v-for="(ev, index) in events"
            :key="ev.id"
            :to="`/event/${ev.slug}`"
            class="event-row group grid sm:grid-cols-[40%_1fr] lg:grid-cols-[42%_1fr] gap-6 lg:gap-10 py-8 sm:py-10"
          >

            <!-- IMAGE -->
            <div class="relative overflow-hidden bg-[#304B8E] aspect-[16/10]">

              <img
                :src="ev.banner || eventBanner"
                :alt="ev.name"
                loading="lazy"
                class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.055]"
              />

              <div class="absolute inset-0 bg-[#304B8E]/10 group-hover:bg-transparent transition duration-500"></div>

              <div class="absolute top-4 left-4 bg-[#F0EFE0] px-3 py-2">
                <span class="text-[10px] font-bold tracking-widest">
                  EVENT / {{ String(index + 1).padStart(2, '0') }}
                </span>
              </div>

              <div class="absolute bottom-4 left-4 flex items-center gap-2 bg-[#304B8E] text-[#F0EFE0] px-3 py-2">
                <MapPin class="w-3.5 h-3.5 text-[#83D7EA]" />
                <span class="text-xs font-medium">{{ ev.city }}</span>
              </div>

              <div class="absolute bottom-4 right-4 w-9 h-9 bg-[#83D7EA] text-[#304B8E] flex items-center justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                <ArrowUpRight class="w-5 h-5" />
              </div>

            </div>

            <!-- DETAILS -->
            <div class="flex flex-col justify-between min-w-0">

              <div>

                <div class="flex items-center gap-3 text-[#4688BD]">
                  <Calendar class="w-4 h-4 shrink-0" />

                  <span class="text-[10px] sm:text-xs uppercase tracking-[0.12em] font-bold">
                    {{ ev.start_date }} — {{ ev.end_date }}
                  </span>
                </div>

                <h3 class="display-font text-2xl sm:text-3xl lg:text-[2.5rem] font-bold leading-[1.1] tracking-tight mt-5 group-hover:text-[#4688BD] transition-colors duration-300">
                  {{ ev.name }}
                </h3>

                <p class="text-sm text-[#304B8E]/65 leading-7 mt-5 max-w-2xl line-clamp-3">
                  {{ ev.description }}
                </p>

              </div>

              <div class="flex items-center justify-between gap-4 mt-8 pt-5 border-t border-[#304B8E]/15">

                <span class="text-[10px] uppercase tracking-[0.16em] text-[#304B8E]/45">
                  Discover this experience
                </span>

                <span class="flex items-center gap-3 text-xs font-bold uppercase tracking-widest group-hover:text-[#4688BD] transition-colors">
                  Explore
                  <span class="w-9 h-9 border border-[#304B8E]/30 rounded-full flex items-center justify-center group-hover:bg-[#304B8E] group-hover:text-[#F0EFE0] transition-all duration-300 group-hover:translate-x-1">
                    <ArrowUpRight class="w-4 h-4" />
                  </span>
                </span>

              </div>

            </div>

          </router-link>

        </div>

        <!-- PAGINATION -->
        <div
          v-if="pagination.last_page > 1"
          class="flex flex-col sm:flex-row justify-between items-center gap-5 pt-9"
        >

          <div class="text-xs tracking-widest uppercase text-[#304B8E]/55">
            Page
            <strong class="text-[#304B8E]">{{ pagination.current_page }}</strong>
            of
            <strong class="text-[#304B8E]">{{ pagination.last_page }}</strong>
          </div>

          <div class="flex items-center gap-3">

            <button
              :disabled="pagination.current_page <= 1 || loading"
              @click="page--"
              aria-label="Previous page"
              class="w-11 h-11 border border-[#304B8E]/25 flex items-center justify-center hover:bg-[#304B8E] hover:text-[#F0EFE0] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#304B8E] transition-colors"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>

            <span class="text-sm font-bold tabular-nums min-w-12 text-center">
              {{ String(pagination.current_page).padStart(2, '0') }}
              <span class="text-[#304B8E]/40 mx-1">/</span>
              {{ String(pagination.last_page).padStart(2, '0') }}
            </span>

            <button
              :disabled="pagination.current_page >= pagination.last_page || loading"
              @click="page++"
              aria-label="Next page"
              class="w-11 h-11 border border-[#304B8E]/25 flex items-center justify-center hover:bg-[#304B8E] hover:text-[#F0EFE0] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#304B8E] transition-colors"
            >
              <ChevronRight class="w-4 h-4" />
            </button>

          </div>

        </div>

      </template>

    </section>

  </main>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display:ital@0;1&family=Space+Grotesk:wght@400;500;600;700&display=swap');

.event-page {
  font-family: 'DM Sans', sans-serif;
}

.event-page .display-font {
  font-family: 'Space Grotesk', sans-serif;
}

.event-page .editorial-font {
  font-family: 'DM Serif Display', serif;
}

.event-row {
  transition: background-color 250ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .event-page *,
  .event-page *::before,
  .event-page *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
