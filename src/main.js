import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import { IonicVue, createAnimation } from "@ionic/vue";
import { addIcons } from "ionicons";
import { chevronDownCircleOutline } from "ionicons/icons";
import { CapacitorUpdater } from '@capgo/capacitor-updater';

addIcons({ 'chevron-down-circle-outline': chevronDownCircleOutline });

/* CSS de Ionic */
import "@ionic/vue/css/core.css";
import "@ionic/vue/css/normalize.css";
import "@ionic/vue/css/structure.css";
import "@ionic/vue/css/typography.css";
import "@ionic/vue/css/padding.css";
import "@ionic/vue/css/float-elements.css";
import "@ionic/vue/css/text-alignment.css";
import "@ionic/vue/css/text-transformation.css";
import "@ionic/vue/css/flex-utils.css";
import "@ionic/vue/css/display.css";

/* Tailwind primero: los tokens y las piezas de LaU tienen la última palabra */
import "./theme/variables.css";
import "./theme/input-override.css";
import "./theme/tokens.css";
import "./theme/base.css";

import "./services/tiempoReal"; // define window.Echo sin conectar todavía
import { iniciarTema } from "./utils/useTema";
import { asoma, transicionPagina } from "./utils/movimiento";
import { marca } from "./utils/escenas";

iniciarTema();

const app = createApp(App).use(IonicVue, { navAnimation: transicionPagina(createAnimation) }).use(router).directive("asoma", asoma).directive("marca", marca);
CapacitorUpdater.notifyAppReady();

router.isReady().then(() => {
  app.mount("#app");
});
