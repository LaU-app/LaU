<template>
  <ion-page ref="pageRef" class="market-ui product-sheet">
    <!-- Encabezado fijo: título, paso actual y cierre -->
    <ion-header class="ion-no-border">
      <div class="sheet-head">
        <div class="sheet-title">
          <h2 id="product-form-title" ref="titleRef" tabindex="-1">{{ editMode ? 'Editar producto' : '¿Qué vas a vender?' }}</h2>
        </div>
        <button type="button" class="sheet-close" aria-label="Cerrar formulario" :disabled="saving" @click="close">
          <ion-icon :icon="closeOutline" aria-hidden="true"/>
        </button>
      </div>
      <ol class="sheet-steps" aria-label="Pasos">
        <li>
          <button type="button" :class="{ active: step === 1, done: step > 1 }" :aria-current="step === 1 ? 'step' : undefined" :disabled="saving" @click="goTo(1)">
            <span class="step-dot">1</span>Fotos y datos
          </button>
        </li>
        <li>
          <button type="button" :class="{ active: step === 2 }" :aria-current="step === 2 ? 'step' : undefined" :disabled="saving || !step1Valid" @click="goTo(2)">
            <span class="step-dot">2</span>Detalles y entrega
          </button>
        </li>
      </ol>
    </ion-header>

    <ion-content ref="contentRef">
      <!-- Sin botones submit dentro: Enter no publica; solo el botón "Publicar" envía -->
      <form class="sheet-form" novalidate @submit.prevent>
        <VistaPrevia :foto="photos[0]?.preview ?? null" :nombre="form.name" :precio="Number(form.price) || 0" :lugar="form.delivery_point" :categoria="categories.find(c => c.id === form.category_id) ?? null"/>

        <section v-show="step === 1" class="sheet-step" aria-labelledby="step-1-title">
          <h3 id="step-1-title" ref="step1Ref" class="sr-only" tabindex="-1">Paso 1 de 2: fotos y datos principales</h3>

          <div class="sheet-field">
            <span class="sheet-label">Fotos <em aria-hidden="true">*</em></span>
            <ImagePickerGrid ref="picker" :initial="initialPhotos" :disabled="saving" @change="photos = $event"/>
          </div>

          <label class="sheet-field">
            <span class="sheet-label">Título <em aria-hidden="true">*</em></span>
            <input v-model="form.name" maxlength="120" placeholder="Ej. Calculadora TI-Nspire CX II" autocomplete="off" enterkeyhint="next" aria-required="true" :disabled="saving"/>
          </label>

          <div class="sheet-row">
            <label class="sheet-field">
              <span class="sheet-label">Precio <em aria-hidden="true">*</em></span>
              <span class="price-input"><b aria-hidden="true">$</b><input v-model="form.price" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00" aria-required="true" aria-label="Precio en dólares" :disabled="saving"/></span>
            </label>
            <label class="sheet-field">
              <span class="sheet-label">Estado</span>
              <select v-model="form.condition" :disabled="saving">
                <option value="">Sin especificar</option>
                <option value="nuevo">Nuevo</option>
                <option value="como_nuevo">Como nuevo</option>
                <option value="buen_estado">Buen estado</option>
                <option value="aceptable">Con uso</option>
              </select>
            </label>
          </div>

          <div class="sheet-field" role="group" aria-labelledby="category-label">
            <span id="category-label" class="sheet-label">Categoría <em aria-hidden="true">*</em></span>
            <div class="category-chips">
              <button v-for="category in categories" :key="category.id" type="button" :aria-pressed="form.category_id === category.id" :class="{ selected: form.category_id === category.id }" :disabled="saving" @click="form.category_id = category.id">
                <PiezaMercado :id="puestoDe(category).pieza"/>{{ category.name }}
              </button>
            </div>
            <p v-if="categoriesError" class="sheet-inline-error">No pudimos cargar las categorías. <button type="button" class="study-link" @click="loadCategories">Reintentar</button></p>
          </div>
        </section>

        <section v-show="step === 2" class="sheet-step" aria-labelledby="step-2-title">
          <h3 id="step-2-title" ref="step2Ref" class="sr-only" tabindex="-1">Paso 2 de 2: detalles, entrega y publicación</h3>

          <label class="sheet-field">
            <span class="sheet-label">Descripción <small>{{ form.description.length }} / 400</small></span>
            <textarea v-model="form.description" rows="3" maxlength="400" placeholder="Estado, detalles, por qué lo vendés…" :disabled="saving"/>
          </label>

          <!-- En LaU todo se entrega dentro de un campus -->
          <div class="sheet-field">
            <label class="sheet-label" for="delivery-campus">Campus de entrega</label>
            <select id="delivery-campus" v-model.number="campusId" class="campus-select" :disabled="saving || !campuses.length">
              <option v-if="!campuses.length" :value="campusId">{{ campusesError ? 'No pudimos cargar los campus' : 'Cargando campus…' }}</option>
              <option v-else-if="campusId === null" :value="null" disabled>Elegí el campus</option>
              <option v-for="c in campuses" :key="c.id" :value="c.id">{{ c.nombre }}{{ c.id === myCampusId ? ' (tu campus)' : '' }}</option>
            </select>
            <small class="campus-hint">Las entregas son siempre adentro del campus.</small>
          </div>

          <div class="sheet-field">
            <label class="sheet-label" for="delivery-point">Punto de entrega</label>
            <input id="delivery-point" v-model="form.delivery_point" maxlength="120" placeholder="¿Dónde lo entregás?" autocomplete="off" enterkeyhint="done" :disabled="saving"/>
            <div class="quick-chips" role="group" aria-label="Lugares frecuentes">
              <button v-for="place in quickPlaces" :key="place" type="button" :aria-pressed="form.delivery_point === place" :class="{ selected: form.delivery_point === place }" :disabled="saving" @click="form.delivery_point = form.delivery_point === place ? '' : place">{{ place }}</button>
            </div>
            <!-- Punto exacto dentro del campus (opcional) -->
            <DeliveryPointPicker v-model="deliveryPin" :campus="selectedCampus" :disabled="saving"/>
          </div>

          <div class="sheet-field stock-field">
            <div>
              <span id="stock-label" class="sheet-label">¿Cuántas tenés?</span>
            </div>
            <div class="stock-stepper" role="group" aria-labelledby="stock-label">
              <button type="button" :disabled="saving || form.stock <= minimo" aria-label="Quitar una unidad" @click="form.stock--">−</button>
              <output aria-live="polite">{{ form.stock }}</output>
              <button type="button" :disabled="saving || form.stock >= 100" aria-label="Añadir una unidad" @click="form.stock++">+</button>
            </div>
          </div>

        </section>
      </form>
    </ion-content>

    <!-- Pie fijo: errores junto a la acción y botón principal siempre visible -->
    <ion-footer class="ion-no-border">
      <div class="sheet-foot">
        <p v-if="error" class="sheet-error" role="alert"><ion-icon :icon="alertCircleOutline" aria-hidden="true"/>{{ error }}</p>
        <p v-else-if="missing" class="publish-hint" aria-live="polite"><ion-icon :icon="alertCircleOutline" aria-hidden="true"/>{{ missing }}</p>
        <div class="sheet-actions">
          <button v-if="step === 2" type="button" class="sheet-back" :disabled="saving" @click="goTo(1)">
            <ion-icon :icon="arrowBackOutline" aria-hidden="true"/>Atrás
          </button>
          <button v-if="step === 1" type="button" class="study-button" :disabled="!step1Valid" @click="goTo(2)">
            Continuar<ion-icon :icon="arrowForwardOutline" aria-hidden="true"/>
          </button>
          <button v-else type="button" class="study-button" :disabled="saving || !valid" :aria-busy="saving" @click="submit">
            <ion-spinner v-if="saving" name="crescent" aria-hidden="true"/>
            {{ saving ? progress : (editMode ? 'Guardar cambios' : 'Publicar') }}
            <ion-icon v-if="!saving" :icon="checkmarkOutline" aria-hidden="true"/>
          </button>
        </div>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import DeliveryPointPicker from '@/components/marketplace/DeliveryPointPicker.vue'
