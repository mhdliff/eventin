<script setup>
import { ref, onMounted } from 'vue';
import QrcodeVue from 'qrcode.vue';
import { Calendar, MapPin, Clock, DoorOpen } from 'lucide-vue-next';
import api from '../api/axios';

const groups = ref([]);
const loading = ref(true);
const cancellingId = ref(null);
const feedback = ref({ type: '', message: '' });

const fetchTickets = async () => {
  loading.value = true;
  try {
    const { data } = await api.get('/me/registerations');
    groups.value = data.data || [];
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Failed to load tickets.',
    };
  } finally {
    loading.value = false;
  }
};

onMounted(fetchTickets);

const handleCancel = async (regId) => {
  if (!window.confirm('Cancel this session registration?')) return;
  cancellingId.value = regId;
  feedback.value = { type: '', message: '' };
  try {
    await api.delete(`/registerations/${regId}`);
    feedback.value = { type: 'success', message: 'Registration cancelled successfully.' };
    await fetchTickets();
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Failed to cancel registration.',
    };
  } finally {
    cancellingId.value = null;
  }
};
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 py-6 sm:py-8">
    <h1 class="text-2xl font-bold text-slate-900">My Tickets</h1>
    <p class="text-sm text-slate-500 mt-1 mb-6">
      Show your QR ticket code at the venue check-in counter.
    </p>

    <div
      v-if="feedback.message"
      :class="[
        'mb-5 p-3.5 rounded-xl border text-sm',
        feedback.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-red-50 border-red-200 text-red-700',
      ]"
    >
      {{ feedback.message }}
    </div>

    <div v-if="loading" class="space-y-4">
      <div v-for="i in 2" :key="i" class="h-44 rounded-xl bg-slate-200 animate-pulse" />
    </div>

    <div
      v-else-if="groups.length === 0"
      class="text-center py-14 bg-white rounded-xl border border-slate-200"
    >
      <p class="text-slate-500 text-sm">You have not registered for any sessions yet.</p>
    </div>

    <div v-else class="space-y-8">
      <div v-for="group in groups" :key="group.event.id" class="space-y-3">
        <!-- Event Group Header -->
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <h2 class="font-bold text-lg text-slate-900">{{ group.event.name }}</h2>
          <div class="flex items-center gap-3 text-xs text-slate-500">
            <span class="flex items-center gap-1">
              <MapPin class="w-3.5 h-3.5 text-emerald-600" /> {{ group.event.city }}
            </span>
            <span class="flex items-center gap-1">
              <Calendar class="w-3.5 h-3.5 text-emerald-600" /> {{ group.event.start_date }}
            </span>
          </div>
        </div>

        <!-- Ticket Cards -->
        <div class="grid grid-cols-1 gap-4">
          <div
            v-for="reg in group.registrations"
            :key="reg.id"
            class="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-5"
          >
            <!-- QR Code -->
            <div
              class="flex flex-col items-center p-3 bg-slate-50 rounded-xl border border-slate-200 shrink-0"
            >
              <qrcode-vue :value="reg.ticket_code" :size="96" level="M" />
              <span class="mt-2 font-mono text-xs font-bold tracking-wider text-slate-800">
                {{ reg.ticket_code }}
              </span>
            </div>

            <!-- Session Details -->
            <div class="flex-1 w-full space-y-1.5 text-center sm:text-left">
              <span
                :class="[
                  'inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase',
                  reg.status === 'checked_in'
                    ? 'bg-emerald-100 text-emerald-800'
                    : reg.status === 'cancelled'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-blue-100 text-blue-800',
                ]"
              >
                {{ reg.status.replace('_', ' ') }}
              </span>
              <h3 class="font-bold text-slate-900 text-base">{{ reg.session.title }}</h3>
              <p class="text-xs text-slate-600">Speaker: {{ reg.session.speaker }}</p>
              <div
                class="flex flex-wrap justify-center sm:justify-start gap-3 text-xs text-slate-500 pt-1"
              >
                <span class="flex items-center gap-1">
                  <DoorOpen class="w-3.5 h-3.5" /> {{ reg.session.room }}
                </span>
                <span class="flex items-center gap-1">
                  <Clock class="w-3.5 h-3.5" /> {{ reg.session.start_time }}
                </span>
              </div>
            </div>

            <!-- Cancel Action -->
            <button
              v-if="reg.status === 'registered'"
              :disabled="cancellingId === reg.id"
              @click="handleCancel(reg.id)"
              class="w-full sm:w-auto px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition disabled:opacity-50"
            >
              {{ cancellingId === reg.id ? 'Cancelling...' : 'Cancel Ticket' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>