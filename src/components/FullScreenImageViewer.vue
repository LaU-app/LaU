<template>
    <ion-modal
        :is-open="isOpen"
        :backdrop-dismiss="true"
        @willPresent="handleWillPresent"
        @didPresent="handleDidPresent"
        @didDismiss="handleDidDismiss"
        class="image-viewer-modal"
        :enter-animation="enterAnimation"
        :leave-animation="leaveAnimation"
    >
        <ion-content :scroll-y="false" class="viewer-content">
            <div class="modal-image-container" @click="handleContainerClick">
                <img v-if="isAmbientMode" :src="imageUrl" class="ambiente" alt="" aria-hidden="true" />

                <ion-button
                    class="close-image-btn"
                    :class="{ 'is-hidden': !showUI }"
                    aria-label="Cerrar imagen"
                    @click.stop="requestClose"
                >
                    <ion-icon :icon="closeOutline" slot="icon-only"></ion-icon>
                </ion-button>

                <img
                    v-if="activeSrc"
                    ref="draggableImage"
                    :src="activeSrc"
                    class="fullscreen-img"
                    alt="Imagen en pantalla completa"
                    @click.stop="handleImageClick"
                />

            </div>
        </ion-content>
    </ion-modal>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue';
import { IonModal, IonContent, IonButton, IonIcon, createGesture, createAnimation } from '@ionic/vue';
import { closeOutline } from 'ionicons/icons';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';
import { useAmbientMode } from '@/utils/useAmbientMode';

const { isAmbientMode } = useAmbientMode();

const props = defineProps({
    isOpen: { type: Boolean, required: true },
    imageUrl: { type: String, required: true }
});

const emit = defineEmits(['close']);

const draggableImage = ref(null);
const showUI = ref(true);
const activeSrc = ref('')
let clearSrcTimer = null
let gesture = null;
let isClosing = false;
let keyHandler = null;

const isDesktopViewport = () => window.matchMedia('(min-width: 768px)').matches;

const enterAnimation = (baseEl) => {
    const root = baseEl?.shadowRoot;
    const anim = createAnimation().addElement(baseEl).easing('cubic-bezier(0.2, 0.8, 0.2, 1)').duration(240);

    const backdrop = root?.querySelector('ion-backdrop');
    if (backdrop) {
        anim.addAnimation(
            createAnimation().addElement(backdrop).fromTo('opacity', '0.01', 'var(--backdrop-opacity)')
        );
    }

    const wrapper = root?.querySelector('.modal-wrapper');
    if (wrapper) {
        anim.addAnimation(
            createAnimation().addElement(wrapper).keyframes([
                { offset: 0, opacity: '0', transform: 'scale(0.94)' },
                { offset: 1, opacity: '1', transform: 'scale(1)' }
            ])
        );
    }

    return anim;
};

const leaveAnimation = (baseEl) => enterAnimation(baseEl).direction('reverse');

const destroyGesture = () => {
    if (gesture) {
        gesture.destroy();
        gesture = null;
    }
};

const detachKeyListener = () => {
    if (keyHandler) {
        window.removeEventListener('keydown', keyHandler);
        keyHandler = null;
    }
};

const cleanupBodyScrollLock = () => {
    const hasActiveOverlay = document.querySelector(
        'ion-modal.modal-default, ion-modal[is-open="true"], ion-alert, ion-action-sheet, ion-popover'
    );
    if (hasActiveOverlay) return;

    document.body.classList.remove('backdrop-no-scroll');
    document.body.style.removeProperty('overflow');
    document.body.style.removeProperty('pointer-events');
    document.documentElement.style.removeProperty('overflow');
};

const requestClose = () => {
    if (isClosing) return;
    isClosing = true;
    destroyGesture();
    detachKeyListener();
    emit('close');
};

const handleContainerClick = () => {
    if (isDesktopViewport()) {
        return; // En desktop solo cierra el backdrop, el botón X o Escape
    }
    toggleUI();
};


const toggleUI = async () => {
    showUI.value = !showUI.value;
    if (Capacitor.isNativePlatform()) {
        try {
            showUI.value ? await StatusBar.show() : await StatusBar.hide();
        } catch (e) {
            console.warn('StatusBar plugin no disponible', e);
        }
    }
};

const handleWillPresent = async () => {
    isClosing = false;
    if (draggableImage.value) {
        draggableImage.value.style.transition = 'none';
        draggableImage.value.style.transform = 'translateY(0px)';
    }
    if (Capacitor.isNativePlatform()) {
        try {
            await StatusBar.setStyle({ style: Style.Dark });
        } catch (e) {
            console.warn('Error al cambiar estilo de StatusBar', e);
        }
    }
};

