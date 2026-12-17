<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  MapPin,
  Zap,
  QrCode,
  Clock,
  LayoutDashboard,
  ChevronDown,
  Menu,
  X,
  Ticket,
  CheckCircle2,
  Sparkles,
  UserCheck
} from 'lucide-vue-next'
import { supabase } from '../lib/supabase'
import { authState } from '../stores/auth'
import eventBanner from '../assets/banner.jpeg'

const mobileMenuOpen = ref(false)
const featuredEvents = ref([])
const loadingEvents = ref(true)
const eventsError = ref('')
const openFaq = ref(0)

const isLoggedIn = computed(() => Boolean(authState.user))
const createEventTarget = computed(() =>
  authState.user?.role === 'organizer' ? '/organizer' : '/register'
)

const features = [
  {
    number: '01',
    title: 'Pendaftaran Cepat',
    description:
      'Pilih event dan sesi favorit Anda lalu amankan kursi hanya dalam hitungan detik tanpa formulir berulang.',
    icon: Zap
  },
  {
    number: '02',
    title: 'Tiket QR Instan',
    description:
      'Setiap pendaftaran langsung menghasilkan kode tiket unik EVM-XXXXX beserta QR Code resmi di halaman Tiket Saya.',
    icon: QrCode
  },
  {
    number: '03',
    title: 'Manajemen Sesi & Kuota Real-time',
    description:
      'Sisa kuota diperbarui otomatis untuk setiap sesi sekaligus mencegah bentrok jadwal antar sesi yang Anda ikuti.',
    icon: Clock
  },
  {
    number: '04',
    title: 'Dashboard Organizer',
    description:
      'Kelola publikasi event, atur jadwal ruangan tanpa tumpang tindih, pantau peserta, dan lakukan check-in QR seketika.',
    icon: LayoutDashboard
  }
]

const steps = [
  {
    step: '01',
    title: 'Pilih Event & Sesi',
    description:
      'Jelajahi daftar event terpublikasi berdasarkan kota atau kata kunci, lalu tinjau jadwal, pembicara, dan sisa kuota tiap sesi.',
    tag: 'Eksplorasi'
  },
  {
    step: '02',
    title: 'Daftar & Dapat Kode Tiket EVM-XXXXX',
    description:
      'Klik daftar pada sesi pilihan Anda. Sistem otomatis memvalidasi kuota dan menerbitkan tiket digital dengan kode unik EVM-XXXXX.',
    tag: 'Konfirmasi Instan'
  },
  {
    step: '03',
    title: 'Tunjukkan QR saat Check-in',
    description:
      'Buka menu My Tickets ketika tiba di lokasi acara dan tunjukkan QR Code kepada organizer untuk verifikasi kehadiran.',
    tag: 'Akses Masuk'
  }
]

const faqs = [
  {
    question: 'Bagaimana cara mendaftar event di EventIn?',
    answer:
      'Buat akun gratis melalui halaman Register atau masuk ke akun Anda, lalu buka halaman Events untuk memilih acara. Di halaman detail event, pilih sesi yang masih memiliki kuota dan klik tombol daftar untuk langsung mendapatkan tiket.'
  },
  {
    question: 'Bagaimana cara kerja tiket QR dan kode EVM-XXXXX?',
    answer:
      'Setiap sesi yang berhasil Anda daftarkan otomatis diterbitkan kode tiket unik berformat EVM-XXXXX. Kode ini diubah menjadi QR Code di menu My Tickets dan dapat dipindai atau dimasukkan oleh organizer saat proses check-in di lokasi.'
  },
  {
    question: 'Bagaimana cara membuat event sebagai Organizer?',
    answer:
      'Jika Anda memiliki akun dengan peran Organizer, Anda dapat langsung membuka Dashboard Organizer untuk membuat draf event, menambahkan minimal satu sesi (dengan validasi bentrok ruangan otomatis), lalu mempublikasikan event agar muncul di katalog publik.'
  },
  {
    question: 'Apakah EventIn mendukung event gratis maupun berbayar?',
    answer:
      'Ya. Organizer dapat mengatur setiap sesi sebagai sesi Gratis (Free) atau Berbayar (Paid) dengan nominal harga tertentu. Informasi jenis dan harga tiket ditampilkan secara transparan di setiap kartu sesi sebelum Anda mendaftar.'
  },
  {
    question: 'Bisakah saya membatalkan pendaftaran sesi jika berhalangan hadir?',
    answer:
      'Bisa. Anda dapat membatalkan pendaftaran melalui halaman My Tickets selama waktu mulai sesi belum terlewati, sehingga kuota kursi otomatis kembali tersedia untuk peserta lain.'
  }
]

