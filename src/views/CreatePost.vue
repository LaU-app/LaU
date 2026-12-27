<template>
    <ion-page>
        <!-- Header dinámico: AppHeader cuando está en tabs, header simple cuando no -->
        <AppHeader v-if="isInTabs" :isDarkMode="isDarkMode" :user="user" :isAuthenticated="isAuthenticated"
            @toggleDarkMode="toggleDarkMode" />

        <ion-header v-else>
            <ion-toolbar class="pt-safe-top">
                <ion-buttons slot="start">
                    <ion-button @click="goBack">
                        <ion-icon slot="icon-only" :icon="closeOutline"></ion-icon>
                    </ion-button>
                </ion-buttons>
                <ion-title>Nueva publicación</ion-title>
            </ion-toolbar>
        </ion-header>

        <ion-content>
            <div class="pantalla">
                <!-- Selector de tipo -->
                <div class="selector-tipo" role="tablist" aria-label="Tipo de publicación">
                    <button v-for="t in tipos" :key="t.value" type="button" role="tab" class="selector-boton"
                        :class="{ activo: tipo === t.value }" :aria-selected="tipo === t.value" @click="cambiarTipo(t.value)">
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
                            aria-hidden="true">
                            <path v-for="d in t.paths" :key="d" :d="d" />
                        </svg>
                    </button>
                </div>

                <!-- Contenedor con animación fluida entre secciones -->
                <div class="contenedor-contenido" ref="contenedorContenidoRef">
                    <!-- Sección de Foto -->
                    <div v-if="tipo === 'foto'" class="seccion-contenido" data-seccion="foto">
                        <!-- Preview de la imagen -->
                        <div v-if="imagenPreview" class="vista-previa-imagen">
                            <img :src="imagenPreview" alt="Vista previa de la foto" />
                            <button type="button" class="boton-quitar-flotante" aria-label="Quitar foto"
                                @click="removeImage">
                                <ion-icon :icon="closeOutline"></ion-icon>
                            </button>
                        </div>

                        <!-- Zona de subida -->
                        <div v-else class="zona-carga">
                            <span class="zona-icono">
                                <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24"
                                    fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
                                    stroke-linejoin="round" aria-hidden="true">
                                    <path d="M15 8h.01" />
                                    <path d="M6 13l2.644 -2.644a1.21 1.21 0 0 1 1.712 0l3.644 3.644" />
                                    <path d="M13 13l1.644 -1.644a1.21 1.21 0 0 1 1.712 0l1.644 1.644" />
                                    <path d="M4 8v-2a2 2 0 0 1 2 -2h2" />
                                    <path d="M4 16v2a2 2 0 0 0 2 2h2" />
                                    <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                                    <path d="M16 20h2a2 2 0 0 0 2 -2v-2" />
                                </svg>
                            </span>
                            <h3>Comparte una foto</h3>
                            <p class="zona-sub">Usa tu cámara o elige de la galería</p>
                            <div class="zona-acciones">
                                <ion-button class="boton-zona" @click="takePicture">
                                    <ion-icon slot="start" :icon="cameraOutline"></ion-icon>
                                    Cámara
                                </ion-button>
                                <ion-button class="boton-zona" fill="outline" @click="pickFromGallery">
                                    <ion-icon slot="start" :icon="imagesOutline"></ion-icon>
                                    Galería
                                </ion-button>
                            </div>
                            <p class="zona-meta">JPG o PNG · Máximo 20 MB</p>
                        </div>
                        <input ref="fileInput" type="file" hidden accept="image/jpeg,image/png,image/jpg"
                            @change="handleFileUpload" />
                    </div>

                    <!-- Sección de Música -->
                    <div v-if="tipo === 'musica'" class="seccion-contenido" data-seccion="musica">
                        <!-- Canción seleccionada -->
                        <MusicTrackPreview v-if="selectedTrack" :track="selectedTrack" @remove="removeTrack"
                            ref="trackPreviewRef" />

                        <!-- Botón para buscar -->
                        <div v-else class="zona-carga">
                            <span class="zona-icono">
                                <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24"
                                    fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
                                    stroke-linejoin="round" aria-hidden="true">
                                    <path d="M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
                                    <path d="M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
                                    <path d="M9 17v-13h10v13" />
                                    <path d="M9 8h10" />
                                </svg>
                            </span>
                            <h3>Comparte una canción</h3>
                            <p class="zona-sub">Busca en el catálogo de iTunes</p>
                            <ion-button class="boton-zona boton-zona-ancho" expand="block" @click="openMusicSearch">
                                <ion-icon slot="start" :icon="searchOutline"></ion-icon>
                                Buscar canción
                            </ion-button>
                            <p class="zona-meta">Artista y portada se agregan solos</p>
                        </div>
                    </div>

                    <!-- Sección de Archivo -->
                    <div v-if="tipo === 'archivo'" class="seccion-contenido" data-seccion="archivo">
                        <!-- Preview del archivo -->
                        <div v-if="archivo && tipo === 'archivo'" class="vista-previa-archivo">
                            <div class="archivo-tile" :class="fileTone(archivo.name)" v-html="getFileIcon(archivo.name)">
                            </div>
                            <div class="archivo-detalles">
                                <h4>{{ archivo.name }}</h4>
                                <p>{{ formatFileSize(archivo.size) }}</p>
                            </div>
                            <button type="button" class="boton-quitar" aria-label="Quitar archivo" @click="removeFile">
                                <ion-icon :icon="closeOutline"></ion-icon>
                            </button>
                        </div>

                        <!-- Zona de subida -->
                        <div v-else class="zona-carga">
                            <span class="zona-icono">
                                <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24"
                                    fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
                                    stroke-linejoin="round" aria-hidden="true">
                                    <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                                    <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
                                    <path d="M12 17v-6" />
                                    <path d="M9.5 13.5l2.5 -2.5l2.5 2.5" />
                                </svg>
                            </span>
                            <h3>Sube un documento</h3>
                            <p class="zona-sub">Comparte documentos y materiales de estudio</p>
                            <ion-button class="boton-zona boton-zona-ancho" expand="block" @click="triggerFileInput">
                                <ion-icon slot="start" :icon="cloudUploadOutline"></ion-icon>
                                Seleccionar archivo
                            </ion-button>
                            <p class="zona-meta">PDF, DOC, DOCX o ZIP · Máximo 5 MB</p>
                        </div>
                        <input ref="fileInputArchivo" type="file" hidden accept=".pdf,.doc,.docx,.zip"
                            @change="handleFileUpload" />
                    </div>

                    <!-- Sección de Encuesta -->
                    <div v-if="tipo === 'encuesta'" class="seccion-contenido" data-seccion="encuesta">
                        <PollForm />
                    </div>
                </div>

                <!-- Título y descripción (común para todos, excepto encuesta) -->
                <div v-if="tipo !== 'encuesta'" class="tarjeta-campos">
                    <ion-item lines="none" class="campo">
                        <ion-label position="stacked">
                            {{ tipo === 'musica' ? 'Título (opcional)' : 'Título' }}
                        </ion-label>
                        <ion-input v-model="titulo" :placeholder="tituloPlaceholder" />
                    </ion-item>

                    <div class="campos-divisor"></div>

                    <ion-item lines="none" class="campo">
                        <ion-label position="stacked">Descripción (opcional)</ion-label>
                        <MentionInput v-model="descripcion" :placeholder="descripcionPlaceholder" multiline
                            :rows="3" />
                    </ion-item>
                </div>

                <!-- Visibilidad -->
                <div v-if="tipo !== 'encuesta'" class="seccion-visibilidad">
                    <h2 class="etiqueta-seccion">¿Quién puede ver esta publicación?</h2>
                    <ion-radio-group v-model="visibilidad" class="grupo-visibilidad">
                        <ion-item lines="none" :detail="false" class="opcion-visibilidad"
                            :class="{ seleccionada: visibilidad === 'publico' }" @click="visibilidad = 'publico'">
                            <span slot="start" class="visibilidad-icono">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
                                    fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"
                                    aria-hidden="true">
                                    <circle cx="12" cy="12" r="9" />
                                    <path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" />
                                </svg>
                            </span>
                            <ion-label>
                                <h3>Público</h3>
                                <p>Cualquier persona puede verla</p>
                            </ion-label>
                            <ion-radio slot="end" value="publico" aria-label="Público" />
                        </ion-item>

                        <ion-item lines="none" :detail="false" class="opcion-visibilidad"
                            :class="{ seleccionada: visibilidad === 'seguidores' }"
                            @click="visibilidad = 'seguidores'">
                            <span slot="start" class="visibilidad-icono">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
                                    fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                                    aria-hidden="true">
                                    <circle cx="9" cy="8" r="3.5" />
                                    <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
                                    <path d="M16 5.5a3.2 3.2 0 010 6M18 14.3c2 .7 3.5 2.6 3.5 5.7" />
                                </svg>
                            </span>
                            <ion-label>
                                <h3>Solo seguidores</h3>
                                <p>Solo tus seguidores pueden verla</p>
                            </ion-label>
                            <ion-radio slot="end" value="seguidores" aria-label="Solo seguidores" />
                        </ion-item>
                    </ion-radio-group>
                </div>

                <!-- Botón Publicar -->
                <div v-if="tipo !== 'encuesta'" class="barra-publicar">
                    <ion-button expand="block" :disabled="!puedePublicar" class="boton-publicar" @click="publicar">
                        {{ publicarLabel }}
                    </ion-button>

                    <!-- Mensajes de ayuda -->
                    <p v-if="!puedePublicar" class="texto-ayuda">
                        <span v-if="tipo === 'musica' && !selectedTrack">Busca una canción para continuar</span>
                        <span v-else-if="tipo === 'foto' && !imagenPreview">Selecciona una foto para continuar</span>
                        <span v-else-if="tipo === 'archivo' && !archivo">Selecciona un archivo para continuar</span>
                        <span v-else-if="tipo !== 'musica' && !titulo">Agrega un título para continuar</span>
                    </p>
                </div>
            </div>
        </ion-content>

        <!-- Modal de búsqueda de música -->
        <MusicSearchModal :isOpen="showMusicSearch" @close="closeMusicSearch" @select="handleTrackSelect" />
    </ion-page>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
    IonPage,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
    IonLabel,
    IonItem,
    IonInput,
    IonRadioGroup,
    IonRadio,
    toastController,
    loadingController,
    actionSheetController
} from '@ionic/vue'
import {
    cloudUploadOutline,
    closeOutline,
    cameraOutline,
    imagesOutline,
    searchOutline
} from 'ionicons/icons'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import AppHeader from '@/components/AppHeader.vue'
import MusicSearchModal from '@/components/MusicSearchModal.vue'
import MusicTrackPreview from '@/components/MusicTrackPreview.vue'
import PollForm from '@/components/PollForm.vue'
import MentionInput from '@/components/MentionInput.vue'
import api from '../services/api'
import { AuthService } from '../services/auth'
import { useDarkMode } from '@/utils/useDarkMode'

