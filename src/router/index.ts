import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '@/views/auth/Login.vue'
import LoginFirebaseView from '@/views/auth/LoginFirebaseView.vue'
import DashboardMainView from '@/views/dashboard/DashboardMainView.vue'
import LoginSocialView from '@/views/auth/LoginSocialView.vue'
import LoginAws from '@/views/auth/LoginAws.vue'
import NotFound from '@/views/pages/NotFound.vue'
import RegisterView from '@/views/auth/RegisterView.vue'
import AuthRepository from '@/repositories/AuthRepository'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
    {
      path: '/register',
      name: 'register',
      component: () => RegisterView,
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/login',
      name: 'login',
      component: () => LoginView,
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/login-firebase',
      name: 'login-firebase',
      component: () => LoginFirebaseView,
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/login-social',
      name: 'login-social',
      component: () => LoginSocialView,
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => DashboardMainView,
      meta: {
        requireAuth: true
      }
    },
    {
      path: '/login-aws',
      name: 'login-aws',
      component: () => LoginAws,
      meta: {
        requireAuth: false
      }
    }
  ]
})
router.beforeEach((to, from, next) => {
  const auth = AuthRepository.isAuthenticated()
  const needAuth = to.meta.requireAuth

  if (needAuth && !auth) {
    next('/login')
  } else {
    next()
  }
})

export default router