const handleDidPresent = () => {
    initGesture();
    detachKeyListener();
    keyHandler = (e) => {
        if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', keyHandler);
};

watch(
  () => [props.isOpen, props.imageUrl],
  ([open, url]) => {
    if (open && url) {
      clearTimeout(clearSrcTimer)
      activeSrc.value = url
    }
  },
  { immediate: true }
)

const handleDidDismiss = async () => {
    destroyGesture();
    detachKeyListener();
    isClosing = false;
    showUI.value = true;

    if (draggableImage.value) {
        draggableImage.value.style.transition = 'none';
        draggableImage.value.style.transform = 'translateY(0px)';
    }

    if (Capacitor.isNativePlatform()) {
        try {
            await StatusBar.show();
            await StatusBar.setStyle({ style: Style.Default });
        } catch (e) {
            console.warn('StatusBar plugin no disponible', e);
        }
    }

    cleanupBodyScrollLock();
    if (props.isOpen) emit('close');

    clearTimeout(clearSrcTimer)
    clearSrcTimer = setTimeout(() => {
        if (!props.isOpen) activeSrc.value = ''
    }, 120)

    if (props.isOpen) emit('close')
};

const initGesture = () => {
    destroyGesture();
    if (!draggableImage.value || isDesktopViewport()) return;

    gesture = createGesture({
        el: draggableImage.value,
        gestureName: 'swipe-to-close',
        direction: 'y',
        onStart: () => {
            if (!draggableImage.value) return;
            draggableImage.value.style.transition = 'none';
            if (!showUI.value) showUI.value = true;
        },
        onMove: (detail) => {
            if (!draggableImage.value) return;
            draggableImage.value.style.transform = `translateY(${detail.deltaY}px)`;
        },
        onEnd: (detail) => {
            if (!draggableImage.value) return;
            draggableImage.value.style.transition = 'transform 0.2s ease-out';
            if (Math.abs(detail.deltaY) > 150) {
                const dir = detail.deltaY > 0 ? 1 : -1;
                draggableImage.value.style.transform = `translateY(${dir * 100}vh)`;
                requestClose();
            } else {
                draggableImage.value.style.transform = 'translateY(0px)';
            }
        }
    });
    gesture.enable(true);
};
const handleImageClick = () => {
    if (isDesktopViewport()) {
        return;
    }
    toggleUI();
};


onBeforeUnmount(() => {
    destroyGesture();
    detachKeyListener();
});
</script>

<style scoped>
.fullscreen-img,
.ambiente {
  color: transparent;
  font-size: 0;
}

ion-modal.image-viewer-modal {
    --background: rgba(9, 11, 18, 0.96);
    --backdrop-opacity: 0.72;
}

.viewer-content {
    --background: transparent;
}

.modal-image-container {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
}

.ambiente {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: blur(32px) saturate(1.3) brightness(0.45);
    transform: scale(1.2);
}

.fullscreen-img {
    max-width: 100vw;
    max-height: 100vh;
    object-fit: contain;
    user-select: none;
    z-index: 2;
    position: relative;
}

.close-image-btn {
    position: absolute;
    top: calc(16px + var(--ion-safe-area-top, 0px));
    right: 16px;
    z-index: 100;
    --background: rgba(26, 32, 44, 0.78);
    --border-radius: 50%;
    --padding-start: 0;
    --padding-end: 0;
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    margin: 0;
    opacity: 1;
    transition: opacity 0.2s ease, background 0.2s ease;
}

.close-image-btn.is-hidden {
    opacity: 0;
    pointer-events: none;
}

.close-image-btn ion-icon {
    color: #ffffff !important;
    font-size: 20px !important;
}

@media (min-width: 768px) {
    ion-modal.image-viewer-modal {
        --width: min(92vw, 1120px);
        --height: min(88vh, 820px);
        --border-radius: var(--lau-r-3, 22px);
        --box-shadow: var(--lau-sombra-3, 0 24px 64px -12px rgba(0, 0, 0, 0.75));
    }

    .modal-image-container {
        padding: 28px;
        box-sizing: border-box;
        cursor: default;
    }

    .fullscreen-img {
        max-width: 100%;
        max-height: 100%;
        border-radius: var(--lau-r-2, 14px);
        cursor: default;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
    }
}
</style>
