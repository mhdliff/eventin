<script setup>
import { ref, onMounted, watch } from 'vue';
import { Search, MapPin, Calendar, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import api from '../api/axios';

const events = ref([]);
const pagination = ref({ current_page: 1, last_page: 1 });
const research = ref('');
const city = ref('');
const page = ref(1);
const loading = ref(true);
const error = ref('');

const fetchEvents = async () => {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await api.get('/events', {
      params: {
        research: research.value || undefined,
        city: city.value || undefined,
        page: page.value,
      },
    });
    events.value = data.data || [];
    pagination.value = {
      current_page: data.current_page || 1,
      last_page: data.last_page || 1,
    };
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load events.';
  } finally {
    loading.value = false;
  }
};

onMounted(fetchEvents);
watch(page, fetchEvents);

const handleFilterSubmit = () => {
  if (page.value === 1) {
    fetchEvents();
  } else {
    page.value = 1;
  }
};
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 py-6 sm:py-8">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-slate-900">Upcoming Events</h1>
      <p class="text-sm text-slate-500 mt-1">Discover conferences, workshops, and sessions.</p>
    </div>

    <!-- Search & Filter Bar -->
    <form @submit.prevent="handleFilterSubmit" class="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-6">
      <div class="sm:col-span-6 relative">
        <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          v-model="research"
          type="text"
          placeholder="Search event title or keyword..."
          class="w-full pl-10 pr-3.5 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
        />
      </div>
      <div class="sm:col-span-4 relative">
        <MapPin class="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          v-model="city"
          type="text"
          placeholder="Filter by city (e.g. Bandung)"
          class="w-full pl-10 pr-3.5 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
        />
      </div>
      <button
        type="submit"
        class="sm:col-span-2 py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition"
      >
        Search
      </button>
    </form>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <div v-for="i in 3" :key="i" class="h-72 rounded-xl bg-slate-200 animate-pulse" />
    </div>

    <!-- Error State -->
    <div
      v-else-if="error"
      class="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
    >
      {{ error }}
    </div>

    <!-- Empty State -->
    <div
      v-else-if="events.length === 0"
      class="text-center py-14 bg-white rounded-xl border border-slate-200"
    >
      <p class="text-slate-500 text-sm">No published events found.</p>
    </div>

    <!-- Event Grid -->
    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <router-link
          v-for="ev in events"
          :key="ev.id"
          :to="`/event/${ev.slug}`"
          class="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-emerald-500 transition flex flex-col"
        >
          <div class="h-44 bg-slate-900 relative overflow-hidden">
            <img
              :src="
                ev.banner?.startsWith('http')
                  ? ev.banner
                  : 'src/assets/banner.jpeg'
              "
              :alt="ev.name"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-90"
            />
            <span
              class="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/80 text-white text-xs font-medium flex items-center gap-1"
            >
              <MapPin class="w-3 h-3 text-emerald-400" /> {{ ev.city }}
            </span>
          </div>

          <div class="p-4 flex-1 flex flex-col justify-between">
            <div>
              <h2 class="font-bold text-slate-900 group-hover:text-emerald-600 transition line-clamp-2">
                {{ ev.name }}
              </h2>
              <p class="text-xs text-slate-500 mt-1.5 line-clamp-2">{{ ev.description }}</p>
            </div>

            <div
              class="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-600 font-medium"
            >
              <Calendar class="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{{ ev.start_date }} — {{ ev.end_date }}</span>
            </div>
          </div>
        </router-link>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.last_page > 1" class="mt-8 flex items-center justify-center gap-2">
        <button
          :disabled="pagination.current_page <= 1"
          @click="page--"
          class="p-2 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-50"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>
        <span class="text-sm text-slate-600 px-3">
          Page <strong>{{ pagination.current_page }}</strong> of {{ pagination.last_page }}
        </span>
        <button
          :disabled="pagination.current_page >= pagination.last_page"
          @click="page++"
          class="p-2 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-50"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </template>
  </div>
</template>