const router = useRouter()
const route = useRoute()

// Dark mode
const { isDarkMode, toggleDarkMode } = useDarkMode()

// Usuario y autenticación
const user = ref({ imagen_url: null, name: 'Usuario', username: 'usuario' })
const isAuthenticated = ref(AuthService.isAuthenticated())

// Detectar si está en tabs
const isInTabs = computed(() => route.path.startsWith('/tabs/'))

// Tipos de publicación (icono + etiqueta del selector)
const tipos = [
    {
        value: 'foto',
        label: 'Foto',
        paths: [
            'M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2',
            'M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0'
        ]
    },
    {
        value: 'musica',
        label: 'Música',
        paths: [
            'M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0',
            'M9 17v-13h10v8',
            'M9 8h10',
            'M19 22v-6',
            'M22 19l-3 -3l-3 3'
        ]
    },
    {
        value: 'archivo',
        label: 'Archivo',
        paths: [
            'M14 3v4a1 1 0 0 0 1 1h4',
            'M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2zm-7 -7h.01m3.99 0h.01m-4.01 3h4'
        ]
    },
    {
        value: 'encuesta',
        label: 'Encuesta',
        paths: [
            'M3 12m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v7a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
            'M15 8m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
            'M9 3m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v15a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z'
        ]
    }
]

