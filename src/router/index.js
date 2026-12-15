import { createRouter, createWebHistory } from 'vue-router';
import { authState } from '../stores/auth';
import Login from '../views/Login.vue';
import Register from '../views/Register.vue';
import EventList from '../views/EventList.vue';
import EventDetail from '../views/EventDetail.vue';
import MyTickets from '../views/MyTickets.vue';
import OrganizerDashboard from '../views/OrganizerDashboard.vue';

const routes = [
  { path: '/login', component: Login, meta: { guest: true } },
  { path: '/register', component: Register, meta: { guest: true } },
  { path: '/', component: EventList, meta: { requiresAuth: true } },
  { path: '/event/:slug', component: EventDetail, meta: { requiresAuth: true } },
  { path: '/my-tickets', component: MyTickets, meta: { requiresAuth: true } },
  { path: '/organizer', component: OrganizerDashboard, meta: { requiresAuth: true, role: 'organizer' } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !authState.token) {
    return '/login';
  }
  if (to.meta.guest && authState.token) {
    return '/';
  }
  if (to.meta.role && authState.user?.role !== to.meta.role) {
    return '/';
  }
});

export default router;