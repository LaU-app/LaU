<template>
  <ion-page class="market-ui abrir">
    <ion-header class="ion-no-border"><div class="abrir__cabeza"><h2>{{ step === 2 ? '¡Abriste!' : editMode ? 'Editar tienda' : 'Abrir tienda' }}</h2><button type="button" class="lau-icono" aria-label="Cerrar" @click="step === 2 ? finish() : close()"><ion-icon :icon="cerrarIcono" aria-hidden="true"/></button></div></ion-header>
    <ion-content>
      <!-- El letrero se arma mientras se escribe -->
      <div class="abrir__puesto" :style="{ '--pared': `color-mix(in srgb, ${puesto.color} 26%, #fffdf5)` }">
        <ToldoMercado :color="puesto.color" :n="13"/>
        <button type="button" class="abrir__letrero" :aria-label="logoPreview ? 'Cambiar logo' : 'Subir logo'" :disabled="step === 2" @click="pickLogo"><i/><i/><span><img v-if="logoPreview" :src="logoPreview" alt=""/><PiezaMercado v-else :id="puesto.pieza"/></span><em v-if="step === 1"><ion-icon :icon="cameraOutline" aria-hidden="true"/></em></button>
        <strong :class="{ vacio: !form.name.trim() }">{{ form.name.trim() || 'Tu tienda' }}</strong>
      </div>

      <form v-if="step === 1" id="form-tienda" class="abrir__form" @submit.prevent="save">
        <label class="lau-campo"><span class="lau-campo__rotulo">Nombre</span><input v-model="form.name" class="lau-entrada" required maxlength="80" placeholder="Apuntes Perfectos" :disabled="saving"/></label>
        <div class="lau-campo" role="group" aria-labelledby="que-vende"><span id="que-vende" class="lau-campo__rotulo">¿Qué vendés más?</span>
          <div class="abrir__que"><button v-for="category in categories" :key="category.id" type="button" :aria-pressed="form.category_id === category.id" :disabled="saving" @click="form.category_id = category.id"><PiezaMercado :id="puestoDe(category).pieza"/>{{ category.name }}</button></div></div>
        <label class="lau-campo"><span class="lau-campo__rotulo">Contá qué hacés</span><textarea v-model="form.description" class="lau-entrada" rows="3" maxlength="2000" placeholder="Qué vendés, cómo se pide, cuánto tardás" :disabled="saving"/></label>
        <div class="abrir__redes">
          <label class="lau-campo"><span class="lau-campo__rotulo">Instagram</span><input v-model="form.instagram" class="lau-entrada" maxlength="60" placeholder="@tu_usuario" autocapitalize="off" :disabled="saving"/></label>
          <label class="lau-campo"><span class="lau-campo__rotulo">WhatsApp</span><input v-model="form.whatsapp" class="lau-entrada" maxlength="30" type="tel" placeholder="+503 0000 0000" :disabled="saving"/></label>
        </div>
      </form>
      <div v-else class="abrir__listo"><p>El mostrador está vacío. Poné la primera cosa y ya hay algo que ver.</p></div>
    </ion-content>
    <ion-footer class="ion-no-border"><div class="abrir__pie">
      <p v-if="error" class="lau-error" role="alert">{{ error }}</p>
      <template v-if="step === 1"><button class="lau-boton lau-boton--primario lau-boton--ancho" type="submit" form="form-tienda" :disabled="saving || !valid">{{ saving ? 'Guardando…' : editMode ? 'Guardar cambios' : 'Abrir tienda' }}</button></template>
      <template v-else><button type="button" class="lau-boton lau-boton--primario lau-boton--ancho" @click="publishFirst">Publicar lo primero</button><button type="button" class="lau-boton lau-boton--texto lau-boton--ancho" @click="finish">Después</button></template>
    </div></ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { IonPage, IonHeader, IonContent, IonFooter, IonIcon, modalController } from '@ionic/vue'
import { cameraOutline, close as cerrarIcono } from 'ionicons/icons'
import { openProductForm } from '@/utils/productForm'
import PiezaMercado from './PiezaMercado.vue'
import ToldoMercado from './ToldoMercado.vue'
import { puestoDe } from '@/utils/mercado/piezas'
import { estallar } from '@/utils/particulas'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import { optimizeImageToWebP } from '@/utils/imageOptimizer'
import type { ProductCategory, Store } from '@/types/marketplace'
import '@/theme/marketplace.css'

const props = defineProps<{ store?: Store | null }>()
const editMode = !!props.store

const categories = ref<ProductCategory[]>([])
const step = ref(1)
const saving = ref(false)
const error = ref('')
const logoBlob = ref<Blob | null>(null)
const logoPreview = ref<string | null>(props.store?.logo_url ?? null)

const form = reactive({
  name: props.store?.name ?? '',
  category_id: props.store?.category_id ?? null as number | null,
  description: props.store?.description ?? '',
  instagram: props.store?.instagram ?? '',
  whatsapp: props.store?.whatsapp ?? '',
})

const puesto = computed(() => puestoDe(categories.value.find(c => c.id === form.category_id)))
const valid = computed(() => form.name.trim().length > 1 && !!form.category_id)