// Estado principal del formulario
const tipo = ref('foto')
const busqueda = ref('')
const titulo = ref('')
const descripcion = ref('')
const visibilidad = ref('publico')
const archivo = ref(null)
const imagenPreview = ref(null)
const fileInput = ref(null)
const fileInputArchivo = ref(null)
const contenedorContenidoRef = ref(null)

// Estado para música
const showMusicSearch = ref(false)
const selectedTrack = ref(null)
const trackPreviewRef = ref(null)

// Bandera para controlar si ya se inicializó (evitar watch en el montaje inicial)
const isInitialized = ref(false)

// Cargar usuario al montar
const loadCurrentUser = async () => {
    try {
        const localUser = AuthService.getUser()
        if (localUser) {
            user.value = localUser
        }

        try {
            const apiUser = await AuthService.fetchProfile()
            if (apiUser) {
                user.value = apiUser
            }
        } catch (apiError) {
            if (apiError.response?.status === 401) {
                AuthService.logout()
                router.replace('/login')
            }
        }
    } catch (error) {
        console.error('Error cargando usuario:', error)
        if (!AuthService.isAuthenticated()) {
            router.replace('/login')
        }
    }
}

// Inicializar el tipo desde la ruta
onMounted(async () => {
    // Establecer el tipo ANTES de cargar el usuario para evitar animación
    const tipoParam = route.params.tipo
    if (tipoParam && ['foto', 'musica', 'archivo', 'encuesta'].includes(tipoParam)) {
        tipo.value = tipoParam
    } else {
        tipo.value = 'foto'
        // Detectar si estamos en tabs o no para la ruta correcta
        const basePath = isInTabs.value ? '/tabs/create-post' : '/create-post'
        router.replace(`${basePath}/foto`)
    }

    // Marcar como inicializado INMEDIATAMENTE para prevenir el watch
    isInitialized.value = true

    // Cargar usuario después (esto no afecta la UI del tipo)
    if (isAuthenticated.value) {
        await loadCurrentUser()
    }
})