import campusService, { type Campus } from '@/services/campusService'
import { IonPage, IonHeader, IonContent, IonFooter, IonIcon, IonSpinner, alertController } from '@ionic/vue'
import { arrowBackOutline, arrowForwardOutline, closeOutline, checkmarkOutline, alertCircleOutline } from 'ionicons/icons'
import ImagePickerGrid from '@/components/ImagePickerGrid.vue'
import PiezaMercado from '@/components/marketplace/PiezaMercado.vue'
import VistaPrevia from '@/components/marketplace/VistaPrevia.vue'
import { puestoDe } from '@/utils/mercado/piezas'
import { estallar } from '@/utils/particulas'
import { avisar } from '@/utils/useAvisos'
import marketplaceService, { marketplaceError } from '@/services/marketplaceService'
import type { PhotoItem, Product, ProductCategory } from '@/types/marketplace'
import '@/theme/marketplace.css'

const props = defineProps<{ product?: Product | null }>()
const editMode = !!props.product

const pageRef = ref<{ $el: HTMLElement } | null>(null)
const contentRef = ref<{ $el: HTMLIonContentElement } | null>(null)
const titleRef = ref<HTMLElement | null>(null)
const step1Ref = ref<HTMLElement | null>(null)
const step2Ref = ref<HTMLElement | null>(null)