const toggleFaq = (index) => {
  openFaq.value = openFaq.value === index ? -1 : index
}

const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const formatDateRange = (start, end) => {
  if (!start) return '-'
  if (!end || start === end) return formatDate(start)
  return `${formatDate(start)} — ${formatDate(end)}`
}

const fetchFeaturedEvents = async () => {
  loadingEvents.value = true
  eventsError.value = ''

  try {
    const { data, error } = await supabase
      .from('events')
      .select(
        'id, name, slug, description, city, start_date, end_date, banner, organizer:profiles(id, name)'
      )
      .eq('is_published', true)
      .order('start_date', { ascending: true })
      .limit(4)

    if (error) {
      throw error
    }

    featuredEvents.value = data || []
  } catch (err) {
    eventsError.value = err?.message || 'Gagal memuat daftar event unggulan.'
  } finally {
    loadingEvents.value = false
  }
}

onMounted(fetchFeaturedEvents)
</script>

<template>
  <div class="landing-page min-h-screen bg-[#F0EFE0] text-[#304B8E]">
    <!-- PUBLIC HEADER (hidden when global authenticated Navbar is active) -->
    <header
      v-if="!isLoggedIn"
      class="sticky top-0 z-40 bg-[#F0EFE0]/95 backdrop-blur-md border-b border-[#304B8E]/15"
    >
      <div class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16">
        <div class="h-[76px] flex items-center justify-between gap-4">
          <router-link
            to="/"
            class="group flex items-center gap-3 shrink-0"
            @click="mobileMenuOpen = false"
          >
            <div
              class="w-10 h-10 bg-[#304B8E] flex items-center justify-center text-[#F0EFE0] font-black text-xl transition-transform group-hover:-rotate-6"
            >
              E.
            </div>
            <div class="leading-none">
              <span class="display-font text-[23px] font-bold tracking-[-1.5px] text-[#304B8E]">
                EventIn
              </span>
              <p class="text-[9px] uppercase tracking-[2.5px] text-[#4688BD] mt-1">
                Discover moments
              </p>
            </div>
          </router-link>

          <nav
            aria-label="Navigasi utama"
            class="hidden lg:flex items-center gap-8 text-[13px] font-semibold"
          >
            <a href="#featured" class="text-[#304B8E]/70 hover:text-[#304B8E] transition-colors">
              Event Unggulan
            </a>
            <a href="#features" class="text-[#304B8E]/70 hover:text-[#304B8E] transition-colors">
              Fitur
            </a>
            <a
              href="#how-it-works"
              class="text-[#304B8E]/70 hover:text-[#304B8E] transition-colors"
            >
              Cara Kerja
            </a>
            <a href="#faq" class="text-[#304B8E]/70 hover:text-[#304B8E] transition-colors">
              FAQ
            </a>
          </nav>

          <div class="hidden md:flex items-center gap-3">
            <router-link
              to="/login"
              class="px-4 py-2.5 text-[13px] font-semibold text-[#304B8E] hover:text-[#4688BD] transition-colors"
            >
              Masuk
            </router-link>
            <router-link
              to="/events"
              class="px-5 py-2.5 bg-[#304B8E] text-[#F0EFE0] text-[13px] font-semibold hover:bg-[#4688BD] transition-colors inline-flex items-center gap-2"
            >
              Jelajahi Event
              <ArrowUpRight class="w-4 h-4" />
            </router-link>
          </div>

          <button
            type="button"
            @click="mobileMenuOpen = !mobileMenuOpen"
            class="md:hidden w-10 h-10 flex items-center justify-center border border-[#304B8E]/20 text-[#304B8E] hover:bg-[#83D7EA]/25 transition-colors"
            :aria-label="mobileMenuOpen ? 'Tutup menu' : 'Buka menu'"
            :aria-expanded="mobileMenuOpen"
          >
            <X v-if="mobileMenuOpen" class="w-5 h-5" />
            <Menu v-else class="w-5 h-5" />
          </button>
        </div>
      </div>

      <Transition
        enter-active-class="transition-all duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-2"
      >
        <div
          v-if="mobileMenuOpen"
          class="md:hidden bg-[#F0EFE0] border-t border-[#304B8E]/10 px-5 py-5 space-y-4"
        >
          <div class="flex flex-col space-y-1 text-sm font-semibold">
            <a
              href="#featured"
              @click="mobileMenuOpen = false"
              class="px-3 py-2.5 hover:bg-[#83D7EA]/25 transition-colors"
            >
              Event Unggulan
            </a>
            <a
              href="#features"
              @click="mobileMenuOpen = false"
              class="px-3 py-2.5 hover:bg-[#83D7EA]/25 transition-colors"
            >
              Fitur Utama
            </a>
            <a
              href="#how-it-works"
              @click="mobileMenuOpen = false"
              class="px-3 py-2.5 hover:bg-[#83D7EA]/25 transition-colors"
            >
              Cara Kerja
            </a>
            <a
              href="#faq"
              @click="mobileMenuOpen = false"
              class="px-3 py-2.5 hover:bg-[#83D7EA]/25 transition-colors"
            >
              FAQ
            </a>
          </div>

          <div class="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#304B8E]/15">
            <router-link
              to="/login"
              @click="mobileMenuOpen = false"
              class="py-3 text-center border border-[#304B8E]/25 text-sm font-semibold hover:bg-[#304B8E]/5 transition-colors"
            >
              Masuk
            </router-link>
            <router-link
              to="/events"
              @click="mobileMenuOpen = false"
              class="py-3 text-center bg-[#304B8E] text-[#F0EFE0] text-sm font-semibold hover:bg-[#4688BD] transition-colors"
            >
              Jelajahi Event
            </router-link>
          </div>
        </div>
      </Transition>
    </header>

    <main>
      <!-- HERO SECTION -->
      <section class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 pt-10 sm:pt-16 pb-16 sm:pb-24">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#304B8E]/25 pb-4">
          <div class="flex items-center gap-3">
            <span class="w-2 h-2 rounded-full bg-[#4688BD]"></span>
            <span class="text-[10px] sm:text-xs font-bold tracking-[0.22em] uppercase">
              EventIn / Platform Event & Tiket Digital
            </span>
          </div>

          <span class="text-[10px] tracking-[0.18em] uppercase text-[#304B8E]/55">
            Pendaftaran Cepat · QR Check-In
          </span>
        </div>

        <div class="grid lg:grid-cols-[1.25fr_0.75fr] gap-10 lg:gap-14 items-center pt-10 sm:pt-16">
          <div>
            <p class="text-xs sm:text-sm uppercase tracking-[0.24em] font-semibold text-[#4688BD] mb-5">
              Satu tempat untuk setiap momen bermakna
            </p>

            <h1 class="display-font text-[clamp(2.8rem,6.6vw,6.2rem)] leading-[0.94] tracking-[-0.055em] font-bold">
              Temukan event,
              <span class="block editorial-font italic font-normal text-[#4688BD]">
                amankan sesi,
              </span>
              hadir tanpa antre<span class="text-[#83D7EA]">.</span>
            </h1>

            <p class="mt-7 max-w-xl text-sm sm:text-base leading-7 text-[#304B8E]/70">
              EventIn menghubungkan peserta dan organizer dalam satu alur yang rapi: jelajahi acara
              terkurasi, pilih sesi dengan kuota real-time, dan dapatkan tiket QR berkode
              <span class="font-semibold text-[#304B8E]">EVM-XXXXX</span> secara instan.
            </p>

            <div class="mt-9 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <router-link
                to="/events"
                class="h-14 px-8 bg-[#304B8E] hover:bg-[#4688BD] text-[#F0EFE0] text-sm font-bold inline-flex items-center justify-center gap-3 transition-colors"
              >
                Jelajahi Event
                <ArrowRight class="w-4 h-4" />
              </router-link>

              <router-link
                :to="createEventTarget"
                class="h-14 px-8 border border-[#304B8E]/30 hover:border-[#304B8E] hover:bg-[#304B8E]/5 text-[#304B8E] text-sm font-bold inline-flex items-center justify-center gap-2.5 transition-colors"
              >
                Buat Event
                <ArrowUpRight class="w-4 h-4 text-[#4688BD]" />
              </router-link>
            </div>

            <div class="mt-10 pt-7 border-t border-[#304B8E]/15 grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <p class="display-font text-2xl sm:text-3xl font-bold tracking-tight">Instan</p>
                <p class="text-[11px] uppercase tracking-[0.14em] text-[#304B8E]/55 mt-1">
                  Tiket QR Digital
                </p>
              </div>
              <div class="border-l border-[#304B8E]/15 pl-4">
                <p class="display-font text-2xl sm:text-3xl font-bold tracking-tight">Real-time</p>
                <p class="text-[11px] uppercase tracking-[0.14em] text-[#304B8E]/55 mt-1">
                  Validasi Kuota
                </p>
              </div>
              <div class="border-l border-[#304B8E]/15 pl-4">
                <p class="display-font text-2xl sm:text-3xl font-bold tracking-tight">Anti-Bentrok</p>
                <p class="text-[11px] uppercase tracking-[0.14em] text-[#304B8E]/55 mt-1">
                  Jadwal & Ruangan
                </p>
              </div>
            </div>
          </div>

          <!-- HERO EDITORIAL TICKET PREVIEW -->
          <aside class="relative">
            <div class="bg-[#304B8E] text-[#F0EFE0] p-7 sm:p-9 relative overflow-hidden">
              <div class="absolute -right-16 -top-16 w-48 h-48 border border-[#83D7EA]/20 rounded-full pointer-events-none" />
              <div class="absolute -right-8 -top-8 w-32 h-32 border border-[#83D7EA]/15 rounded-full pointer-events-none" />

              <div class="relative z-10 flex items-center justify-between">
                <span class="text-[10px] uppercase tracking-[0.22em] font-bold text-[#83D7EA]">
                  Digital Admission Pass
                </span>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-[#83D7EA]/15 text-[#83D7EA] px-2.5 py-1">
                  <Sparkles class="w-3.5 h-3.5" />
                  Siap Check-in
                </span>
              </div>

              <div class="relative z-10 mt-8 pb-7 border-b border-dashed border-[#F0EFE0]/25">
                <p class="text-xs uppercase tracking-[0.18em] text-[#F0EFE0]/60">Contoh Tiket</p>
                <h2 class="display-font text-2xl sm:text-3xl font-bold mt-2 leading-tight">
                  Konferensi Desain & Produk Digital
                </h2>
                <div class="mt-4 flex flex-wrap gap-4 text-xs text-[#F0EFE0]/75">
                  <span class="inline-flex items-center gap-1.5">
                    <MapPin class="w-3.5 h-3.5 text-[#83D7EA]" />
                    Bandung · Aula Utama
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <Clock class="w-3.5 h-3.5 text-[#83D7EA]" />
                    09:00 – 11:30 WIB
                  </span>
                </div>
              </div>

              <div class="relative z-10 pt-6 flex items-center justify-between gap-4">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.2em] text-[#F0EFE0]/55">
                    Kode Tiket Unik
                  </p>
                  <p class="display-font text-xl sm:text-2xl font-bold tracking-[0.08em] text-[#83D7EA] mt-1">
                    EVM-84K2P
                  </p>
                  <p class="text-[11px] text-[#F0EFE0]/65 mt-1 inline-flex items-center gap-1.5">
                    <CheckCircle2 class="w-3.5 h-3.5 text-[#83D7EA]" />
                    Tervalidasi otomatis
                  </p>
                </div>

                <div class="w-20 h-20 bg-[#F0EFE0] text-[#304B8E] flex flex-col items-center justify-center shrink-0">
                  <QrCode class="w-11 h-11" />
                  <span class="text-[8px] font-bold tracking-widest uppercase mt-0.5">SCAN ME</span>
                </div>
              </div>
            </div>

            <div class="mt-3 bg-[#4688BD] text-[#F0EFE0] px-6 py-4 flex items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <UserCheck class="w-4 h-4 text-[#83D7EA] shrink-0" />
                <span class="text-xs sm:text-sm font-medium">
                  Sudah punya akun? Lihat tiket aktif Anda.
                </span>
              </div>
              <router-link
                :to="isLoggedIn ? '/my-tickets' : '/login'"
                class="text-xs font-bold uppercase tracking-wider text-[#F0EFE0] underline underline-offset-4 hover:text-[#83D7EA] shrink-0"
              >
                {{ isLoggedIn ? 'Tiket Saya' : 'Masuk' }}
              </router-link>
            </div>
          </aside>
        </div>
      </section>

      <!-- FEATURED EVENTS SECTION -->
      <section
        id="featured"
        class="border-t border-[#304B8E]/20 bg-[#F0EFE0] py-16 sm:py-24"
      >
        <div class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
            <div>
              <span class="text-[10px] uppercase tracking-[0.22em] text-[#4688BD] font-bold">
                Event Unggulan
              </span>
              <h2 class="display-font text-3xl sm:text-5xl font-bold tracking-tight mt-3">
                Acara yang sedang
                <span class="editorial-font italic font-normal text-[#4688BD]">berlangsung.</span>
              </h2>
            </div>

            <router-link
              to="/events"
              class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#304B8E] hover:text-[#4688BD] transition-colors"
            >
              Lihat semua event
              <ArrowUpRight class="w-4 h-4" />
            </router-link>
          </div>

          <!-- LOADING -->
          <div
            v-if="loadingEvents"
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <div
              v-for="i in 4"
              :key="i"
              class="border border-[#304B8E]/15 bg-white/50 p-4 animate-pulse"
            >
              <div class="aspect-[16/10] bg-[#304B8E]/10" />
              <div class="h-3 w-24 bg-[#304B8E]/10 mt-5" />
              <div class="h-6 w-4/5 bg-[#304B8E]/10 mt-3" />
              <div class="h-3 w-full bg-[#304B8E]/10 mt-4" />
              <div class="h-3 w-2/3 bg-[#304B8E]/10 mt-2" />
            </div>
          </div>

          <!-- ERROR -->
          <div
            v-else-if="eventsError"
            class="border border-[#304B8E]/20 bg-white/55 p-8 sm:p-12 text-center"
          >
            <p class="editorial-font text-2xl italic">Tidak dapat memuat event unggulan.</p>
            <p class="text-sm text-[#304B8E]/65 mt-2">{{ eventsError }}</p>
            <button
              type="button"
              @click="fetchFeaturedEvents"
              class="mt-6 px-6 py-3 bg-[#304B8E] text-[#F0EFE0] text-xs font-bold uppercase tracking-widest hover:bg-[#4688BD] transition-colors"
            >
              Coba Lagi
            </button>
          </div>

          <!-- EMPTY -->
          <div
            v-else-if="featuredEvents.length === 0"
            class="border border-[#304B8E]/20 bg-white/55 p-10 sm:p-14 text-center"
          >
            <span class="text-[10px] uppercase tracking-[0.22em] text-[#4688BD] font-bold">
              Katalog Event
            </span>
            <h3 class="editorial-font text-3xl italic mt-3">
              Belum ada event yang dipublikasikan.
            </h3>
            <p class="text-sm text-[#304B8E]/65 mt-2 max-w-md mx-auto">
              Jadilah organizer pertama yang mempublikasikan acara Anda atau periksa kembali katalog
              event kami nanti.
            </p>
            <div class="mt-6 flex flex-wrap justify-center gap-3">
              <router-link
                :to="createEventTarget"
                class="px-6 py-3 bg-[#304B8E] text-[#F0EFE0] text-xs font-bold uppercase tracking-widest hover:bg-[#4688BD] transition-colors"
              >
                Buat Event Pertama
              </router-link>
              <router-link
                to="/events"
                class="px-6 py-3 border border-[#304B8E]/25 text-xs font-bold uppercase tracking-widest hover:bg-[#304B8E]/5 transition-colors"
              >
                Buka Halaman Events
              </router-link>
            </div>
          </div>

          <!-- FEATURED GRID -->
          <div
            v-else
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <router-link
              v-for="(ev, index) in featuredEvents"
              :key="ev.id"
              :to="`/event/${ev.slug}`"
              class="group border border-[#304B8E]/20 bg-white/60 hover:bg-white transition-colors flex flex-col justify-between"
            >
              <div>
                <div class="relative aspect-[16/10] overflow-hidden bg-[#304B8E]">
                  <img
                    :src="ev.banner || eventBanner"
                    :alt="ev.name"
                    loading="lazy"
                    class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                  <div class="absolute inset-0 bg-[#304B8E]/10 group-hover:bg-transparent transition-colors" />
                  <span class="absolute top-3 left-3 bg-[#F0EFE0] px-2.5 py-1 text-[10px] font-bold tracking-widest">
                    0{{ index + 1 }}
                  </span>
                  <span class="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-[#304B8E] text-[#F0EFE0] px-2.5 py-1 text-[11px] font-medium">
                    <MapPin class="w-3 h-3 text-[#83D7EA]" />
                    {{ ev.city }}
                  </span>
                </div>

                <div class="p-5">
                  <div class="flex items-center gap-2 text-[#4688BD]">
                    <Calendar class="w-3.5 h-3.5 shrink-0" />
                    <span class="text-[11px] font-bold uppercase tracking-[0.1em]">
                      {{ formatDateRange(ev.start_date, ev.end_date) }}
                    </span>
                  </div>

                  <h3 class="display-font text-xl font-bold leading-snug mt-3 group-hover:text-[#4688BD] transition-colors line-clamp-2">
                    {{ ev.name }}
                  </h3>

                  <p class="text-xs sm:text-sm text-[#304B8E]/65 leading-relaxed mt-2.5 line-clamp-2">
                    {{ ev.description }}
                  </p>
                </div>
              </div>

              <div class="px-5 py-4 border-t border-[#304B8E]/15 flex items-center justify-between text-xs font-bold">
                <span class="text-[#304B8E]/60 truncate pr-2">
                  {{ ev.organizer?.name || 'EventIn Organizer' }}
                </span>
                <span class="inline-flex items-center gap-1 text-[#304B8E] group-hover:text-[#4688BD] shrink-0">
                  Detail
                  <ArrowUpRight class="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </router-link>
          </div>
        </div>
      </section>

      <!-- KEY FEATURES SECTION -->
      <section
        id="features"
        class="border-t border-[#304B8E]/20 bg-white/45 py-16 sm:py-24"
      >
        <div class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16">
          <div class="max-w-2xl mb-12">
            <span class="text-[10px] uppercase tracking-[0.22em] text-[#4688BD] font-bold">
              Fitur Utama
            </span>
            <h2 class="display-font text-3xl sm:text-5xl font-bold tracking-tight mt-3">
              Dirancang agar peserta &amp; panitia
              <span class="editorial-font italic font-normal text-[#4688BD]">bergerak cepat.</span>
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <article
              v-for="item in features"
              :key="item.number"
              class="border border-[#304B8E]/20 bg-[#F0EFE0] p-6 sm:p-7 flex flex-col justify-between hover:border-[#4688BD] transition-colors"
            >
              <div>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold tracking-[0.2em] text-[#4688BD]">
                    {{ item.number }}
                  </span>
                  <div class="w-10 h-10 bg-[#304B8E] text-[#83D7EA] flex items-center justify-center">
                    <component :is="item.icon" class="w-5 h-5" />
                  </div>
                </div>

                <h3 class="display-font text-xl font-bold mt-7 leading-snug">
                  {{ item.title }}
                </h3>

                <p class="text-sm text-[#304B8E]/70 leading-relaxed mt-3">
                  {{ item.description }}
                </p>
              </div>

              <div class="mt-7 pt-4 border-t border-[#304B8E]/15 text-[10px] uppercase tracking-[0.18em] text-[#304B8E]/50 font-semibold">
                EventIn Core System
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- HOW IT WORKS SECTION -->
      <section
        id="how-it-works"
        class="border-t border-[#304B8E]/20 bg-[#304B8E] text-[#F0EFE0] py-16 sm:py-24"
      >
        <div class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16">
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <span class="text-[10px] uppercase tracking-[0.22em] text-[#83D7EA] font-bold">
                Cara Kerja
              </span>
              <h2 class="display-font text-3xl sm:text-5xl font-bold tracking-tight mt-3">
                Tiga langkah menuju
                <span class="editorial-font italic font-normal text-[#83D7EA]">kursi Anda.</span>
              </h2>
            </div>

            <p class="text-sm text-[#F0EFE0]/70 max-w-md leading-relaxed">
              Dari menemukan acara hingga proses check-in di pintu masuk, semuanya berjalan mulus
              tanpa tiket cetak.
            </p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <article
              v-for="flow in steps"
              :key="flow.step"
              class="border border-[#F0EFE0]/20 bg-[#F0EFE0]/5 p-7 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div class="flex items-center justify-between">
                  <span class="display-font text-4xl font-bold text-[#83D7EA]">
                    {{ flow.step }}
                  </span>
                  <span class="text-[10px] uppercase tracking-[0.2em] px-2.5 py-1 border border-[#83D7EA]/35 text-[#83D7EA]">
                    {{ flow.tag }}
                  </span>
                </div>

                <h3 class="display-font text-2xl font-bold mt-7 leading-snug">
                  {{ flow.title }}
                </h3>

                <p class="text-sm text-[#F0EFE0]/75 leading-relaxed mt-3">
                  {{ flow.description }}
                </p>
              </div>

              <div class="mt-8 pt-4 border-t border-[#F0EFE0]/15 flex items-center justify-between text-xs text-[#83D7EA]">
                <span>Langkah {{ flow.step }}</span>
                <Ticket class="w-4 h-4" />
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- FAQ SECTION -->
      <section
        id="faq"
        class="border-t border-[#304B8E]/20 bg-[#F0EFE0] py-16 sm:py-24"
      >
        <div class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16">
          <div class="grid lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-16 items-start">
            <div>
              <span class="text-[10px] uppercase tracking-[0.22em] text-[#4688BD] font-bold">
                Pertanyaan Umum (FAQ)
              </span>
              <h2 class="display-font text-3xl sm:text-5xl font-bold tracking-tight mt-3 leading-[1.06]">
                Semua hal yang sering
                <span class="editorial-font italic font-normal text-[#4688BD]">ditanyakan.</span>
              </h2>
              <p class="text-sm text-[#304B8E]/70 leading-relaxed mt-5 max-w-md">
                Masih bingung soal pendaftaran sesi, kode tiket QR, atau cara mempublikasikan event
                sebagai organizer? Cek jawaban ringkas di samping.
              </p>

              <router-link
                to="/events"
                class="inline-flex items-center gap-2 mt-7 text-xs font-bold uppercase tracking-widest border-b border-[#304B8E] pb-1 hover:text-[#4688BD] hover:border-[#4688BD] transition-colors"
              >
                Langsung lihat katalog event
                <ArrowUpRight class="w-4 h-4" />
              </router-link>
            </div>

            <div class="divide-y divide-[#304B8E]/20 border-y border-[#304B8E]/20">
              <div
                v-for="(faq, idx) in faqs"
                :key="faq.question"
                class="py-1"
              >
                <button
                  type="button"
                  @click="toggleFaq(idx)"
                  :aria-expanded="openFaq === idx"
                  class="w-full py-5 text-left flex items-center justify-between gap-4 group"
                >
                  <span class="display-font text-base sm:text-lg font-bold text-[#304B8E] group-hover:text-[#4688BD] transition-colors">
                    {{ faq.question }}
                  </span>
                  <span
                    class="w-8 h-8 border border-[#304B8E]/25 flex items-center justify-center shrink-0 transition-transform duration-200"
                    :class="openFaq === idx ? 'rotate-180 bg-[#304B8E] text-[#F0EFE0] border-[#304B8E]' : 'text-[#304B8E]'"
                  >
                    <ChevronDown class="w-4 h-4" />
                  </span>
                </button>

                <div
                  v-show="openFaq === idx"
                  class="pb-5 pr-10 text-sm text-[#304B8E]/75 leading-relaxed"
                >
                  {{ faq.answer }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- CLOSING CTA -->
      <section class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 pb-16 sm:pb-24">
        <div class="bg-[#304B8E] text-[#F0EFE0] p-8 sm:p-14 lg:p-16 relative overflow-hidden">
          <div class="absolute right-0 top-0 w-64 h-64 border border-[#83D7EA]/15 rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
          <div class="absolute right-16 bottom-0 w-44 h-44 border border-[#83D7EA]/15 rounded-full translate-y-1/2 pointer-events-none" />

          <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div class="max-w-2xl">
              <span class="text-[10px] uppercase tracking-[0.22em] font-bold text-[#83D7EA]">
                Mulai Sekarang
              </span>
              <h2 class="display-font text-3xl sm:text-5xl font-bold tracking-tight mt-3 leading-[1.06]">
                Siap menemukan event terbaik atau mengadakan acara Anda sendiri?
              </h2>
              <p class="text-sm sm:text-base text-[#F0EFE0]/75 mt-4 max-w-xl leading-relaxed">
                Daftar gratis dalam hitungan detik untuk mulai mengklaim tiket QR atau jelajahi
                acara yang tersedia di kota Anda.
              </p>
            </div>

            <div class="flex flex-col sm:flex-row gap-3 shrink-0">
              <router-link
                :to="isLoggedIn ? '/events' : '/register'"
                class="h-14 px-8 bg-[#83D7EA] hover:bg-white text-[#304B8E] text-sm font-bold inline-flex items-center justify-center gap-2.5 transition-colors"
              >
                {{ isLoggedIn ? 'Buka Katalog Event' : 'Daftar Gratis' }}
                <ArrowRight class="w-4 h-4" />
              </router-link>

              <router-link
                :to="isLoggedIn ? '/my-tickets' : '/events'"
                class="h-14 px-8 border border-[#F0EFE0]/30 hover:border-[#83D7EA] text-[#F0EFE0] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {{ isLoggedIn ? 'Tiket Saya' : 'Lihat Event' }}
              </router-link>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- FOOTER -->
    <footer class="border-t border-[#304B8E]/20 bg-[#F0EFE0]">
      <div class="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 py-12">
        <div class="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr] gap-8 pb-10 border-b border-[#304B8E]/15">
          <div>
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 bg-[#304B8E] text-[#F0EFE0] flex items-center justify-center font-black text-lg">
                E.
              </div>
              <span class="display-font text-xl font-bold tracking-tight text-[#304B8E]">
                EventIn
              </span>
            </div>
            <p class="text-sm text-[#304B8E]/65 leading-relaxed mt-4 max-w-sm">
              Platform manajemen acara, pendaftaran sesi real-time, dan tiket QR instan untuk
              pengalaman event yang tertata rapi.
            </p>
          </div>

          <div>
            <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#4688BD] mb-4">
              Navigasi
            </p>
            <ul class="space-y-2.5 text-sm font-medium">
              <li>
                <router-link to="/events" class="hover:text-[#4688BD] transition-colors">
                  Jelajahi Event
                </router-link>
              </li>
              <li>
                <a href="#features" class="hover:text-[#4688BD] transition-colors">
                  Fitur Utama
                </a>
              </li>
              <li>
                <a href="#how-it-works" class="hover:text-[#4688BD] transition-colors">
                  Cara Kerja
                </a>
              </li>
              <li>
                <a href="#faq" class="hover:text-[#4688BD] transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#4688BD] mb-4">
              Akun &amp; Akses
            </p>
            <ul class="space-y-2.5 text-sm font-medium">
              <li v-if="!isLoggedIn">
                <router-link to="/login" class="hover:text-[#4688BD] transition-colors">
                  Masuk Akun
                </router-link>
              </li>
              <li v-if="!isLoggedIn">
                <router-link to="/register" class="hover:text-[#4688BD] transition-colors">
                  Daftar Peserta
                </router-link>
              </li>
              <li>
                <router-link to="/my-tickets" class="hover:text-[#4688BD] transition-colors">
                  Tiket Saya
                </router-link>
              </li>
              <li>
                <router-link to="/organizer" class="hover:text-[#4688BD] transition-colors">
                  Dashboard Organizer
                </router-link>
              </li>
            </ul>
          </div>
        </div>

        <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#304B8E]/55">
          <span>© 2026 EventIn. Semua hak dilindungi.</span>
          <span>Explore · Connect · Experience</span>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.landing-page {
  font-family: 'DM Sans', sans-serif;
}

.landing-page .display-font {
  font-family: 'Space Grotesk', sans-serif;
}

.landing-page .editorial-font {
  font-family: 'DM Serif Display', serif;
}

@media (prefers-reduced-motion: reduce) {
  .landing-page *,
  .landing-page *::before,
  .landing-page *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