// Actualizar la ruta cuando cambia el tipo (sin agregar al historial y SIN animación de página)
watch(tipo, (nuevoTipo, tipoAnterior) => {
    // Solo ejecutar el watch después de la inicialización
    if (!isInitialized.value) return

    // Solo actualizar si realmente cambió y es diferente a la ruta actual
    if (tipoAnterior && nuevoTipo !== tipoAnterior && route.params.tipo !== nuevoTipo) {
        // Detener audio si está reproduciéndose al cambiar de tipo
        if (trackPreviewRef.value) {
            trackPreviewRef.value.stopAudio()
        }

        // Detectar si estamos en tabs o no
        const basePath = isInTabs.value ? '/tabs/create-post' : '/create-post'
        const newPath = `${basePath}/${nuevoTipo}`
        const currentState = window.history.state

        // Mantener el estado del historial
        window.history.replaceState(
            {
                ...currentState,
                current: newPath
            },
            '',
            newPath
        )
        // Actualizar el estado interno del router sin navegación
        router.currentRoute.value.params.tipo = nuevoTipo
    }
}, { flush: 'post' })

// Limpiar el reproductor al desmontar el componente
onBeforeUnmount(() => {
    if (trackPreviewRef.value) {
        trackPreviewRef.value.stopAudio()
    }
})

// Cambiar de tipo con animación suave
const cambiarTipo = (nuevoValor) => {
    if (nuevoValor === tipo.value) return

    // Aplicar animación de fade-out a la sección actual
    const contenedor = contenedorContenidoRef.value
    if (contenedor) {
        contenedor.classList.add('cambiando')

        // Después de la animación de salida, cambiar el tipo
        setTimeout(() => {
            tipo.value = nuevoValor

            // Remover clase después de que la nueva sección esté visible
            setTimeout(() => {
                contenedor.classList.remove('cambiando')
            }, 50)
        }, 150)
    } else {
        // Fallback si no hay referencia al contenedor
        tipo.value = nuevoValor
    }
}

const triggerFileInput = async () => {
    if (tipo.value === 'foto') {
        // Mostrar action sheet para elegir entre cámara y galería
        await showPhotoActionSheet()
    } else if (tipo.value === 'archivo') {
        fileInputArchivo.value?.click()
    }
}

const showPhotoActionSheet = async () => {
    const actionSheet = await actionSheetController.create({
        header: 'Seleccionar foto',
        buttons: [
            {
                text: 'Tomar foto',
                icon: cameraOutline,
                handler: () => {
                    takePicture()
                }
            },
            {
                text: 'Elegir de la galería',
                icon: imagesOutline,
                handler: () => {
                    pickFromGallery()
                }
            },
            {
                text: 'Cancelar',
                icon: closeOutline,
                role: 'cancel'
            }
        ]
    })
    await actionSheet.present()
}

const takePicture = async () => {
    try {
        const image = await Camera.getPhoto({
            quality: 90,
            allowEditing: true,
            resultType: CameraResultType.Uri,
            source: CameraSource.Camera
        })

        await processImage(image)
    } catch (error) {
        console.error('Error al tomar foto:', error)
        if (error.message !== 'User cancelled photos app') {
            showToast('Error al acceder a la cámara', 'danger')
        }
    }
}

const pickFromGallery = async () => {
    try {
        const image = await Camera.getPhoto({
            quality: 90,
            allowEditing: true,
            resultType: CameraResultType.Uri,
            source: CameraSource.Photos
        })

        await processImage(image)
    } catch (error) {
        console.error('Error al seleccionar foto:', error)
        if (error.message !== 'User cancelled photos app') {
            showToast('Error al acceder a la galería', 'danger')
        }
    }
}

const processImage = async (image) => {
    try {
        // Mostrar preview
        imagenPreview.value = image.webPath

        // Convertir la imagen a un archivo Blob para enviar al servidor
        const response = await fetch(image.webPath)
        const blob = await response.blob()

        // Crear un File a partir del Blob
        const fileName = `photo_${Date.now()}.${image.format || 'jpg'}`
        const file = new File([blob], fileName, { type: `image/${image.format || 'jpeg'}` })

        // Validar tamaño (20MB según el backend)
        if (file.size > 20 * 1024 * 1024) {
            showToast('La imagen no debe superar 20MB', 'warning')
            imagenPreview.value = null
            return
        }

        archivo.value = file
    } catch (error) {
        console.error('Error al procesar imagen:', error)
        showToast('Error al procesar la imagen', 'danger')
    }
}