const step = ref<1 | 2>(1)
const categories = ref<ProductCategory[]>([])
const categoriesError = ref(false)
const saving = ref(false)
const progress = ref('Publicando…')
const error = ref('')

const quickPlaces = ['Biblioteca Central', 'Cafetería', 'Entrada principal', 'Edificio de Ingeniería']

// Al editar, el selector arranca con las fotos actuales en su orden (la portada primero)
const initialPhotos = [...(props.product?.images ?? [])]
  .sort((a, b) => a.position - b.position)
  .map(image => ({ filename: image.filename, url: image.url }))
const photos = ref<PhotoItem[]>([])

const form = reactive({
  name: props.product?.name ?? '',
  description: props.product?.description ?? '',
  price: props.product ? String(props.product.price) : '',
  condition: props.product?.condition ?? '',
  category_id: props.product?.category_id ?? null as number | null,
  delivery_point: props.product?.delivery_point ?? '',
  stock: props.product?.stock ?? 1,
})
const initialForm = JSON.stringify(form)

// Campus de entrega (por defecto, el del estudiante) y punto exacto opcional dentro de él.
const campuses = ref<Campus[]>([])
const campusesError = ref(false)
const myCampusId = ref<number | null>(null)
const campusId = ref<number | null>(props.product?.universidad_id ?? null)
let initialCampusId: number | null = campusId.value
const initialPin = props.product?.delivery_lat != null && props.product?.delivery_lng != null
  ? { lat: Number(props.product.delivery_lat), lng: Number(props.product.delivery_lng) }
  : null
const deliveryPin = ref<{ lat: number; lng: number } | null>(initialPin)
const selectedCampus = computed(() => campuses.value.find(c => c.id === campusId.value) ?? null)

async function loadCampuses() {
  campusesError.value = false
  try {
    const map = await campusService.map()
    campuses.value = map.campuses
    myCampusId.value = map.my_campus_id
    if (campusId.value === null && map.my_campus_id) {
      campusId.value = map.my_campus_id
      initialCampusId = map.my_campus_id
    }
  } catch {
    campusesError.value = true
  }
}

// Al cambiar de campus, el punto marcado (que era del otro campus) se borra.
watch(campusId, (next, previous) => { if (previous !== null && next !== previous) deliveryPin.value = null })

const photosChanged = computed(() =>
  photos.value.some(photo => photo.blob) ||
  photos.value.map(photo => photo.filename).join('|') !== initialPhotos.map(photo => photo.filename).join('|')
)
const dirty = computed(() =>
  photosChanged.value || JSON.stringify(form) !== initialForm ||
  campusId.value !== initialCampusId || JSON.stringify(deliveryPin.value) !== JSON.stringify(initialPin)
)

