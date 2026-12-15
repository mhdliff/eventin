<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Menu, X, Ticket, Calendar, LayoutDashboard, LogOut } from 'lucide-vue-next';
import { authState, logout } from '../stores/auth';

const open = ref(false);
const router = useRouter();
const route = useRoute();

const handleLogout = async () => {
  await logout();
  open.value = false;
  router.push('/login');
};

const navClass = (path) =>
  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
    route.path === path
      ? 'bg-emerald-600 text-white'
      : 'text-slate-700 hover:bg-slate-100'
  }`;
</script>

<template>
  <nav v-if="authState.user" class="sticky top-0 z-40 bg-white border-b border-slate-200">
    <div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
      <router-link to="/" class="font-bold text-xl tracking-tight text-slate-900">
        Event<span class="text-emerald-600">In</span>
      </router-link>

      <!-- Desktop Menu -->
      <div class="hidden md:flex items-center gap-2">
        <router-link to="/" :class="navClass('/')">
          <Calendar class="w-4 h-4" /> Events
        </router-link>
        <router-link to="/my-tickets" :class="navClass('/my-tickets')">
          <Ticket class="w-4 h-4" /> My Tickets
        </router-link>
        <router-link
          v-if="authState.user.role === 'organizer'"
          to="/organizer"
          :class="navClass('/organizer')"
        >
          <LayoutDashboard class="w-4 h-4" /> Organizer
        </router-link>
      </div>

      <div class="hidden md:flex items-center gap-3">
        <div class="text-right">
          <p class="text-xs font-semibold text-slate-800">{{ authState.user.name }}</p>
          <p class="text-[11px] uppercase tracking-wider text-emerald-600 font-medium">
            {{ authState.user.role }}
          </p>
        </div>
        <button
          @click="handleLogout"
          class="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
          title="Logout"
        >
          <LogOut class="w-5 h-5" />
        </button>
      </div>

      <!-- Mobile Hamburger (375px ready) -->
      <button
        @click="open = !open"
        class="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
        aria-label="Toggle Menu"
      >
        <X v-if="open" class="w-6 h-6" />
        <Menu v-else class="w-6 h-6" />
      </button>
    </div>

    <!-- Mobile Drawer -->
    <div v-if="open" class="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-2">
      <div class="pb-2 mb-2 border-b border-slate-100">
        <p class="text-sm font-semibold text-slate-900">{{ authState.user.name }}</p>
        <p class="text-xs text-emerald-600 uppercase font-medium">{{ authState.user.role }}</p>
      </div>
      <router-link to="/" @click="open = false" :class="navClass('/')">
        <Calendar class="w-4 h-4" /> Events
      </router-link>
      <router-link to="/my-tickets" @click="open = false" :class="navClass('/my-tickets')">
        <Ticket class="w-4 h-4" /> My Tickets
      </router-link>
      <router-link
        v-if="authState.user.role === 'organizer'"
        to="/organizer"
        @click="open = false"
        :class="navClass('/organizer')"
      >
        <LayoutDashboard class="w-4 h-4" /> Organizer Dashboard
      </router-link>
      <button
        @click="handleLogout"
        class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
      >
        <LogOut class="w-4 h-4" /> Logout
      </button>
    </div>
  </nav>
</template>