const handleFileUpload = (e) => {
    const file = e?.target?.files?.[0]
    if (!file) return

    if (tipo.value === 'foto') {
        // Validar tamaño (20MB según el backend)
        if (file.size > 20 * 1024 * 1024) {
            showToast('La imagen no debe superar 20MB', 'warning')
            return
        }

        // Crear preview
        const reader = new FileReader()
        reader.onload = (ev) => {
            imagenPreview.value = ev.target.result
        }
        reader.readAsDataURL(file)
        archivo.value = file
    } else if (tipo.value === 'archivo') {
        // Validar tamaño (5MB según el backend)
        if (file.size > 5 * 1024 * 1024) {
            showToast('El archivo no debe superar 5MB', 'warning')
            return
        }

        // Validar extensión
        const validExtensions = ['.pdf', '.doc', '.docx', '.zip']
        const fileExtension = '.' + file.name.split('.').pop().toLowerCase()

        if (!validExtensions.includes(fileExtension)) {
            showToast('Solo se permiten archivos PDF, DOC, DOCX y ZIP', 'warning')
            return
        }

        archivo.value = file
    }
}

const removeImage = () => {
    imagenPreview.value = null
    archivo.value = null
    if (fileInput.value) {
        fileInput.value.value = ''
    }
}

const removeFile = () => {
    archivo.value = null
    if (fileInputArchivo.value) {
        fileInputArchivo.value.value = ''
    }
}

// Funciones para música
const openMusicSearch = () => {
    showMusicSearch.value = true
}

const closeMusicSearch = () => {
    showMusicSearch.value = false
}

const handleTrackSelect = (track) => {
    selectedTrack.value = track
    // NO auto-rellenar campos - el usuario escribe lo que quiera
}

const removeTrack = () => {
    // Detener el audio si está reproduciéndose
    if (trackPreviewRef.value) {
        trackPreviewRef.value.stopAudio()
    }
    selectedTrack.value = null
}

const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

// Tono de color del recuadro según el tipo de archivo (pdf = rojo, doc/docx = azul, zip = ámbar)
const fileTone = (fileName) => {
    const extension = (fileName || '').split('.').pop().toLowerCase()
    if (extension === 'doc' || extension === 'docx') return 'tono-doc'
    if (extension === 'zip') return 'tono-zip'
    return 'tono-pdf'
}

const getFileIcon = (fileName) => {
    if (!fileName) return ''
    const extension = fileName.split('.').pop().toLowerCase()

    const icons = {
        'pdf': `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6" /><path d="M17 18h2" /><path d="M20 15h-3v6" /><path d="M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z" /></svg>`,
        'doc': `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M5 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z" /><path d="M20 16.5a1.5 1.5 0 0 0 -3 0v3a1.5 1.5 0 0 0 3 0" /><path d="M12.5 15a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1 -3 0v-3a1.5 1.5 0 0 1 1.5 -1.5z" /></svg>`,
        'docx': `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M2 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z" /><path d="M17 16.5a1.5 1.5 0 0 0 -3 0v3a1.5 1.5 0 0 0 3 0" /><path d="M9.5 15a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1 -3 0v-3a1.5 1.5 0 0 1 1.5 -1.5z" /><path d="M19.5 15l3 6" /><path d="M19.5 21l3 -6" /></svg>`,
        'zip': `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M16 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6" /><path d="M12 15v6" /><path d="M5 15h3l-3 6h3" /></svg>`
    }

    return icons[extension] || icons['pdf']
}

const puedePublicar = computed(() => {
    if (tipo.value === 'musica') {
        // Para música, solo necesita la canción seleccionada (título es opcional)
        return selectedTrack.value !== null
    }

    // Para foto y archivo, sí requiere título
    if (!titulo.value.trim()) return false
    return archivo.value !== null
})

const publicarLabel = computed(() => {
    if (tipo.value === 'musica') return 'Publicar canción'
    if (tipo.value === 'archivo') return 'Publicar archivo'
    return 'Publicar foto'
})

const tituloPlaceholder = computed(() => {
    return tipo.value === 'musica'
        ? 'Título personalizado (opcional)'
        : `Título de tu ${tipo.value === 'foto' ? 'foto' : 'archivo'}`
})