// Al editar un producto que ya no tenía fotos se puede guardar sin agregar (como antes);
// si tenía, al menos una debe quedar.
const photosOk = computed(() => photos.value.length > 0 || (editMode && !initialPhotos.length && !photosChanged.value))

// Todo lo obligatorio está en el paso 1; el paso 2 solo tiene datos opcionales
const step1Valid = computed(() =>
  photosOk.value &&
  form.name.trim().length > 2 &&
  Number(form.price) > 0 &&
  !!form.category_id
)
// Al editar se puede dejar en cero: queda agotado sin borrarlo.
const minimo = editMode ? 0 : 1
// Si los campus no cargaron, decide el servidor (usa el campus del estudiante).
const valid = computed(() => step1Valid.value && form.stock >= minimo && form.stock <= Math.max(100, props.product?.stock ?? 0) && (campusId.value !== null || !campuses.value.length))

const missing = computed(() => {
  if (step1Valid.value) return ''
  const parts = [
    !photosOk.value && 'una foto',
    form.name.trim().length <= 2 && 'el título',
    !(Number(form.price) > 0) && 'el precio',
    !form.category_id && 'la categoría',
  ].filter(Boolean) as string[]
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : parts[0]
  return `Para continuar falta ${list}.`
})

let modalEl: HTMLIonModalElement | null = null
let allowDismiss = false

async function goTo(next: 1 | 2) {
  if (saving.value || (next === 2 && !step1Valid.value)) return
  step.value = next
  error.value = ''
  await nextTick()
  await contentRef.value?.$el.scrollToTop(0)
  ;(next === 1 ? step1Ref : step2Ref).value?.focus()
}

const close = () => { void modalEl?.dismiss(undefined, 'cancel') }

async function confirmDiscard() {
  const alert = await alertController.create({
    header: editMode ? '¿Descartar los cambios?' : '¿Descartar la publicación?',
    message: 'Si cerrás ahora se pierde lo que llevás del formulario.',
    buttons: [
      { text: 'Seguir editando', role: 'cancel' },
      { text: 'Descartar', role: 'destructive' },
    ],
  })
  await alert.present()
  const { role } = await alert.onDidDismiss()
  return role === 'destructive'
}

async function submit() {
  if (saving.value || !valid.value) return
  saving.value = true
  error.value = ''

  try {
    // Al crear siempre se envían; al editar solo si cambiaron (sin "images" el backend no las toca)
    let images: string[] | undefined
    if (!editMode || photosChanged.value) {
      const fresh = photos.value.filter(photo => photo.blob)
      let uploaded: string[] = []
      if (fresh.length) {
        progress.value = `Subiendo ${fresh.length} foto${fresh.length > 1 ? 's' : ''}…`
        uploaded = await marketplaceService.uploadImages(fresh.map(photo => photo.blob as Blob))
      }
      // El orden del arreglo es el orden de las fotos: la primera es la portada
      let next = 0
      images = photos.value.map(photo => (photo.blob ? uploaded[next++] : photo.filename as string))
    }

    progress.value = editMode ? 'Guardando…' : 'Publicando…'
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      stock: form.stock,
      category_id: form.category_id,
      condition: form.condition || null,
      delivery_point: form.delivery_point.trim() || null,
      delivery_lat: deliveryPin.value?.lat ?? null,
      delivery_lng: deliveryPin.value?.lng ?? null,
    }
    if (campusId.value !== null) payload.universidad_id = campusId.value
    if (images) payload.images = images

    const product = editMode
      ? await marketplaceService.updateProduct(props.product!.id, payload)
      : await marketplaceService.createProduct(payload)

    allowDismiss = true
    if (!editMode) estallar({ x: window.innerWidth / 2, y: window.innerHeight * 0.55 } as never, { stickers: ['estrella', 'corazon', 'rayo', 'cohete'] as never[], cantidad: 30 })
    avisar(editMode ? 'Cambios guardados.' : 'Ya está a la venta.')
    await modalEl?.dismiss({ created: !editMode, updated: editMode, product }, 'saved')
  } catch (e) {
    error.value = marketplaceError(e, editMode ? 'No pudimos guardar los cambios.' : 'No pudimos publicar el producto.')
  } finally {
    saving.value = false
  }
}

