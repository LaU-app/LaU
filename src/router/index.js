import { createRouter, createWebHistory } from "@ionic/vue-router";
import TabsPage from "../views/TabsPage.vue";
import { AuthService } from "@/services/auth";
import { AdminService } from "@/services/adminService";

const tipoDeEditor = (tipo) => (["foto", "musica", "archivo", "encuesta"].includes(tipo) ? tipo : "texto");

const routes = [
  {
    path: "/",
    redirect: () => {
      return AuthService.isAuthenticated() ? "/tabs/tab1" : "/welcome";
    },
  },
  {
    path: "/welcome",
    name: "Welcome",
    component: () => import("@/views/WelcomeView.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: "/recuperar",
    name: "Recuperar",
    component: () => import("@/views/RecuperarView.vue"),
  },
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/LoginView.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: "/university-select",
    name: "UniversitySelect",
    component: () => import("@/views/UniversitySelectView.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: "/register",
    name: "Register",
    component: () => import("@/views/RegisterView.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: '/verify-email',
    name: 'VerifyEmail',
    component: () => import('@/views/VerifyEmailView.vue'),
  },
  // Página pública para comercios: cómo vender en LaU Marketplace como comercio verificado.
  {
    path: "/empresas",
    name: "BusinessLanding",
    component: () => import("@/views/BusinessLandingView.vue"),
  },
  // Rutas antiguas: ahora viven dentro de /tabs (con el menú inferior visible).
  // Se redirigen para que enlaces, notificaciones push y pantallas que aún las usan sigan funcionando.
  { path: "/users", redirect: "/tabs/users" },
  { path: "/notifications", redirect: "/tabs/notifications" },
  { path: "/study", redirect: "/tabs/study" },
  { path: "/tasks", redirect: "/tabs/tasks" },
  { path: "/tasks/:id", redirect: (to) => ({ path: `/tabs/tasks/${to.params.id}` }) },
  { path: "/settings", redirect: "/tabs/ajustes" },
  { path: "/notification-settings", redirect: "/tabs/ajustes" },
  { path: "/chat/:id", redirect: (to) => ({ path: `/tabs/chat/${to.params.id}`, query: to.query }) },
  // Crear se abre sobre la pantalla actual (?crear=…): el historial y "atrás" lo cierran.
  { path: "/create-post/:tipo?", redirect: (to) => ({ path: "/tabs/tab1", query: { crear: tipoDeEditor(to.params.tipo) } }) },
  { path: "/create-poll", redirect: { path: "/tabs/tab1", query: { crear: "encuesta" } } },
  {
    path: "/marketplace/:pathMatch(.*)*",
    redirect: (to) => {
      const rest = [].concat(to.params.pathMatch || []).join("/");
      return { path: rest ? `/tabs/marketplace/${rest}` : "/tabs/marketplace" };
    },
  },
  {
    path: "/tabs/",
    component: TabsPage,
    children: [
      {
        path: "",
        redirect: "/tabs/tab1",
      },
      {
        path: "tab1",
        name: "Home",
        component: () => import("@/views/HomeView.vue"),
      },
      {
        path: "post/:id",
        name: "PostDetail",
        component: () => import("@/views/PostDetailView.vue"),
      },
      { path: "create-post/:tipo?", redirect: (to) => ({ path: "/tabs/tab1", query: { crear: tipoDeEditor(to.params.tipo) } }) },
      {
        name: "Perfil",
        path: "perfil/:username?",
        component: () => import("@/views/PerfilView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "chat",
        name: "ChatList",
        component: () => import("@/views/ChatList.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "chat/:id",
        name: "ChatDetail",
        component: () => import("@/views/ChatDetail.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "ajustes",
        name: "Ajustes",
        component: () => import("@/views/AjusteView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "users",
        name: "Users",
        component: () => import("@/views/UsersView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "notifications",
        name: "Notifications",
        component: () => import("@/views/NotificationsView.vue"),
        meta: { requiresAuth: true },
      },
       
      // ✨ RUTAS DE ESTUDIO Y TAREAS (Ahora son hijas de TabsPage) ✨
      {
        path: "study",
        name: "Study",
        component: () => import("@/views/StudyView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "study/mesa/:codigo",
        name: "Mesa",
        component: () => import("@/views/MesaView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "tasks",
        name: "Tasks",
        component: () => import("@/views/TasksView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "tasks/:id",
        name: "TaskDetail",
        component: () => import("@/views/TaskDetailView.vue"),
        meta: { requiresAuth: true },
      },

      // ✨ RUTAS DE MARKETPLACE (Ahora son hijas de TabsPage) ✨
      {
        path: "marketplace",
        name: "Marketplace",
        component: () => import("@/views/MarketplaceView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "marketplace/product/:id",
        name: "MarketplaceProduct",
        component: () => import("@/views/MarketplaceProductView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "marketplace/cart",
        name: "MarketplaceCart",
        component: () => import("@/views/MarketplaceCartView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "marketplace/orders",
        name: "MarketplaceOrders",
        component: () => import("@/views/MarketplaceOrdersView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "marketplace/dashboard",
        name: "MarketplaceDashboard",
        component: () => import("@/views/MarketplaceDashboardView.vue"),
        meta: { requiresAuth: true },
      },
      {
        // Enlaces antiguos: la búsqueda inteligente ahora vive en el buscador del Marketplace (?q=)
        path: "marketplace/compra-inteligente",
        redirect: (to) => ({ path: "/tabs/marketplace", query: to.query.q ? { q: to.query.q } : {} }),
      },
      {
        // Lo guardado con el corazón, en la cuenta
        path: "marketplace/favoritos",
        name: "MarketplaceFavorites",
        component: () => import("@/views/MarketplaceFavoritesView.vue"),
        meta: { requiresAuth: true },
      },
      {
        // Mapa 3D de los campus: dónde se vende y se entrega, ferias y "¿dónde estoy?" (GPS)
        path: "marketplace/mapa",
        name: "MarketplaceCampusMap",
        component: () => import("@/views/MarketplaceCampusMapView.vue"),
        meta: { requiresAuth: true },
      },
      {
        // Comercio verificado: solicitud legal y conexión con PayPal
        path: "marketplace/empresa",
        name: "MarketplaceMerchant",
        component: () => import("@/views/MarketplaceMerchantView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "marketplace/store/:slug",
        name: "MarketplaceStore",
        component: () => import("@/views/MarketplaceStoreView.vue"),
        meta: { requiresAuth: true },
      },
    ],
  },
  // Rutas que cubren pantalla completa sin menús
  {
    // Agente de compras: chat con historial (también se abre desde la búsqueda inteligente)
    path: "/asistente/:id?",
    name: "MarketplaceAgent",
    component: () => import("@/views/MarketplaceAgentView.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/auth/callback",
    name: "AuthCallback",
    component: () => import("@/views/AuthCallback.vue"),
  },
  // Panel del equipo de LaU (superusuarios): revisión de comercios. Sesión propia, separada de la del estudiante.
  {
    path: "/equipo",
    redirect: "/equipo/comercios",
  },
  {
    path: "/equipo/login",
    name: "AdminLogin",
    component: () => import("@/views/admin/AdminLoginView.vue"),
  },
  {
    path: "/equipo/comercios",
    name: "AdminMerchants",
    component: () => import("@/views/admin/AdminMerchantsView.vue"),
    meta: { requiresAdmin: true },
  },
  {
    path: "/equipo/comercios/:id",
    name: "AdminMerchant",
    component: () => import("@/views/admin/AdminMerchantView.vue"),
    meta: { requiresAdmin: true },
  },
  {
    path: "/equipo/campus",
    name: "AdminCampuses",
    component: () => import("@/views/admin/AdminCampusesView.vue"),
    meta: { requiresAdmin: true },
  },
  {
    path: "/equipo/ferias",
    name: "AdminFerias",
    component: () => import("@/views/admin/AdminFeriasView.vue"),
    meta: { requiresAdmin: true },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Listener para manejar navegación desde notificaciones push
window.addEventListener("pushNotificationAction", (event) => {
  const { type, postId, userId, notificationId, chatUserId, mesa } = event.detail;

  if (["like", "comment", "mention", "reply_comment", "utilidad"].includes(type)) {
    if (postId) {
      router.push(`/tabs/post/${postId}`);
    } else {
      router.push("/notifications");
    }
  } else if (type === "mesa" && mesa) {
    router.push(`/tabs/study/mesa/${mesa}`);
  } else if (type === "follow") {
    router.push("/notifications");
  } else if (type === "message" || type === "chat") {
    if (chatUserId) {
      router.push(`/tabs/chat/${chatUserId}`);
    } else {
      router.push("/tabs/chat");
    }
  } else {
    router.push("/notifications");
  }
});

// Navigation Guard
router.beforeEach(async (to, from, next) => {
  const isAuthenticated = AuthService.isAuthenticated();

  if (to.meta.requiresAdmin) {
    next(AdminService.isAuthenticated() ? undefined : { path: "/equipo/login", query: { next: to.fullPath } });
    return;
  }

  if (to.meta.requiresAuth) {
    if (!isAuthenticated) {
      // Después de entrar se vuelve a la pantalla que se quería abrir
      next(to.path === "/tabs/tab1" ? "/welcome" : { path: "/login", query: { siguiente: to.fullPath } });
      return;
    }
    next();
  } else if (to.meta.requiresGuest && isAuthenticated) {
    const vieneDeRegistro = localStorage.getItem("flujo_registro_social") === "true";
    if (to.path === "/register" && vieneDeRegistro) {
      next(); 
    } else {
      next("/tabs/tab1"); 
    }
  } else {
    next();
  }
});

export default router;