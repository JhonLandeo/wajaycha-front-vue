import { createRouter, createWebHistory } from 'vue-router'
import LoginFirebaseView from '@/views/auth/LoginFirebaseView.vue'
import LoginSocialView from '@/views/auth/LoginSocialView.vue'
import LoginAws from '@/views/auth/LoginAws.vue'
import NotFound from '@/views/pages/NotFound.vue'
import AuthRepository from '@/repositories/AuthRepository'


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginApp.vue'),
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
      path: '/login-aws',
      name: 'login-aws',
      component: () => LoginAws,
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/dashboard/DashboardMainView.vue'),
      meta: {
        requireAuth: true
      }
    },
    {
      path: '/pareto',
      name: 'pareto',
      component: () => import('@/views/pareto/ParetoClassificationView.vue'),
      meta: {
        requireAuth: true
      }
    },
    {
      path: '/sub-category',
      name: 'sub-category',
      component: () => import('@/views/category/CategoryView.vue'),
      meta: {
        requireAuth: true
      }
    },
    {
      path: '/transaction',
      name: 'transaction',
      component: () => import('@/views/transaction/TransactionView.vue'),
      meta: {
        requireAuth: true
      }
    },
    {
      path: '/import',
      name: 'import',
      component: () => import('@/views/import/ImportTransactionView.vue'),
      meta: {
        requireAuth: true
      }
    }
  ]
})
router.beforeEach((to, from, next) => {
  console.log('to:', to)
  console.log('from:', from)
  console.log('next:', next)
  const isAuthenticated = AuthRepository.isAuthenticated()
  const needAuth = to.meta.requireAuth

  console.log('isAuthenticated:', isAuthenticated)
  console.log('needAuth:', needAuth)

  if (needAuth && !isAuthenticated) {
    next('/login')
  } else if (isAuthenticated && (to.name === 'login' || to.name === 'register')) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router
