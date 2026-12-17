
<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { syncSession } from '../stores/auth'

const router = useRouter()

// Semua pendaftar otomatis menjadi participant
const form = reactive({
  name: '',
  email: '',
  password: '',
  role: 'participant'
})

const errors = ref({})
const generalError = ref('')
const successMessage = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  errors.value = {}
  generalError.value = ''
  successMessage.value = ''
  loading.value = true

  try {
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          name: form.name.trim(),
          role: 'participant'
        }
      }
    })

    if (signUpError) {
      throw signUpError
    }

    if (data.session) {
      await syncSession(data.session)
      // Participant diarahkan ke halaman katalog events
      router.push('/events')
    } else {
      successMessage.value =
        'Account created! Please check your email to confirm your address before signing in.'
    }
  } catch (err) {
    generalError.value = err?.message || 'Registration failed.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="min-h-screen bg-[#F0EFE0] flex flex-col lg:flex-row">

    <!-- BRAND SECTION -->
    <section
      class="relative lg:w-[42%] min-h-[230px] lg:min-h-screen
      bg-[#304B8E] text-[#F0EFE0] p-7 sm:p-10 lg:p-14
      flex flex-col justify-between overflow-hidden"
    >
      <div class="relative z-10">
        <router-link to="/" class="text-2xl font-bold tracking-tight">
          Event<span class="text-[#83D7EA]">In</span>
        </router-link>
      </div>

      <div class="relative z-10 py-8 lg:py-0 max-w-lg">

        <p class="text-[#83D7EA] text-xs font-semibold tracking-[0.2em] uppercase">
          Join the experience
        </p>

        <h1 class="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] mt-5">
          Every event<br />
          begins with<br />
          <span class="text-[#83D7EA]">you.</span>
        </h1>

        <p class="text-sm sm:text-base leading-relaxed text-[#F0EFE0]/70 mt-6 max-w-sm">
          Create your account and discover a world
          of experiences, meaningful connections,
          and unforgettable events.
        </p>

        <!-- TICKET VISUAL -->
        <div
          class="mt-10 max-w-[310px] bg-[#4688BD] p-5
          text-white rounded-sm -rotate-2
          hover:rotate-0 transition-transform duration-300"
        >
          <div class="flex justify-between items-center">
            <div>
              <p class="text-[10px] tracking-[0.2em] text-white/65 uppercase">
                Welcome to
              </p>
              <p class="text-2xl font-bold mt-2">EventIn.</p>
            </div>

            <span class="text-3xl text-[#83D7EA]">✳</span>
          </div>

          <div class="border-t border-dashed border-white/40 mt-5 pt-3 flex justify-between">
            <span class="text-[9px] tracking-widest">
              CREATE. CONNECT. EXPERIENCE.
            </span>
            <span class="text-[10px] font-semibold">EVT.001</span>
          </div>
        </div>
      </div>

      <div class="relative z-10 hidden lg:block text-xs text-[#F0EFE0]/50">
        © 2026 EventIn — All experiences begin somewhere.
      </div>

      <!-- DECORATIVE SHAPES -->
      <div class="absolute -right-24 top-[30%] w-72 h-72 border border-[#83D7EA]/20 rounded-full pointer-events-none"></div>
      <div class="absolute -right-12 top-[35%] w-52 h-52 border border-[#83D7EA]/20 rounded-full pointer-events-none"></div>
    </section>

    <!-- FORM SECTION -->
    <section
      class="flex-1 flex items-center justify-center
      px-6 py-12 sm:px-12 lg:px-16"
    >
      <div class="w-full max-w-[440px]">

        <!-- HEADING -->
        <div class="mb-8">
          <p class="text-[#4688BD] text-xs font-semibold tracking-[0.18em] uppercase">
            Get started
          </p>

          <h2 class="text-3xl sm:text-4xl font-semibold text-[#304B8E] tracking-tight mt-3">
            Create account
          </h2>

          <p class="text-sm text-[#304B8E]/60 mt-3">
            Fill in your details to get started with EventIn.
          </p>
        </div>

        <!-- GENERAL ERROR -->
        <div
          v-if="generalError"
          role="alert"
          class="mb-5 p-3 border-l-4 border-red-500
          bg-red-50 text-red-700 text-sm"
        >
          {{ generalError }}
        </div>

        <!-- CONFIRMATION NOTICE -->
        <div
          v-if="successMessage"
          role="status"
          class="mb-5 p-3 border-l-4 border-[#4688BD]
          bg-[#83D7EA]/20 text-[#304B8E] text-sm"
        >
          {{ successMessage }}
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-5">

          <!-- FULL NAME -->
          <div>
            <label
              for="name"
              class="block text-sm font-semibold text-[#304B8E] mb-2"
            >
              Full name
            </label>

            <input
              id="name"
              v-model="form.name"
              type="text"
              required
              autocomplete="name"
              placeholder="Enter your full name"
              :class="[
                'w-full h-12 px-4 bg-white/60 border rounded-sm text-sm text-[#304B8E] outline-none transition-colors focus:border-[#4688BD] focus:ring-2 focus:ring-[#83D7EA]/30',
                errors.name ? 'border-red-400' : 'border-[#304B8E]/20'
              ]"
            />

            <p v-if="errors.name" class="text-xs text-red-600 mt-1.5">
              {{ errors.name[0] }}
            </p>
          </div>

          <!-- EMAIL -->
          <div>
            <label
              for="email"
              class="block text-sm font-semibold text-[#304B8E] mb-2"
            >
              Email address
            </label>

            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              autocomplete="email"
              placeholder="you@example.com"
              :class="[
                'w-full h-12 px-4 bg-white/60 border rounded-sm text-sm text-[#304B8E] outline-none transition-colors focus:border-[#4688BD] focus:ring-2 focus:ring-[#83D7EA]/30',
                errors.email ? 'border-red-400' : 'border-[#304B8E]/20'
              ]"
            />

            <p v-if="errors.email" class="text-xs text-red-600 mt-1.5">
              {{ errors.email[0] }}
            </p>
          </div>

          <!-- PASSWORD -->
          <div>
            <label
              for="password"
              class="block text-sm font-semibold text-[#304B8E] mb-2"
            >
              Password
            </label>

            <input
              id="password"
              v-model="form.password"
              type="password"
              required
              minlength="8"
              autocomplete="new-password"
              placeholder="Minimum 8 characters"
              :class="[
                'w-full h-12 px-4 bg-white/60 border rounded-sm text-sm text-[#304B8E] outline-none transition-colors focus:border-[#4688BD] focus:ring-2 focus:ring-[#83D7EA]/30',
                errors.password ? 'border-red-400' : 'border-[#304B8E]/20'
              ]"
            />

            <p v-if="errors.password" class="text-xs text-red-600 mt-1.5">
              {{ errors.password[0] }}
            </p>

            <p v-else class="text-xs text-[#304B8E]/45 mt-1.5">
              Use at least 8 characters.
            </p>
          </div>

          <!-- SUBMIT -->
          <button
            type="submit"
            :disabled="loading"
            class="w-full h-12 bg-[#304B8E] hover:bg-[#4688BD]
            disabled:opacity-60 text-white text-sm font-semibold
            rounded-sm transition-colors duration-200
            flex items-center justify-center gap-2"
          >
            <span>
              {{ loading ? 'Creating account...' : 'Create Account' }}
            </span>
            <span v-if="!loading">→</span>
          </button>

        </form>

        <!-- FOOTER -->
        <div class="mt-7 pt-6 border-t border-[#304B8E]/15 text-center">
          <p class="text-sm text-[#304B8E]/65">
            Already have an account?

            <router-link
              to="/login"
              class="text-[#4688BD] font-semibold hover:text-[#304B8E] transition-colors"
            >
              Sign In
            </router-link>
          </p>
        </div>

        <p class="lg:hidden text-center text-xs text-[#304B8E]/40 mt-8">
          © 2026 EventIn
        </p>

      </div>
    </section>

  </main>
</template>
  