async function loadCategories() {
  categoriesError.value = false
  try { categories.value = await marketplaceService.categories() } catch { categoriesError.value = true }
}

onMounted(() => {
  void loadCategories()
  void loadCampuses()
  modalEl = pageRef.value?.$el.closest('ion-modal') ?? null
  if (!modalEl) return
  // Cerrar con la X, el fondo o el botón atrás de Android pide confirmación si hay cambios
  modalEl.canDismiss = async () => {
    if (allowDismiss) return true
    if (saving.value) return false
    return dirty.value ? confirmDiscard() : true
  }
  // Foco inicial en el título del diálogo (sin abrir el teclado); Ionic lo devuelve al cerrar
  // (si ya se tocó un campo durante la animación, no se le roba el foco)
  modalEl.addEventListener('ionModalDidPresent', () => {
    const active = document.activeElement
    if (!active || active === modalEl || !modalEl?.contains(active)) titleRef.value?.focus()
  }, { once: true })
})
</script>

<style scoped>
/* La hoja usa la superficie como fondo; los campos van directo sobre ella, sin tarjetas */
.product-sheet ion-content { --background: var(--lau-superficie); --padding-bottom: 0; }
.sheet-head, .sheet-steps, .sheet-foot { background: var(--lau-superficie); }
.sheet-head { display: flex; align-items: center; gap: 12px; padding: 16px 10px 4px 20px; }
.sheet-title { flex: 1; min-width: 0; }
.sheet-title h2 { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.625rem; line-height: 1.1; letter-spacing: 0; outline: none; }
.sheet-close { display: grid; place-items: center; width: 44px; height: 44px; flex-shrink: 0; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--lau-tinta-2); font-size: 1.625rem; cursor: pointer; }

.sheet-steps { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0; padding: 4px 20px 12px; list-style: none; }
.sheet-steps button { position: relative; display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 0 0 6px; border: 0; background: none; color: var(--lau-tinta-2); font-weight: 600; font-size: 0.9375rem; line-height: 1.15; text-align: left; cursor: pointer; }
.sheet-steps button::before, .sheet-steps button::after { content: ''; position: absolute; inset: auto 0 0; height: 5px; border-radius: 3px; background: var(--lau-superficie-2); }
.sheet-steps button::after { background: var(--lau-marca); transform: scaleX(0); transform-origin: 0 50%; transition: transform 420ms var(--lau-desliza); }
.sheet-steps button.active, .sheet-steps button.done { color: var(--lau-tinta); } .sheet-steps button.active::after { transform: scaleX(0.5); } .sheet-steps li:last-child button.active::after, .sheet-steps button.done::after { transform: none; }
.step-dot { display: none; }

.sheet-form { display: grid; gap: 20px; padding: 6px 20px 24px; }
.sheet-step { display: flex; flex-direction: column; gap: 20px; min-width: 0; animation: sheet-step-in .28s var(--lau-curva) both; }
@keyframes sheet-step-in { from { opacity: 0; transform: translateX(28px); } to { opacity: 1; transform: none; } }

.sheet-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; margin: 0; }
.sheet-label { display: flex; align-items: center; gap: 5px; color: var(--lau-tinta); font-family: var(--lau-titular); font-weight: 650; font-size: 1.0625rem; line-height: 1.2; }
.sheet-label em { font-style: normal; color: var(--lau-accion); }
.sheet-label small { margin-left: auto; color: var(--lau-tinta-2); font-family: var(--lau-texto); font-weight: 400; font-size: 0.875rem; }
.sheet-field input, .sheet-field textarea, .sheet-field select, .price-input { width: 100%; min-height: 50px; border: 1.5px solid var(--lau-linea-fuerte); border-radius: var(--lau-r-2); background: var(--lau-superficie); color: var(--lau-tinta); font-size: 1rem; line-height: 1.4; outline: none; }
.sheet-field input, .sheet-field textarea, .sheet-field select { padding: 11px 14px; }
.sheet-field textarea { min-height: 96px; resize: vertical; }
.sheet-field input:focus, .sheet-field textarea:focus, .sheet-field select:focus, .price-input:focus-within { border-color: var(--lau-accion); box-shadow: 0 0 0 3px rgba(var(--lau-accion-rgb), 0.2); }
.sheet-field input::placeholder, .sheet-field textarea::placeholder { color: var(--lau-tinta-3); opacity: 1; }