function pickLogo() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    try {
      const blob = await optimizeImageToWebP(file, 512)
      if (logoPreview.value?.startsWith('blob:')) URL.revokeObjectURL(logoPreview.value)
      logoBlob.value = blob
      logoPreview.value = URL.createObjectURL(blob)
    } catch { error.value = 'No pudimos procesar esa imagen.' }
  }
  input.click()
}

const close = () => { if (!saving.value) void modalController.dismiss() }
const finish = () => modalController.dismiss({ saved: true })

async function save() {
  if (saving.value || !valid.value) return
  saving.value = true
  error.value = ''

  try {
    const fields: Record<string, string> = {
      name: form.name.trim(),
      category_id: String(form.category_id),
      description: form.description.trim(),
      instagram: form.instagram.trim(),
      whatsapp: form.whatsapp.trim(),
    }

    let payload: FormData | Record<string, unknown> = fields
    if (logoBlob.value) {
      const data = new FormData()
      Object.entries(fields).forEach(([key, value]) => data.append(key, value))
      data.append('logo', logoBlob.value, 'logo.webp')
      payload = data
    }

    if (editMode) {
      await marketplaceService.updateStore(payload)
      await modalController.dismiss({ saved: true })
    } else {
      await marketplaceService.createStore(payload)
      step.value = 2
      estallar({ x: window.innerWidth / 2, y: window.innerHeight * 0.4 } as never, { stickers: ['estrella', 'corazon', 'rayo', 'flor'] as never[], cantidad: 30 })
    }
  } catch (e) {
    error.value = marketplaceError(e, 'No pudimos guardar tu tienda.')
  } finally {
    saving.value = false
  }
}

async function publishFirst() {
  await openProductForm()
  await modalController.dismiss({ saved: true })
}

onMounted(async () => {
  try { categories.value = await marketplaceService.categories() } catch { /* se reintenta al reabrir */ }
})
</script>

<style scoped>
.abrir ion-content { --background: var(--lau-superficie); --padding-bottom: 0; }
.abrir__cabeza { display: flex; align-items: center; padding: 12px 10px 10px 20px; background: var(--lau-superficie); } .abrir__cabeza h2 { flex: 1; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.625rem; letter-spacing: 0; }
.abrir__puesto { position: relative; display: flex; align-items: flex-end; min-height: 176px; padding: 0 20px 18px 154px; background: var(--pared); color: #172033; border-bottom: 14px solid #d99a3d; transition: background-color 360ms ease; }
.abrir__puesto .toldo { position: absolute; inset: 0 0 auto; }
.abrir__puesto strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.625rem; line-height: 1.08; overflow-wrap: anywhere; } .abrir__puesto .vacio { opacity: 0.66; }
.abrir__letrero { position: absolute; left: 30px; top: 0; z-index: 2; padding: 64px 0 0; border: 0; background: none; cursor: pointer; } .abrir__letrero i { position: absolute; top: 48px; width: 2px; height: 20px; background: #5b5470; } .abrir__letrero i:nth-child(1) { left: 18px; } .abrir__letrero i:nth-child(2) { right: 18px; }
.abrir__letrero span { display: grid; place-items: center; width: 92px; height: 92px; border: 5px solid #fff; border-radius: 24px; background: #fff; box-shadow: 0 8px 16px -4px rgba(11, 6, 28, 0.36); overflow: hidden; } .abrir__letrero img { width: 100%; height: 100%; border-radius: 18px; object-fit: cover; } .abrir__letrero .pieza-mercado { width: 80%; }
.abrir__letrero em { position: absolute; right: -10px; bottom: -8px; display: grid; place-items: center; width: 38px; height: 38px; border: 3px solid #fff; border-radius: 50%; background: var(--lau-marca); color: #fff; font-size: 1.125rem; }
.abrir__form { display: grid; gap: 18px; padding: 24px 20px; } .abrir__form textarea { resize: vertical; }
.abrir__que { display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 6px; } .abrir__que button { display: grid; justify-items: center; gap: 5px; min-height: 84px; padding: 10px 4px 9px; border: 0; border-radius: 20px; background: var(--lau-superficie-2); color: var(--lau-tinta); font-weight: 600; font-size: 0.9375rem; line-height: 1.15; cursor: pointer; } .abrir__que .pieza-mercado { width: 42px; transition: scale 320ms var(--lau-asiento); }
.abrir__que button[aria-pressed='true'] { background: var(--lau-marca); color: #fff; } .abrir__que button[aria-pressed='true'] .pieza-mercado { scale: 1.2; }
.abrir__redes { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.abrir__listo { padding: 28px 24px; font-size: 1.125rem; line-height: 1.45; text-align: center; } .abrir__listo p { margin: 0; }
.abrir__pie { display: grid; gap: 6px; padding: 12px 20px calc(14px + var(--ion-safe-area-bottom, 0px)); border-top: 1px solid var(--lau-linea); background: var(--lau-superficie); } .abrir__pie .lau-boton--primario { min-height: 54px; } .abrir__pie .lau-error { margin: 0 0 4px; }
</style>
