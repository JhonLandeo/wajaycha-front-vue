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
      /*
       * Un solo padre con tres hijos: las pestañas viven en el padre y cada
       * pantalla conserva su URL. El breadcrumb sale de la cadena de rutas
       * activas, asi que el padre aporta "Compras" y el hijo su propio nombre.
       */
      path: '/shopping',
      component: () => import('@/views/shopping/ShoppingShell.vue'),
      meta: {
        requireAuth: true,
        breadcrumb: 'Compras'
      },
      children: [
        {
          path: '',
          name: 'shopping',
          component: () => import('@/views/shopping/ShoppingPlanView.vue')
        },
        {
          path: 'today',
          name: 'shopping-today',
          component: () => import('@/views/shopping/TodayView.vue'),
          meta: { breadcrumb: 'Hoy' }
        },
        {
          path: 'menu',
          name: 'shopping-menu',
          component: () => import('@/views/shopping/MenuView.vue'),
          meta: { breadcrumb: 'Menú' }
        },
        {
          path: 'menu/list',
          name: 'shopping-menu-list',
          component: () => import('@/views/shopping/MenuShoppingView.vue'),
          meta: { breadcrumb: 'Compra' }
        },
        {
          path: 'pantry',
          name: 'shopping-pantry',
          component: () => import('@/views/shopping/PantryView.vue'),
          meta: { breadcrumb: 'Despensa' }
        },
        {
          path: 'habits',
          name: 'shopping-habits',
          component: () => import('@/views/shopping/HabitsView.vue'),
          meta: { breadcrumb: 'Hábitos' }
        },
        {
          path: 'recipes',
          name: 'shopping-recipes',
          component: () => import('@/views/shopping/RecipesView.vue'),
          meta: { breadcrumb: 'Recetas' }
        }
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
