import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '@/views/auth/Login.vue'
import LoginFirebaseView from '@/views/auth/LoginFirebaseView.vue'
import DashboardMainView from '@/views/dashboard/DashboardMainView.vue'
import LoginSocialView from '@/views/auth/LoginSocialView.vue'
import LoginAws from '@/views/auth/LoginAws.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => LoginView
    },
    {
      path: '/login-firebase',
      name: 'login-firebase',
      component: () => LoginFirebaseView
    },
    {
      path: '/login-social',
      name: 'login-social',
      component: () => LoginSocialView
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => DashboardMainView
    },
    {
      path: '/login-aws',
      name: 'login-aws',
      component: () => LoginAws
    }
  ]
})

export default router
