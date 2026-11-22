import { createRouter, createWebHistory } from 'vue-router'
import LoginApp from '@/views/auth/LoginApp.vue'
import NotFound from '@/views/pages/NotFound.vue'
import AuthRepository from '@/repositories/AuthRepository'


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/dashboard' },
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
      component: LoginApp,
      meta: {
        requireAuth: false
      }
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/dashboard/DashboardMainView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Dashboard'
      }
    },
    {
      path: '/pareto',
      name: 'pareto',
      component: () => import('@/views/pareto/ParetoClassificationView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Pareto'
      }
    },
    {
      /*
       * Pantalla propia y no un modal: adentro hay listas largas que se
       * recorren, y en un telefono la banda es el unico lugar donde se puede
       * mover una categoria de banda —arrastrar es imposible con una sola
       * columna—. El periodo viaja en la query para que "volver" devuelva al
       * mes que el usuario estaba mirando.
       */
      path: '/pareto/:id',
      name: 'pareto-band',
      component: () => import('@/views/pareto/ParetoBandView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Banda'
      }
    },
    {
      path: '/income',
      name: 'income',
      component: () => import('@/views/income/IncomeSourcesView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Ingreso'
      }
    },
    {
      path: '/recurring',
      name: 'recurring',
      component: () => import('@/views/recurring/RecurringChargesView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Recurrentes'
      }
    },
    {
      path: '/category',
      name: 'category',
      component: () => import('@/views/category/CategoryView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Categoría'
      }
    },
    {
      /*
       * Pantalla propia y no un modal: tiene pestañas y una tabla paginada
       * adentro. Eso no entra en un diálogo de 360 px, y además es contenido
       * que el usuario explora — merece una URL a la que volver.
       */
      path: '/category/:id/rules',
      name: 'category-rules',
      component: () => import('@/views/category/CategoryRulesView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Reglas'
      }
    },
    {
      path: '/transaction',
      name: 'transaction',
      component: () => import('@/views/transaction/TransactionView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Movimientos'
      }
    },
    {
      path: '/import',
      name: 'import',
      component: () => import('@/views/import/ImportTransactionView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Importaciones'
      }
    },
    {
      path: '/telegram',
      name: 'telegram',
      component: () => import('@/views/channel/TelegramLinkView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Telegram'
      }
    },
    {
      path: '/shopping',
      component: () => import('@/views/shopping/ShoppingShell.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Alimentación'
      },
      children: [
        {
          path: '',
          name: 'shopping',
          component: () => import('@/views/shopping/FoodHomeView.vue')
        },
        {
          path: 'plan',
          redirect: (to) => ({ name: 'shopping-compra', query: { ...to.query, sources: 'habits' } })
        },
        {
          path: 'today',
          name: 'shopping-today',
          component: () => import('@/views/shopping/TodayView.vue'),
          meta: { breadcrumb: 'Hoy' }
        },
        {
          path: 'compra',
          name: 'shopping-compra',
          component: () => import('@/views/shopping/ShoppingCompraView.vue'),
          meta: { breadcrumb: 'Compra' }
        },
        {
          path: 'menu',
          component: () => import('@/views/shopping/ShoppingMenuShell.vue'),
          meta: { breadcrumb: 'Menú' },
          children: [
            {
              path: '',
              name: 'shopping-menu',
              component: () => import('@/views/shopping/MenuView.vue')
            },
            {
              path: 'list',
              redirect: (to) => ({ name: 'shopping-compra', query: { ...to.query, sources: 'menu' } })
            }
          ]
        },
        {
          path: 'despensa',
          component: () => import('@/views/shopping/ShoppingPantryShell.vue'),
          meta: { breadcrumb: 'Despensa' },
          children: [
            {
              path: '',
              name: 'shopping-pantry',
              component: () => import('@/views/shopping/PantryView.vue')
            },
            { path: 'habitos', redirect: { name: 'shopping-habits' } }
          ]
        },
        {
          path: 'habitos',
          name: 'shopping-habits',
          component: () => import('@/views/shopping/HabitsView.vue'),
          meta: { breadcrumb: 'Hábitos' }
        },
        {
          path: 'recetario',
          name: 'shopping-recipes',
          component: () => import('@/views/shopping/RecipesView.vue'),
          meta: { breadcrumb: 'Recetario' }
        },
        { path: 'pantry', redirect: { name: 'shopping-pantry' } },
        { path: 'habits', redirect: { name: 'shopping-habits' } },
        { path: 'recipes', redirect: { name: 'shopping-recipes' } }
      ]
    },
    {
      path: '/duplicates',
      name: 'duplicates',
      component: () => import('@/views/reconciliation/ReconciliationView.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Duplicados'
      }
    }
  ]
})
router.beforeEach((to, from, next) => {
  const isAuthenticated = AuthRepository.isAuthenticated()
  const needAuth = to.meta.requireAuth

  if (needAuth && !isAuthenticated) {
    next('/login')
  } else if (isAuthenticated && (to.name === 'login' || to.name === 'register')) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router
