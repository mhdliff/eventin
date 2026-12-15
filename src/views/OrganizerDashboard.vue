<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { PlusCircle, Send, QrCode, Users, CheckCircle } from 'lucide-vue-next';
import api from '../api/axios';

const activeTab = ref('events'); // events | sessions | registrations | checkin
const myEvents = ref([]);
const selectedSlug = ref('');
const registrations = ref([]);
const statusFilter = ref('');
const ticketCode = ref('');

const loading = ref(false);
const feedback = ref({ type: '', message: '' });

const eventForm = reactive({
  name: '',
  slug: '',
  description: '',
  city: '',
  start_date: '',
  end_date: '',
});

const sessionForm = reactive({
  title: '',
  speaker: '',
  room: '',
  start_time: '',
  end_time: '',
  quota: 30,
  type: 'free',
  price: 0,
});

const tabs = [
  { id: 'events', label: 'Events & Publish', icon: PlusCircle },
  { id: 'sessions', label: 'Add Sessions', icon: Send },
  { id: 'registrations', label: 'Registrations', icon: Users },
  { id: 'checkin', label: 'Check-In', icon: QrCode },
];

const loadMyEvents = async () => {
  try {
    const { data } = await api.get('/organizer/events');
    myEvents.value = data.data || [];
    if (myEvents.value.length > 0 && !selectedSlug.value) {
      selectedSlug.value = myEvents.value[0].slug;
    }
  } catch (_) {}
};

onMounted(loadMyEvents);

const loadRegistrations = async () => {
  if (!selectedSlug.value) return;
  loading.value = true;
  try {
    const { data } = await api.get(`/events/${selectedSlug.value}/registrations`, {
      params: { status: statusFilter.value || undefined },
    });
    registrations.value = data.data || [];
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Failed to load registrations.',
    };
  } finally {
    loading.value = false;
  }
};

watch([activeTab, selectedSlug, statusFilter], () => {
  if (activeTab.value === 'registrations' && selectedSlug.value) {
    loadRegistrations();
  }
});

const handleCreateEvent = async () => {
  loading.value = true;
  feedback.value = { type: '', message: '' };
  try {
    const { data } = await api.post('/events', eventForm);
    feedback.value = { type: 'success', message: `Event "${data.data.name}" created!` };
    Object.assign(eventForm, {
      name: '',
      slug: '',
      description: '',
      city: '',
      start_date: '',
      end_date: '',
    });
    selectedSlug.value = data.data.slug;
    await loadMyEvents();
  } catch (err) {
    const firstErr = err.response?.data?.errors
      ? Object.values(err.response.data.errors)[0][0]
      : err.response?.data?.message;
    feedback.value = { type: 'error', message: firstErr || 'Failed to create event.' };
  } finally {
    loading.value = false;
  }
};

const handleAddSession = async () => {
  if (!selectedSlug.value) return;
  loading.value = true;
  feedback.value = { type: '', message: '' };
  try {
    const payload = {
      ...sessionForm,
      start_time: sessionForm.start_time.replace('T', ' ') + ':00',
      end_time: sessionForm.end_time.replace('T', ' ') + ':00',
    };
    await api.post(`/events/${selectedSlug.value}/sessions`, payload);
    feedback.value = { type: 'success', message: 'Session added successfully!' };
    Object.assign(sessionForm, {
      title: '',
      speaker: '',
      room: '',
      start_time: '',
      end_time: '',
      quota: 30,
      type: 'free',
      price: 0,
    });
    await loadMyEvents();
  } catch (err) {
    const firstErr = err.response?.data?.errors
      ? Object.values(err.response.data.errors)[0][0]
      : err.response?.data?.message;
    feedback.value = { type: 'error', message: firstErr || 'Failed to add session.' };
  } finally {
    loading.value = false;
  }
};

const handlePublish = async (slug) => {
  loading.value = true;
  feedback.value = { type: '', message: '' };
  try {
    await api.post(`/events/${slug}/publish`);
    feedback.value = { type: 'success', message: `Event "${slug}" is now published!` };
    await loadMyEvents();
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Cannot publish event.',
    };
  } finally {
    loading.value = false;
  }
};