const descripcionPlaceholder = computed(() => {
    return tipo.value === 'musica'
        ? '¿Por qué compartes esta canción?'
        : `Cuéntanos sobre ${tipo.value === 'foto' ? 'esta imagen' : 'este archivo'}`
})

const showToast = async (message, color = 'primary') => {
    const toast = await toastController.create({
        message,
        duration: 2000,
        position: 'top',
        color
    })
    await toast.present()
}

// Función para volver - usa router.back() para la transición nativa de Ionic
const goBack = () => {
    // Limpiar el formulario
    busqueda.value = ''
    titulo.value = ''
    descripcion.value = ''
    visibilidad.value = 'publico'
    archivo.value = null
    imagenPreview.value = null

    // Usar router.back() para usar la transición nativa de Ionic
    router.back()
}

const publicar = async () => {
    if (!puedePublicar.value) return

    // Validación previa específica para tipo foto
    if (tipo.value === 'foto' && !archivo.value) {
        const toast = await toastController.create({
            message: 'Debes seleccionar una imagen para publicar',
            duration: 3000,
            color: 'warning',
            position: 'top'
        })
        await toast.present()
        return
    }

    // Validación previa específica para tipo archivo
    if (tipo.value === 'archivo' && !archivo.value) {
        const toast = await toastController.create({
            message: 'Debes seleccionar un archivo para publicar',
            duration: 3000,
            color: 'warning',
            position: 'top'
        })
        await toast.present()
        return
    }

    // Validación para música
    if (tipo.value === 'musica' && !selectedTrack.value) {
        const toast = await toastController.create({
            message: 'Debes seleccionar una canción para publicar',
            duration: 3000,
            color: 'warning',
            position: 'top'
        })
        await toast.present()
        return
    }

    const loading = await loadingController.create({
        message: 'Publicando...',
    })
    await loading.present()

    try {
        const formData = new FormData()

        // Mapear el tipo de CreatePost a los tipos del backend
        let tipoBackend = 'archivo' // Por defecto para archivos
        if (tipo.value === 'foto') {
            tipoBackend = 'imagen'
            // Imagen es requerida para tipo 'imagen' (foto)
            if (archivo.value) {
                formData.append('imagen', archivo.value)
            }
        } else if (tipo.value === 'musica') {
            tipoBackend = 'musica'
            // Agregar datos de la canción con los nombres correctos de la BD
            if (selectedTrack.value) {
                // Campos de iTunes con los nombres exactos de la BD
                formData.append('itunes_track_id', selectedTrack.value.trackId || '')
                formData.append('itunes_track_name', selectedTrack.value.trackName || '')
                formData.append('itunes_artist_name', selectedTrack.value.artistName || '')
                formData.append('itunes_collection_name', selectedTrack.value.collectionName || '')
                // Obtener portada en alta resolución (600x600)
                const artworkUrl = selectedTrack.value.artworkUrl100
                    ? selectedTrack.value.artworkUrl100.replace('100x100bb', '600x600bb')
                    : ''
                formData.append('itunes_artwork_url', artworkUrl)
                formData.append('itunes_preview_url', selectedTrack.value.previewUrl || '')
                formData.append('itunes_track_view_url', selectedTrack.value.trackViewUrl || '')
                formData.append('itunes_track_time_millis', selectedTrack.value.trackTimeMillis || '')
                formData.append('itunes_primary_genre_name', selectedTrack.value.primaryGenreName || '')

                // Generar enlace de Spotify para compartir (cross-platform)
                const artist = selectedTrack.value.artistName || ''
                const track = selectedTrack.value.trackName || ''
                const spotifyUrl = `https://open.spotify.com/search/${encodeURIComponent(`${track} ${artist}`)}`
                formData.append('spotify_web_url', spotifyUrl)

                // Agregar términos de búsqueda para apps móviles
                formData.append('artist_search_term', artist)
                formData.append('track_search_term', track)
            }
        } else if (tipo.value === 'archivo') {
            // Para archivos, usamos tipo "archivo" en el backend
            tipoBackend = 'archivo'
            // Archivo es requerido para tipo 'archivo'
            if (archivo.value) {
                formData.append('archivo', archivo.value)
            }
        }

        // Campos opcionales: título y descripción
        if (titulo.value) {
            formData.append('titulo', titulo.value)
        }
        if (descripcion.value) {
            formData.append('descripcion', descripcion.value)
        }

        // Tipo es REQUERIDO
        formData.append('tipo', tipoBackend)

        // Visibilidad
        formData.append('visibilidad', visibilidad.value)

        // Enviar a la API usando el método específico
        const response = await api.createPost(formData)

        await loading.dismiss()

        if (response.data.success) {
            const toast = await toastController.create({
                message: '¡Publicación creada exitosamente!',
                duration: 2000,
                color: 'success',
                position: 'top'
            })
            await toast.present()

            // Limpiar formulario
            titulo.value = ''
            descripcion.value = ''
            archivo.value = null
            imagenPreview.value = null
            busqueda.value = ''
            visibilidad.value = 'publico'
            selectedTrack.value = null

            // Navegar al feed con un state para indicar que se creó un post
            router.push({
                path: '/tabs/tab1',
                state: { postCreated: true }
            })
        } else {
            throw new Error(response.data.message || 'Error al crear publicación')
        }

    } catch (error) {
        await loading.dismiss()
        console.error('Error al publicar:', error)
        console.error('Respuesta del servidor:', error.response?.data)

        // Extraer el mensaje de error específico del servidor
        let errorMessage = 'Error al crear la publicación'

        if (error.response?.data) {
            const errorData = error.response.data

            // Si el error es de SQL (columna no encontrada), mostrar mensaje específico
            if (errorData.error && errorData.error.includes('Column not found')) {
                errorMessage = 'Error del servidor: la base de datos no está actualizada. Contacta al administrador del backend.'
            }
            // Laravel devuelve errores de validación en el campo 'errors'
            else if (errorData.errors) {
                const firstErrorKey = Object.keys(errorData.errors)[0]
                errorMessage = errorData.errors[firstErrorKey][0]
            } else if (errorData.message) {
                errorMessage = errorData.message
            } else if (errorData.error) {
                errorMessage = errorData.error
            }
        }

        const toast = await toastController.create({
            message: errorMessage,
            duration: 4000,
            color: 'danger',
            position: 'top'
        })
        await toast.present()
    }
}
</script>

