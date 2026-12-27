<template>
  <ion-app>
    <ion-router-outlet />
    <StudyFloatingIndicator />

  </ion-app>
</template>

<script setup>
import { IonApp, IonRouterOutlet, useBackButton, useIonRouter } from '@ionic/vue';
import { onMounted, onUnmounted } from 'vue';
import { startStudyRuntime, stopStudyRuntime } from '@/utils/useStudy';
import { startCartRuntime, stopCartRuntime } from '@/utils/useCart';
import { useSyncQueue } from '@/utils/useSyncQueue';
import { AuthService } from '@/services/auth';
import { avisar } from '@/utils/useAvisos';
import { cuidarBarra } from '@/utils/barraEstado';
import StudyFloatingIndicator from '@/components/study/StudyFloatingIndicator.vue';

import { App } from '@capacitor/app';
import { useRoute, useRouter } from 'vue-router';
import { StatusBar } from '@capacitor/status-bar';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { Capacitor } from '@capacitor/core';

if (Capacitor.isNativePlatform()) {
  StatusBar.setOverlaysWebView({ overlay: true });
  // En Android sin muesca env(safe-area-inset-top) vale 0 aunque la barra de estado tape la app: se usa su alto
  // real en dp (el plugin lo devuelve, aunque sus tipos no lo digan) y 24, el habitual, si no lo informa.
  const raiz = document.documentElement;
  if (Capacitor.getPlatform() === 'android' && !parseFloat(getComputedStyle(raiz).getPropertyValue('--ion-safe-area-top'))) {
    raiz.style.setProperty('--ion-safe-area-top', '24px');
    StatusBar.getInfo().then(({ height }) => height > 0 && raiz.style.setProperty('--ion-safe-area-top', `${height}px`)).catch(() => {});
  }
}

const ionRouter = useIonRouter();
const route = useRoute();
const router = useRouter();

// La visibilidad del menú inferior la decide TabsPage a partir de la ruta.

// ÚNICO LUGAR DE CONTROL
useBackButton(10, (processNextHandler) => {
  // Lista de páginas donde el botón DEBE cerrar la app
  const exitPages = ['Welcome', 'Login', 'Home']; 
  
  // Nombre actual (puede venir undefined, así que aseguramos que sea string)
  const currentName = route.name || '';
  const currentPath = route.path;

  // Verificamos si estamos en una página de salida
  if (exitPages.includes(currentName) || currentPath === '/welcome') {
    App.exitApp();
  } 
  else {
    if (ionRouter.canGoBack()) {
      ionRouter.back();
    } else {
      processNextHandler();
    }
  }
});

// Inicializar sincronización automática
useSyncQueue();
onUnmounted(() => { stopStudyRuntime(); stopCartRuntime(); window.removeEventListener('lau-sesion-vencida', alVencerSesion); });

let cerrandoSesion = false;
const alVencerSesion = async () => {
  if (cerrandoSesion || !AuthService.isAuthenticated()) return;
  cerrandoSesion = true;
  const volver = route.fullPath;
  await AuthService.logout();
  await router.replace({ path: '/login', query: volver.startsWith('/tabs') ? { siguiente: volver } : {} });
  avisar('Tu sesión terminó. Volvé a entrar para seguir donde estabas.');
  cerrandoSesion = false;
};

onMounted(() => {
  window.addEventListener('lau-sesion-vencida', alVencerSesion);
  startStudyRuntime();
  startCartRuntime();
  cuidarBarra(router);
  // Si estabas en una mesa de estudio, tu lugar se recupera; quien no usa mesas no descarga nada
  if (localStorage.getItem('lau_mesa')) import('@/utils/mesa/useMesa').then(({ mesas }) => mesas.cargar()).catch(() => {});

  // ✨ NUEVO: CONFIGURACIÓN DEL TECLADO ✨
  if (window.Capacitor?.isNativePlatform()) {
    // Evita que el teclado empuje toda la pantalla hacia arriba
    Keyboard.setResizeMode({ mode: KeyboardResize.Ionic });
    // Opcional: Esto ayuda en iOS a tener una mejor experiencia
    Keyboard.setScroll({ isDisabled: true }); 
  }

  // Escuchar cuando la app se abre desde un enlace externo
    App.addListener('appUrlOpen', (event) => {
        // Ejemplo de event.url: https://lauapp-81f4d.web.app/tabs/post/28
        const urlDomain = 'https://lauapp.es';
        
        if (event.url.includes(urlDomain)) {
            // Extraemos solo la ruta (ej: /tabs/post/28)
            const path = event.url.split(urlDomain).pop();
            
            if (path) {
                // Le decimos a Vue Router que navegue a esa pantalla
                router.push(path);
            }
        }
    });

    // ✨ EL TRUCO NINJA: Escuchar cuando el usuario sale de la app ✨
  App.addListener('appStateChange', async (state) => {
    // Si state.isActive es falso, significa que la app se minimizó o se usó exitApp()
    if (!state.isActive) {
      const pendingId = localStorage.getItem('pending_update_id');
      
      // Si hay una actualización esperando, la aplicamos silenciosamente
      if (pendingId) {
        console.log('Aplicando actualización mientras el usuario no mira...');
        try {
          await CapacitorUpdater.set({ id: pendingId });
          // Borramos el ID para no volver a instalarla
          localStorage.removeItem('pending_update_id'); 
        } catch (e) {
          console.error('Error aplicando update en background', e);
        }
      }
    }
  });
});

</script>