const handleCheckIn = async () => {
  loading.value = true;
  feedback.value = { type: '', message: '' };
  try {
    const { data } = await api.post('/check-in', { ticket_code: ticketCode.value.trim() });
    feedback.value = {
      type: 'success',
      message: `Checked in: ${data.data.participant_name} (${data.data.session})`,
    };
    ticketCode.value = '';
  } catch (err) {
    feedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Check-in failed.',
    };
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 py-6 sm:py-8">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-slate-900">Organizer Dashboard</h1>
      <p class="text-sm text-slate-500 mt-1">
        Manage your events, sessions, and attendee check-ins.
      </p>
    </div>

    <!-- Navigation Tabs (Scrollable on 375px) -->
    <div class="flex overflow-x-auto gap-2 pb-2 mb-6 border-b border-slate-200">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        @click="
          activeTab = tab.id;
          feedback = { type: '', message: '' };
        "
        :class="[
          'flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition',
          activeTab === tab.id
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50',
        ]"
      >
        <component :is="tab.icon" class="w-4 h-4" /> {{ tab.label }}
      </button>
    </div>

    <!-- Feedback Alert -->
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

    <!-- TAB 1: CREATE EVENT & PUBLISH -->
    <div v-if="activeTab === 'events'" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        @submit.prevent="handleCreateEvent"
        class="lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 space-y-3.5"
      >
        <h2 class="font-bold text-slate-900">Create New Event</h2>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Event Name</label>
          <input
            v-model="eventForm.name"
            type="text"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">
            Slug (a-z, 0-9, -)
          </label>
          <input
            v-model="eventForm.slug"
            type="text"
            required
            pattern="^[a-z0-9-]+$"
            placeholder="bandung-dev-fest-2027"
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">City</label>
          <input
            v-model="eventForm.city"
            type="text"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
            <input
              v-model="eventForm.start_date"
              type="date"
              required
              class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">End Date</label>
            <input
              v-model="eventForm.end_date"
              type="date"
              required
              class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <textarea
            v-model="eventForm.description"
            rows="3"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-50"
        >
          {{ loading ? 'Saving...' : 'Create Event' }}
        </button>
      </form>

      <!-- My Events List -->
      <div class="lg:col-span-6 space-y-3">
        <h2 class="font-bold text-slate-900">Your Events</h2>
        <p
          v-if="myEvents.length === 0"
          class="text-sm text-slate-500 bg-white p-4 rounded-xl border border-slate-200"
        >
          No events yet.
        </p>
        <div
          v-for="ev in myEvents"
          :key="ev.id"
          class="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
        >
          <div>
            <span
              :class="[
                'inline-block px-2 py-0.5 rounded text-[11px] font-semibold uppercase mb-1',
                ev.is_published
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-600',
              ]"
            >
              {{ ev.is_published ? 'Published' : 'Draft' }}
            </span>
            <h3 class="font-bold text-slate-900 text-sm">{{ ev.name }}</h3>
            <p class="text-xs text-slate-500">
              {{ ev.city }} • {{ ev.sessions_count ?? 0 }} sessions
            </p>
          </div>

          <button
            v-if="!ev.is_published"
            @click="handlePublish(ev.slug)"
            :disabled="loading"
            class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shrink-0"
          >
            Publish
          </button>
        </div>
      </div>
    </div>

    <!-- TAB 2: ADD SESSIONS -->
    <form
      v-if="activeTab === 'sessions'"
      @submit.prevent="handleAddSession"
      class="max-w-xl bg-white p-5 rounded-xl border border-slate-200 space-y-4"
    >
      <h2 class="font-bold text-slate-900">Add Session to Event</h2>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Select Event</label>
        <select
          v-model="selectedSlug"
          class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
        >
          <option v-for="ev in myEvents" :key="ev.id" :value="ev.slug">
            {{ ev.name }} ({{ ev.start_date }} – {{ ev.end_date }})
          </option>
        </select>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Session Title</label>
          <input
            v-model="sessionForm.title"
            type="text"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Speaker</label>
          <input
            v-model="sessionForm.speaker"
            type="text"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Room</label>
          <input
            v-model="sessionForm.room"
            type="text"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Quota (min 1)</label>
          <input
            v-model.number="sessionForm.quota"
            type="number"
            min="1"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Start Time</label>
          <input
            v-model="sessionForm.start_time"
            type="datetime-local"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">End Time</label>
          <input
            v-model="sessionForm.end_time"
            type="datetime-local"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Type</label>
          <select
            v-model="sessionForm.type"
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          >
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div v-if="sessionForm.type === 'paid'">
          <label class="block text-xs font-medium text-slate-700 mb-1">Price (IDR)</label>
          <input
            v-model.number="sessionForm.price"
            type="number"
            min="0"
            required
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>
      <button
        type="submit"
        :disabled="loading"
        class="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-50"
      >
        {{ loading ? 'Adding Session...' : 'Save Session' }}
      </button>
    </form>

    <!-- TAB 3: REGISTRATIONS WITH STATUS FILTER -->
    <div v-if="activeTab === 'registrations'" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Event</label>
          <select
            v-model="selectedSlug"
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          >
            <option v-for="ev in myEvents" :key="ev.id" :value="ev.slug">
              {{ ev.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Filter Status</label>
          <select
            v-model="statusFilter"
            class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="registered">Registered</option>
            <option value="checked_in">Checked In</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-4 py-3">Participant</th>
              <th class="px-4 py-3">Session</th>
              <th class="px-4 py-3">Ticket Code</th>
              <th class="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="registrations.length === 0">
              <td colspan="4" class="px-4 py-8 text-center text-slate-500">
                No registrations found.
              </td>
            </tr>
            <tr v-for="reg in registrations" :key="reg.id">
              <td class="px-4 py-3 font-medium text-slate-900">{{ reg.participant_name }}</td>
              <td class="px-4 py-3 text-slate-600">{{ reg.session?.title }}</td>
              <td class="px-4 py-3 font-mono text-xs">{{ reg.ticket_code }}</td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded text-xs font-semibold uppercase bg-slate-100">
                  {{ reg.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB 4: CHECK-IN FORM -->
    <form
      v-if="activeTab === 'checkin'"
      @submit.prevent="handleCheckIn"
      class="max-w-md bg-white p-5 rounded-xl border border-slate-200 space-y-4"
    >
      <h2 class="font-bold text-slate-900 flex items-center gap-2">
        <CheckCircle class="w-5 h-5 text-emerald-600" /> Attendee Check-In
      </h2>
      <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Ticket Code</label>
        <input
          v-model="ticketCode"
          type="text"
          required
          placeholder="e.g. EVM-7KP9Q"
          class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm uppercase focus:outline-none focus:border-emerald-600"
        />
      </div>
      <button
        type="submit"
        :disabled="loading"
        class="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-50"
      >
        {{ loading ? 'Verifying...' : 'Check In Ticket' }}
      </button>
    </form>
  </div>
</template>