<style scoped>
/* ---------- Tokens (usan las variables de Ionic y caen a la paleta oscura) ---------- */
.pantalla {
    --c-superficie: var(--ion-card-background, #16181f);
    --c-superficie-2: var(--ion-color-step-100, #1d2029);
    --c-borde: var(--ion-border-color, var(--ion-color-step-150, #23262f));
    --c-texto: var(--ion-text-color, #f2f4f8);
    --c-suave: var(--ion-color-medium, #9aa1b2);
    --c-acento: var(--ion-color-primary, #6e9bff);
    --c-acento-tinte: rgba(var(--ion-color-primary-rgb, 110, 155, 255), 0.16);
    --c-sobre-acento: var(--ion-color-primary-contrast, #0d0e12);

    color: var(--c-texto);
    padding-bottom: 8px;
}

/* ---------- Toolbar (cuando no está en tabs) ---------- */
ion-toolbar {
    --background: var(--ion-background-color);
    --border-width: 0;
}

ion-toolbar ion-title {
    font-weight: 700;
    font-size: 18px;
    color: var(--ion-text-color);
}

ion-toolbar ion-button {
    --color: var(--ion-color-medium);
}

ion-toolbar ion-icon {
    font-size: 24px;
}

ion-content {
    --background: var(--ion-background-color);
}

/* ---------- Selector de tipo ---------- */
.selector-tipo {
    display: flex;
    gap: 6px;
    margin: 8px 16px 0;
    padding: 4px;
    background: var(--c-superficie);
    border: 1px solid var(--c-borde);
    border-radius: 16px;
}

.selector-boton {
    flex: 1;
    min-width: 0;
    height: 52px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--c-suave);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-size: 11px;
    font-weight: 600;
    transition: background-color 0.18s ease, color 0.18s ease;
}

.selector-boton.activo {
    background: var(--c-acento);
    color: var(--c-sobre-acento);
    font-weight: 700;
}

.selector-boton:focus-visible,
.boton-quitar:focus-visible,
.boton-quitar-flotante:focus-visible {
    outline: 2px solid var(--c-acento);
    outline-offset: 2px;
}

/* ---------- Contenedor con animación ---------- */
.contenedor-contenido {
    position: relative;
    min-height: 240px;
    overflow: clip;
    padding: 20px 16px 0;
}

.contenedor-contenido.cambiando {
    opacity: 0.4;
    transition: opacity 0.15s ease-in-out;
}

.seccion-contenido {
    position: relative;
    width: 100%;
}

/* ---------- Zona de carga ---------- */
.zona-carga {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 24px 16px 20px;
    border: 1.5px dashed var(--c-borde);
    border-radius: 20px;
    background: var(--c-superficie);
}

.zona-icono {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    background: var(--c-acento-tinte);
    color: var(--c-acento);
    display: flex;
    align-items: center;
    justify-content: center;
}

.zona-carga h3 {
    margin: 14px 0 4px;
    font-size: 18px;
    font-weight: 700;
    color: var(--c-texto);
}

.zona-sub {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    color: var(--c-suave);
}

.zona-meta {
    margin: 14px 0 0;
    font-size: 12px;
    color: var(--c-suave);
}

.zona-acciones {
    display: flex;
    gap: 10px;
    width: 100%;
    margin-top: 18px;
}

.boton-zona {
    --border-radius: 12px;
    flex: 1;
    height: 48px;
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    text-transform: none;
    letter-spacing: 0;
}

.boton-zona-ancho {
    width: 100%;
    height: 52px;
    margin-top: 18px;
    font-size: 15px;
}

/* ---------- Vista previa de imagen ---------- */
.vista-previa-imagen {
    position: relative;
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid var(--c-borde);
}

.vista-previa-imagen img {
    width: 100%;
    height: auto;
    display: block;
}

.boton-quitar-flotante {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 44px;
    height: 44px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 50%;
    background: rgba(13, 14, 18, 0.7);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
}

/* ---------- Vista previa de archivo ---------- */
.vista-previa-archivo {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    border: 1px solid var(--c-borde);
    border-radius: 18px;
    background: var(--c-superficie);
}

.archivo-tile {
    flex: none;
    width: 56px;
    height: 68px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.archivo-tile.tono-pdf {
    background: rgba(255, 90, 110, 0.14);
    color: #ff7a8a;
}

.archivo-tile.tono-doc {
    background: rgba(86, 140, 255, 0.16);
    color: #7fa8ff;
}

.archivo-tile.tono-zip {
    background: rgba(245, 184, 61, 0.16);
    color: #f5b83d;
}

.archivo-detalles {
    flex: 1;
    min-width: 0;
}

.archivo-detalles h4 {
    margin: 0;
    font-size: 14.5px;
    font-weight: 700;
    line-height: 1.35;
    word-break: break-word;
    color: var(--c-texto);
}

.archivo-detalles p {
    margin: 4px 0 0;
    font-size: 12.5px;
    color: var(--c-suave);
}

.boton-quitar {
    flex: none;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--c-suave);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
}

/* ---------- Título y descripción ---------- */
.tarjeta-campos {
    margin: 20px 16px 0;
    background: var(--c-superficie);
    border: 1px solid var(--c-borde);
    border-radius: 16px;
    overflow: hidden;
}

.campo {
    --background: transparent;
    --padding-start: 16px;
    --inner-padding-end: 16px;
    --padding-top: 8px;
    --padding-bottom: 8px;
    --border-width: 0;
}

.campo ion-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--c-suave);
}

.campos-divisor {
    height: 1px;
    background: var(--c-borde);
}

/* ---------- Visibilidad ---------- */
.seccion-visibilidad {
    margin: 24px 16px 0;
}

.etiqueta-seccion {
    margin: 0 0 10px;
    font-size: 17px;
    font-weight: 700;
    color: var(--c-texto);
}

.grupo-visibilidad {
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: transparent;
}

.opcion-visibilidad {
    --background: var(--c-superficie);
    --padding-start: 14px;
    --inner-padding-end: 14px;
    --min-height: 64px;
    --border-width: 0;
    border: 1.5px solid var(--c-borde);
    border-radius: 14px;
    transition: border-color 0.18s ease, background-color 0.18s ease;
}

.opcion-visibilidad.seleccionada {
    --background: var(--c-acento-tinte);
    border-color: var(--c-acento);
}

.opcion-visibilidad ion-radio {
    --color: var(--c-suave);
    --color-checked: var(--c-acento);
}

.visibilidad-icono {
    width: 40px;
    height: 40px;
    margin-right: 12px;
    border-radius: 12px;
    background: var(--c-superficie-2);
    color: var(--c-acento);
    display: flex;
    align-items: center;
    justify-content: center;
}

.opcion-visibilidad.seleccionada .visibilidad-icono {
    background: var(--c-acento);
    color: var(--c-sobre-acento);
}

.opcion-visibilidad h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--c-texto);
}

.opcion-visibilidad p {
    margin: 2px 0 0;
    font-size: 12px;
    color: var(--c-suave);
    white-space: normal;
}

/* ---------- Barra de publicar ---------- */
.barra-publicar {
    margin-top: 24px;
    padding: 0 16px calc(16px + env(safe-area-inset-bottom));
}

.boton-publicar {
    --border-radius: 14px;
    height: 52px;
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    text-transform: none;
    letter-spacing: 0;
}

.texto-ayuda {
    margin: 8px 0 0;
    text-align: center;
    font-size: 12px;
    color: var(--c-suave);
}
</style>