.sheet-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
.price-input { display: flex; align-items: center; gap: 6px; padding: 0 14px; }
.price-input b { font-family: var(--lau-marquesina); font-weight: 400; font-size: 1.25rem; }
.sheet-field .price-input input { min-height: 46px; padding: 0; border: 0; box-shadow: none; background: none; }

.category-chips { display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 6px; }
.category-chips button { display: grid; justify-items: center; gap: 5px; min-height: 84px; padding: 10px 4px 9px; border: 0; border-radius: 20px; background: var(--lau-superficie-2); color: var(--lau-tinta); font-weight: 600; font-size: 0.9375rem; line-height: 1.15; cursor: pointer; transition: background-color 180ms ease, color 180ms ease; }
.category-chips .pieza-mercado { width: 42px; transition: scale 320ms var(--lau-asiento), rotate 320ms var(--lau-asiento); }
.category-chips button.selected { background: var(--lau-marca); color: var(--lau-sobre-marca); } .category-chips button.selected .pieza-mercado { scale: 1.2; rotate: -8deg; }
.quick-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.quick-chips button { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--lau-linea); border-radius: 999px; background: none; color: var(--lau-tinta-2); font-weight: 600; cursor: pointer; } .quick-chips button.selected { border-color: var(--lau-tinta); background: var(--lau-tinta); color: var(--lau-papel); }
.campus-select { appearance: auto; }
.campus-hint { color: var(--lau-tinta-2); font-size: 0.875rem; }

.stock-field { flex-direction: row; align-items: center; justify-content: space-between; gap: 12px; }
.stock-stepper { display: flex; align-items: center; gap: 4px; padding: 4px; border-radius: 999px; background: var(--lau-superficie-2); }
.stock-stepper button { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--lau-superficie); color: var(--lau-tinta); font-size: 1.5rem; line-height: 1; cursor: pointer; transition: transform var(--lau-t-toque) var(--lau-curva); } .stock-stepper button:active { transform: scale(0.85); } .stock-stepper button:disabled { opacity: 0.45; }
.stock-stepper output { min-width: 40px; font-family: var(--lau-marquesina); font-size: 1.375rem; text-align: center; }
.sheet-inline-error { margin: 0; color: var(--lau-peligro); }

.sheet-foot { display: grid; gap: 10px; padding: 12px 20px calc(14px + var(--ion-safe-area-bottom, 0px)); border-top: 1px solid var(--lau-linea); }
.sheet-error, .publish-hint { display: flex; align-items: flex-start; gap: 8px; margin: 0; font-size: 0.9375rem; line-height: 1.35; }
.sheet-error { color: var(--lau-peligro); font-weight: 600; } .publish-hint { color: var(--lau-tinta-2); }
.sheet-error ion-icon, .publish-hint ion-icon { flex-shrink: 0; margin-top: 1px; font-size: 1.125rem; }
.sheet-actions { display: flex; gap: 10px; }
.sheet-actions .study-button { flex: 1; min-height: 54px; font-size: 1.0625rem; }
.sheet-actions .study-button ion-spinner { width: 18px; height: 18px; color: currentColor; }
.sheet-back { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 104px; min-height: 54px; padding: 0 16px; border: 1.5px solid var(--lau-linea-fuerte); border-radius: 999px; background: none; color: var(--lau-tinta); font-weight: 650; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .sheet-step { animation: none; } .sheet-steps button::after { transition: none; } }
</style>
