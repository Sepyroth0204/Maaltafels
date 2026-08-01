import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

/** De tabbladen bovenaan, in deze volgorde. */
export const TABBLADEN = [
  { pad: '/maaltafels', naam: 'Maaltafels', accent: 'maal' },
  { pad: '/frans', naam: 'Franse woordjes', accent: 'frans' },
  { pad: '/dashboard', naam: 'Dashboard', accent: 'neutraal' },
] as const

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // De app begon als losse maaltafeloefening op /, dus dat blijft werken.
    { path: '/', redirect: '/maaltafels' },
    { path: '/maaltafels', name: 'maaltafels', component: HomeView },
    {
      path: '/frans',
      name: 'frans',
      component: () => import('../views/FransView.vue'),
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('../views/DashboardView.vue'),
    },
    { path: '/:pad(.*)*', redirect: '/maaltafels' },
  ],
})

export default router
