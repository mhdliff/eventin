import { createRouter, createWebHistory } from 'vue-router';
import { authState, initAuth } from '../stores/auth';
import LandingPage from '../views/LandingPage.vue';
import Login from '../views/Login.vue';
import Register from '../views/Register.vue';
import EventList from '../views/EventList.vue';
import EventDetail from '../views/EventDetail.vue';
import MyTickets from '../views/MyTickets.vue';
import OrganizerDashboard from '../views/OrganizerDashboard.vue';

const routes = [
  { path: '/', component: LandingPage },
  { path: '/login', component: Login, meta: { guest: true } },
  { path: '/register', component: Register, meta: { guest: true } },
  { path: '/events', component: EventList },
  { path: '/event/:slug', component: EventDetail },
  { path: '/events/:slug', redirect: (to) => `/event/${to.params.slug}` },
  { path: '/my-tickets', component: MyTickets, meta: { requiresAuth: true } },
  { path: '/organizer', component: OrganizerDashboard, meta: { requiresAuth: true, role: 'organizer' } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' };
    }
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  await initAuth();

  if (to.meta.requiresAuth && !authState.session) {
    return '/login';
  }
  if (to.meta.guest && authState.session) {
    return authState.user?.role === 'organizer' ? '/organizer' : '/events';
  }
  if (to.meta.role && authState.user?.role !== to.meta.role) {
    return '/events';
  }
});

export default router;
