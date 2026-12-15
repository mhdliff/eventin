<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { MapPin, Calendar, Clock, User, DoorOpen, ArrowLeft, CheckCircle2 } from 'lucide-vue-next';
import api from '../api/axios';
import fallbackBanner from '../assets/banner.jpeg';

const route = useRoute();
const event = ref(null);
const registeredSessionIds = ref([]);
const loading = ref(true);
const registeringId = ref(null);
const feedback = ref({ type: '', message: '' });

const loadData = async () => {
  loading.value = true;
  try {
    const [eventRes, myRegRes] = await Promise.all([
      api.get(`/event/${route.params.slug}`),
      api.get('/me/registerations'),
    ]);

    event.value = eventRes.data.data;

    const activeIds = [];
    (myRegRes.data.data || []).forEach((group) => {
      group.registrations.forEach((r) => {
        if (r.status !== 'cancelled') {
          activeIds.push(r.session.id);
        }
      });
    });
    registeredSessionIds.value = activeIds;
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Failed to load event details.',
    };
  } finally {
    loading.value = false;
  }
};

onMounted(loadData);
watch(() => route.params.slug, loadData);

const handleRegister = async (sessionId) => {
  registeringId.value = sessionId;
  feedback.value = { type: '', message: '' };
  try {
    const { data } = await api.post(`/sessions/${sessionId}/register`);
    feedback.value = {
      type: 'success',
      message: `Registered! Ticket Code: ${data.data.ticket_code}`,
    };
    await loadData();
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Unable to register for this session.',
    };
  } finally {
    registeringId.value = null;
  }
};

const getRemainingPercent = (session) =>
  Math.min(100, Math.round((session.remaining_quota / session.quota) * 100));

const getBannerUrl = (banner) => {
  if (!banner) return fallbackBanner;
  if (/^(https?:)?\/\//i.test(banner) || /^data:image\//i.test(banner)) return banner;

  const apiBaseUrl = api.defaults.baseURL || '';
  const backendOrigin = apiBaseUrl.replace(/\/api\/?$/, '');
  return `${backendOrigin}/${banner.replace(/^\/+/, '')}`;
};

const handleBannerError = (event) => {
  if (event.currentTarget.src !== fallbackBanner) {
    event.currentTarget.src = fallbackBanner;
  }
};
</script>

<template>
  <div v-if="loading" class="max-w-4xl mx-auto px-4 py-8 space-y-4">
    <div class="h-48 rounded-2xl bg-slate-200 animate-pulse" />
    <div class="h-32 rounded-xl bg-slate-200 animate-pulse" />
  </div>

  <div v-else-if="!event" class="max-w-4xl mx-auto px-4 py-8">
    <div class="p-4 rounded-xl bg-red-50 text-red-700 text-sm">
      {{ feedback.message || 'Event not found.' }}
    </div>
  </div>

  <div v-else class="max-w-4xl mx-auto px-4 py-6 sm:py-8">
    <router-link
      to="/"
      class="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-emerald-600 mb-4"
    >
      <ArrowLeft class="w-4 h-4" /> Back to Events
    </router-link>

    <!-- Event Header -->
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-6">
      <div class="h-48 sm:h-64 bg-slate-900">
        <img
          :src="getBannerUrl(event.banner)"
          :alt="event.name"
          class="w-full h-full object-cover opacity-85"
          @error="handleBannerError"
        />
      </div>
      <div class="p-5 sm:p-6">
        <div class="flex flex-wrap gap-3 text-xs font-medium text-slate-600 mb-2">
          <span class="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
            <MapPin class="w-3.5 h-3.5 text-emerald-600" /> {{ event.city }}
          </span>
          <span class="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
            <Calendar class="w-3.5 h-3.5 text-emerald-600" /> {{ event.start_date }} –
            {{ event.end_date }}
          </span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">{{ event.name }}</h1>
        <p class="text-sm text-slate-600 mt-3 leading-relaxed">{{ event.description }}</p>
      </div>
    </div>

    <!-- Alert Feedback -->
    <div
      v-if="feedback.message"
      :class="[
        'mb-5 p-3.5 rounded-xl border text-sm flex items-center justify-between',
        feedback.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-red-50 border-red-200 text-red-700',
      ]"
    >
      <span>{{ feedback.message }}</span>
      <router-link
        v-if="feedback.type === 'success'"
        to="/my-tickets"
        class="font-semibold underline ml-3 shrink-0"
      >
        View Ticket
      </router-link>
    </div>

    <!-- Sessions List -->
    <h2 class="text-lg font-bold text-slate-900 mb-4">
      Sessions ({{ event.sessions?.length || 0 }})
    </h2>
    <div class="space-y-4">
      <div
        v-for="session in event.sessions"
        :key="session.id"
        class="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="space-y-2 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span
              :class="[
                'px-2 py-0.5 rounded text-xs font-semibold uppercase',
                session.type === 'paid'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800',
              ]"
            >
              {{
                session.type === 'paid'
                  ? `Rp ${Number(session.price).toLocaleString('id-ID')}`
                  : 'Free'
              }}
            </span>
            <span class="text-xs text-slate-500 flex items-center gap-1">
              <DoorOpen class="w-3.5 h-3.5" /> {{ session.room }}
            </span>
          </div>

          <h3 class="font-bold text-slate-900 text-base">{{ session.title }}</h3>

          <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            <span class="flex items-center gap-1">
              <User class="w-3.5 h-3.5 text-slate-400" /> {{ session.speaker }}
            </span>
            <span class="flex items-center gap-1">
              <Clock class="w-3.5 h-3.5 text-slate-400" /> {{ session.start_time }} –
              {{ session.end_time }}
            </span>
          </div>

          <!-- Remaining Quota Bar -->
          <div class="pt-1 max-w-sm">
            <div class="flex justify-between text-xs mb-1">
              <span class="text-slate-500">Remaining Quota</span>
              <span class="font-semibold text-slate-700">
                {{ session.remaining_quota }} / {{ session.quota }} seats
              </span>
            </div>
            <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                :class="[
                  'h-full rounded-full transition-all',
                  session.remaining_quota <= 0
                    ? 'bg-red-500'
                    : getRemainingPercent(session) <= 25
                    ? 'bg-amber-500'
                    : 'bg-emerald-600',
                ]"
                :style="{ width: `${getRemainingPercent(session)}%` }"
              />
            </div>
          </div>
        </div>

        <div class="sm:text-right shrink-0">
          <button
            :disabled="
              session.remaining_quota <= 0 ||
              registeredSessionIds.includes(session.id) ||
              registeringId === session.id
            "
            @click="handleRegister(session.id)"
            :class="[
              'w-full sm:w-auto px-4 py-2.5 rounded-lg text-sm font-medium transition inline-flex items-center justify-center gap-1.5',
              registeredSessionIds.includes(session.id)
                ? 'bg-slate-100 text-emerald-700 border border-emerald-200 cursor-not-allowed'
                : session.remaining_quota <= 0
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white',
            ]"
          >
            <template v-if="registeredSessionIds.includes(session.id)">
              <CheckCircle2 class="w-4 h-4" /> Registered
            </template>
            <template v-else-if="session.remaining_quota <= 0">Quota Full</template>
            <template v-else-if="registeringId === session.id">Registering...</template>
            <template v-else>Register</template>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>