<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api/axios';
import { saveAuth } from '../stores/auth';

const router = useRouter();
const form = reactive({ name: '', email: '', password: '' });
const errors = ref({});
const generalError = ref('');
const loading = ref(false);

const handleSubmit = async () => {
  errors.value = {};
  generalError.value = '';
  loading.value = true;
  try {
    const { data } = await api.post('/auth/register', form);
    saveAuth(data.token, data.user);
    router.push('/');
  } catch (err) {
    if (err.response?.data?.errors) {
      errors.value = err.response.data.errors;
    } else {
      generalError.value = err.response?.data?.message || 'Registration failed.';
    }
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-4 bg-slate-50">
    <div class="w-full max-w-md bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
      <h1 class="text-2xl font-bold text-slate-900">Create Account</h1>
      <p class="text-sm text-slate-500 mt-1">Register as a participant on EventIn.</p>

      <div
        v-if="generalError"
        class="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
      >
        {{ generalError }}
      </div>

      <form @submit.prevent="handleSubmit" class="mt-5 space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
          <input
            v-model="form.name"
            type="text"
            required
            class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
          />
          <p v-if="errors.name" class="text-xs text-red-600 mt-1">{{ errors.name[0] }}</p>
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
          <input
            v-model="form.email"
            type="email"
            required
            class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
          />
          <p v-if="errors.email" class="text-xs text-red-600 mt-1">{{ errors.email[0] }}</p>
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">
            Password (min 8 chars)
          </label>
          <input
            v-model="form.password"
            type="password"
            required
            minlength="8"
            class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
          />
          <p v-if="errors.password" class="text-xs text-red-600 mt-1">{{ errors.password[0] }}</p>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium text-sm transition"
        >
          {{ loading ? 'Creating account...' : 'Register' }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        Already have an account?
        <router-link to="/login" class="text-emerald-600 font-semibold hover:underline">
          Sign In
        </router-link>
      </p>
    </div>
  </div>
</template>