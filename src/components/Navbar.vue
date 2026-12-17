
<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  Menu,
  X,
  Ticket,
  Calendar,
  LayoutDashboard,
  LogOut,
  ArrowUpRight
} from 'lucide-vue-next'
import { authState, logout } from '../stores/auth'

const open = ref(false)
const router = useRouter()
const route = useRoute()

const handleLogout = async () => {
  await logout()
  open.value = false
  router.push('/login')
}

const isActive = (path) => {
  if (path === '/events') {
    return route.path === '/events' || route.path.startsWith('/event/')
  }
  return route.path === path || route.path.startsWith(`${path}/`)
}

const navItems = [
  {
    label: 'Events',
    path: '/events',
    icon: Calendar
  },
  {
    label: 'My Tickets',
    path: '/my-tickets',
    icon: Ticket
  }
]
</script>

<template>
  <nav
    v-if="authState.user"
    class="sticky top-0 z-40 bg-[#F0EFE0]/95 backdrop-blur-md border-b border-[#304B8E]/15"
  >
    <div class="max-w-[1440px] mx-auto px-5 md:px-10">
      <div class="h-[76px] flex items-center justify-between">

        <!-- Brand -->
        <router-link
          to="/"
          class="group flex items-center gap-3"
          @click="open = false"
        >
          <div
            class="w-10 h-10 bg-[#304B8E] flex items-center justify-center
            text-[#F0EFE0] font-black text-xl transition-transform
            group-hover:-rotate-6"
          >
            E.
          </div>

          <div class="leading-none">
            <span class="font-display text-[23px] font-bold tracking-[-1.5px] text-[#304B8E]">
              EventIn
            </span>
            <p class="text-[9px] uppercase tracking-[2.5px] text-[#4688BD] mt-1">
              Discover moments
            </p>
          </div>
        </router-link>

        <!-- Desktop Navigation -->
        <div class="hidden md:flex items-center gap-9 h-full">
          <router-link
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="relative h-full flex items-center gap-2 text-[13px] font-semibold
            transition-colors duration-200"
            :class="isActive(item.path)
              ? 'text-[#304B8E]'
              : 'text-[#304B8E]/55 hover:text-[#304B8E]'"
          >
            <component :is="item.icon" class="w-[16px] h-[16px]" />
            {{ item.label }}

            <span
              class="absolute bottom-0 left-0 right-0 h-[3px] bg-[#4688BD]
              transition-transform duration-300 origin-left"
              :class="isActive(item.path) ? 'scale-x-100' : 'scale-x-0'"
            />
          </router-link>

          <router-link
            v-if="authState.user.role === 'organizer'"
            to="/organizer"
            class="relative h-full flex items-center gap-2 text-[13px] font-semibold
            transition-colors duration-200"
            :class="isActive('/organizer')
              ? 'text-[#304B8E]'
              : 'text-[#304B8E]/55 hover:text-[#304B8E]'"
          >
            <LayoutDashboard class="w-[16px] h-[16px]" />
            Organizer

            <span
              class="absolute bottom-0 left-0 right-0 h-[3px] bg-[#4688BD]
              transition-transform duration-300 origin-left"
              :class="isActive('/organizer') ? 'scale-x-100' : 'scale-x-0'"
            />
          </router-link>
        </div>

        <!-- Desktop User -->
        <div class="hidden md:flex items-center gap-4">
          <div class="text-right">
            <p class="text-[13px] font-bold text-[#304B8E]">
              {{ authState.user.name }}
            </p>
            <p class="text-[9px] uppercase tracking-[1.8px] font-bold text-[#4688BD] mt-1">
              {{ authState.user.role }}
            </p>
          </div>

          <div class="w-9 h-9 bg-[#83D7EA]/35 border border-[#4688BD]/20
            flex items-center justify-center text-[#304B8E] font-bold text-sm">
            {{ authState.user.name?.charAt(0)?.toUpperCase() }}
          </div>

          <div class="w-px h-8 bg-[#304B8E]/15 mx-1"></div>

          <button
            @click="handleLogout"
            title="Logout"
            class="w-9 h-9 flex items-center justify-center text-[#304B8E]/55
            hover:text-red-600 hover:bg-red-50 transition-all duration-200"
          >
            <LogOut class="w-[18px] h-[18px]" />
          </button>
        </div>

        <!-- Mobile Toggle -->
        <button
          @click="open = !open"
          class="md:hidden w-10 h-10 flex items-center justify-center
          border border-[#304B8E]/20 text-[#304B8E]
          hover:bg-[#83D7EA]/25 transition-colors"
          :aria-label="open ? 'Close menu' : 'Open menu'"
          :aria-expanded="open"
        >
          <X v-if="open" class="w-5 h-5" />
          <Menu v-else class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Mobile Drawer -->
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="open"
        class="md:hidden bg-[#F0EFE0] border-t border-[#304B8E]/10 px-5 pb-5"
      >
        <!-- User Information -->
        <div class="py-5 flex items-center gap-3 border-b border-[#304B8E]/10">
          <div class="w-11 h-11 bg-[#304B8E] text-[#F0EFE0]
            flex items-center justify-center font-bold text-lg">
            {{ authState.user.name?.charAt(0)?.toUpperCase() }}
          </div>

          <div>
            <p class="text-sm font-bold text-[#304B8E]">
              {{ authState.user.name }}
            </p>
            <p class="text-[10px] uppercase tracking-[1.8px] text-[#4688BD] mt-1">
              {{ authState.user.role }}
            </p>
          </div>
        </div>

        <!-- Navigation Links -->
        <div class="py-4 space-y-1">
          <router-link
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            @click="open = false"
            class="flex items-center justify-between px-4 py-3.5
            transition-all duration-200"
            :class="isActive(item.path)
              ? 'bg-[#304B8E] text-[#F0EFE0]'
              : 'text-[#304B8E] hover:bg-[#83D7EA]/25'"
          >
            <span class="flex items-center gap-3 text-sm font-semibold">
              <component :is="item.icon" class="w-[18px] h-[18px]" />
              {{ item.label }}
            </span>

            <ArrowUpRight
              v-if="isActive(item.path)"
              class="w-4 h-4"
            />
          </router-link>

          <router-link
            v-if="authState.user.role === 'organizer'"
            to="/organizer"
            @click="open = false"
            class="flex items-center justify-between px-4 py-3.5
            transition-all duration-200"
            :class="isActive('/organizer')
              ? 'bg-[#304B8E] text-[#F0EFE0]'
              : 'text-[#304B8E] hover:bg-[#83D7EA]/25'"
          >
            <span class="flex items-center gap-3 text-sm font-semibold">
              <LayoutDashboard class="w-[18px] h-[18px]" />
              Organizer Dashboard
            </span>

            <ArrowUpRight
              v-if="isActive('/organizer')"
              class="w-4 h-4"
            />
          </router-link>
        </div>

        <!-- Logout -->
        <button
          @click="handleLogout"
          class="w-full flex items-center justify-center gap-2
          py-3 border border-red-300/60 text-red-600
          text-sm font-semibold hover:bg-red-50 transition-colors"
        >
          <LogOut class="w-4 h-4" />
          Sign Out
        </button>

        <p class="text-center text-[9px] tracking-[2px] uppercase
          text-[#304B8E]/35 mt-5">
          EventIn · Discover moments
        </p>
      </div>
    </Transition>
  </nav>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap');

.font-display {
  font-family: 'Space Grotesk', sans-serif;
}
</style>
