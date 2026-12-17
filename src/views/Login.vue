
<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { authState, syncSession } from '../stores/auth'

const router = useRouter()
const form = reactive({ email: '', password: '' })
const error = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true

  try {
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: form.email.trim(),
      password: form.password
    })

    if (signInError) {
      throw signInError
    }

    await syncSession(data.session)
    router.push(authState.user?.role === 'organizer' ? '/organizer' : '/events')
  } catch (err) {
    error.value = err?.message || 'Login failed. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="min-h-screen bg-[#F0EFE0] flex flex-col lg:flex-row">

    <!-- LEFT: BRAND PANEL -->
    <section class="relative lg:w-[48%] min-h-[270px] lg:min-h-screen bg-[#304B8E] text-[#F0EFE0] p-8 sm:p-12 lg:p-16 flex flex-col justify-between overflow-hidden">

      <div class="relative z-10">
        <a href="/" class="text-2xl font-bold tracking-tight">
          Event<span class="text-[#83D7EA]">In</span>
        </a>
      </div>

      <div class="relative z-10 max-w-lg py-12 lg:py-0">
        <span class="text-[#83D7EA] text-xs font-semibold tracking-[0.2em] uppercase">
          Your event starts here
        </span>

        <h1 class="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] mt-5">
          Bring your<br />
          events to<br />
          <span class="text-[#83D7EA]">life.</span>
        </h1>

        <p class="text-[#F0EFE0]/75 mt-6 text-sm sm:text-base leading-relaxed max-w-sm">
          Discover, organize, and experience events
          in one place. Your next great experience
          starts with EventIn.
        </p>

        <!-- Ticket illustration -->
        <div class="mt-12 max-w-[340px] bg-[#4688BD] text-white p-5 relative rounded-sm transform -rotate-2 hover:rotate-0 transition-transform duration-300">

          <div class="flex justify-between items-start">
            <div>
              <p class="text-[10px] uppercase tracking-[0.2em] text-white/70">
                EventIn / Admission
              </p>
              <h3 class="text-xl font-semibold mt-3">
                Make it happen.
              </h3>
            </div>

            <div class="w-9 h-9 border border-white/40 flex items-center justify-center text-[#83D7EA] text-lg">
              E
            </div>
          </div>

          <div class="border-t border-dashed border-white/40 mt-6 pt-3 flex justify-between items-center">
            <span class="text-[10px] tracking-wider">YOUR NEXT EXPERIENCE</span>
            <span class="text-xs font-semibold">EVENTIN ↗</span>
          </div>
        </div>
      </div>

      <div class="relative z-10 hidden lg:flex justify-between text-xs text-[#F0EFE0]/60">
        <span>© 2026 EventIn</span>
        <span>Made for meaningful experiences.</span>
      </div>

      <!-- Decorative geometry -->
      <div class="absolute -right-24 top-1/3 w-72 h-72 border border-[#83D7EA]/20 rounded-full pointer-events-none"></div>
      <div class="absolute -right-12 top-[38%] w-52 h-52 border border-[#83D7EA]/20 rounded-full pointer-events-none"></div>

    </section>

    <!-- RIGHT: LOGIN FORM -->
    <section class="flex-1 flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">

      <div class="w-full max-w-[390px]">

        <div class="mb-10">
          <p class="text-[#4688BD] text-xs font-semibold tracking-[0.18em] uppercase">
            Welcome back
          </p>

          <h2 class="text-3xl sm:text-4xl font-semibold text-[#304B8E] tracking-tight mt-3">
            Sign in to EventIn
          </h2>

          <p class="text-[#304B8E]/65 text-sm mt-3">
            Enter your account details to continue.
          </p>
        </div>

        <!-- ERROR -->
        <div
          v-if="error"
          role="alert"
          class="mb-6 p-3 border-l-4 border-red-500 bg-red-50 text-red-700 text-sm"
        >
          {{ error }}
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-6">

          <!-- EMAIL -->
          <div>
            <label for="email" class="block text-sm font-semibold text-[#304B8E] mb-2">
              Email address
            </label>

            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              autocomplete="email"
              placeholder="you@example.com"
              class="w-full h-12 px-4 bg-white/60 border border-[#304B8E]/20 rounded-sm text-sm text-[#304B8E] placeholder:text-[#304B8E]/35 outline-none transition-colors focus:border-[#4688BD] focus:ring-2 focus:ring-[#83D7EA]/30"
            />
          </div>

          <!-- PASSWORD -->
          <div>
            <div class="flex justify-between items-center mb-2">
              <label for="password" class="text-sm font-semibold text-[#304B8E]">
                Password
              </label>
            </div>

            <input
              id="password"
              v-model="form.password"
              type="password"
              required
              autocomplete="current-password"
              placeholder="Enter your password"
              class="w-full h-12 px-4 bg-white/60 border border-[#304B8E]/20 rounded-sm text-sm text-[#304B8E] placeholder:text-[#304B8E]/35 outline-none transition-colors focus:border-[#4688BD] focus:ring-2 focus:ring-[#83D7EA]/30"
            />
          </div>

          <!-- SUBMIT -->
          <button
            type="submit"
            :disabled="loading"
            class="w-full h-12 bg-[#304B8E] hover:bg-[#4688BD] disabled:opacity-60 text-white text-sm font-semibold rounded-sm transition-colors duration-200 flex items-center justify-center gap-2"
          >
            <span v-if="loading">Signing in...</span>
            <span v-else>Sign In</span>
            <span v-if="!loading">→</span>
          </button>

        </form>

        <div class="mt-8 pt-6 border-t border-[#304B8E]/15 text-center">
          <p class="text-sm text-[#304B8E]/65">
            Don't have an account?
            <router-link
              to="/register"
              class="text-[#4688BD] font-semibold hover:text-[#304B8E] transition-colors"
            >
              Create an account
            </router-link>
          </p>
        </div>

        <p class="lg:hidden text-center text-xs text-[#304B8E]/45 mt-10">
          © 2026 EventIn
        </p>

      </div>
    </section>

  </main>
</template>
