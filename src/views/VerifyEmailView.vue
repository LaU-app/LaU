<template>
    <ion-page>
        <ion-content :fullscreen="true" class="verify-page">
            <div class="verify-container">
                <!-- Header -->
                <div class="verify-header">
                    <button type="button" class="back-button" aria-label="Volver" @click="logoutAndExit">
                        <ion-icon :icon="arrowBack"></ion-icon>
                    </button>
                </div>

                <div class="verify-content">
                    <!-- Ilustración -->
                    <div class="hero" aria-hidden="true">
                        <span class="ring ring-3"></span>
                        <span class="ring ring-2"></span>
                        <span class="ring ring-1"></span>
                        <img src="/LaU1.png" alt="" class="hero-logo" />
                        <span class="hero-badge">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
                                fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                                stroke-linejoin="round">
                                <rect x="3" y="5" width="18" height="14" rx="3" />
                                <path d="M3.5 7.5l8.5 6 8.5 -6" />
                            </svg>
                        </span>
                    </div>

                    <h2 class="title">Verifica tu correo</h2>
                    <p class="description">Enviamos un código de 6 dígitos a</p>
                    <span class="email-chip">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                            aria-hidden="true">
                            <rect x="3" y="5" width="18" height="14" rx="3" />
                            <path d="M3.5 7.5l8.5 6 8.5 -6" />
                        </svg>
                        {{ maskedEmail }}
                    </span>

                    <!-- Casillas del código -->
                    <div class="code-boxes" :class="{ shake: shaking }" role="group" aria-label="Código de verificación">
                        <input v-for="(d, i) in 6" :key="i" :ref="el => setBoxRef(el, i)" class="code-box"
                            :class="{ filled: digits[i] !== '', error: hasError, 'gap-after': i === 2 }" type="text"
                            inputmode="numeric" autocomplete="one-time-code" maxlength="1" :value="digits[i]"
                            :aria-label="`Dígito ${i + 1} de 6`" :disabled="verifying" @input="onInput(i, $event)"
                            @keydown="onKeydown(i, $event)" @paste.prevent="onPaste($event)"
                            @focus="$event.target.select()" />
                    </div>

                    <p v-if="errorText" class="error-text" role="alert">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                            aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8v4.5M12 16h.01" />
                        </svg>
                        <span>{{ errorText }}</span>
                    </p>

                    <ion-button expand="block" class="verify-button" :disabled="verifying || code.length < 6"
                        @click="verify">
                        <ion-spinner v-if="verifying" name="crescent"></ion-spinner>
                        <span v-else>Verificar</span>
                    </ion-button>

                    <!-- Reenviar -->
                    <div class="resend">
                        <p v-if="resendIn > 0" class="resend-wait">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                                fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"
                                aria-hidden="true">
                                <circle cx="12" cy="12" r="9" />
                                <path d="M12 7v5l3 2" />
                            </svg>
                            Podrás reenviar el código en <strong>{{ resendLabel }}</strong>
                        </p>
                        <ion-button v-else fill="clear" size="small" class="link-button" :disabled="sending"
                            @click="sendCode(true)">
                            <ion-spinner v-if="sending" name="crescent"></ion-spinner>
                            <span v-else>Reenviar código</span>
                        </ion-button>
                    </div>

                    <!-- Reporte (solo visual por ahora) -->
                    <div class="report-section">
                        <button type="button" class="report-toggle" :aria-expanded="showReport"
                            @click="showReport = !showReport">
                            <span class="report-toggle-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
                                    fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                                    stroke-linejoin="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="9" />
                                    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4 -1 .9 -1 1.7M12 17h.01" />
                                </svg>
                            </span>
                            <span class="report-toggle-text">¿No puedes verificar tu correo?</span>
                            <svg class="report-chevron" :class="{ abierto: showReport }"
                                xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
                                fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"
                                stroke-linejoin="round" aria-hidden="true">
                                <path d="M6 9l6 6 6-6" />
                            </svg>
                        </button>

                        <div v-if="showReport" class="report-box">
                            <p class="report-help">
                                Si tu correo ya no existe o no tienes acceso a él, cuéntanos qué pasó y
                                revisaremos tu caso.
                            </p>
                            <textarea v-model="reportText" class="report-textarea" rows="4" maxlength="500"
                                aria-label="Describe el problema" placeholder="Describe el problema..."></textarea>
                            <div class="report-meta">{{ reportText.length }}/500</div>
                            <ion-button expand="block" fill="outline" class="report-button"
                                :disabled="reportText.trim().length < 10" @click="submitReport">
                                Enviar reporte
                            </ion-button>
                        </div>
                    </div>

                    <button type="button" class="logout-link" @click="logoutAndExit">
                        <ion-icon :icon="logOutOutline"></ion-icon>
                        Cerrar sesión
                    </button>
                </div>
            </div>
        </ion-content>
    </ion-page>
</template>

<script>
import { IonPage, IonContent, IonButton, IonIcon, IonSpinner, toastController } from '@ionic/vue'
import { arrowBack, logOutOutline } from 'ionicons/icons'
import { AuthService } from '@/services/auth'
import api from '@/services/api'

export default {
    name: 'VerifyEmailView',
    components: { IonPage, IonContent, IonButton, IonIcon, IonSpinner },
    data() {
        return {
            arrowBack,
            logOutOutline,
            digits: ['', '', '', '', '', ''],
            boxes: [],
            verifying: false,
            sending: false,
            resendIn: 0,
            timer: null,
            errorText: '',
            hasError: false,
            shaking: false,
            showReport: false,
            reportText: '',
            email: ''
        }
    },
    computed: {
        code() {
            return this.digits.join('')
        },
        maskedEmail() {
            if (!this.email) return 'tu correo'
            if (this.email.includes('*')) return this.email // ya viene ofuscado del backend
            const [user, domain] = this.email.split('@')
            if (!domain) return this.email
            return `${user.slice(0, 2)}${'*'.repeat(Math.max(user.length - 2, 2))}@${domain}`
        },
        // 0:42 en vez de 42s
        resendLabel() {
            const m = Math.floor(this.resendIn / 60)
            const s = this.resendIn % 60
            return `${m}:${String(s).padStart(2, '0')}`
        }
    },
    // Hook de Ionic: se ejecuta cada vez que la página entra
    async ionViewWillEnter() {
        this.resetCode()
        this.email = this.getStoredEmail()
        if (!this.email) this.loadEmailFromProfile() // sin await: no bloquea el envío del código

        if (this.$route.query.sent === '1') {
            // Venimos del registro: el backend ya envió el código
            this.startCountdown(60)
        } else {
            // Venimos de un login / interceptor 403: pedimos un código nuevo
            await this.sendCode(false)
        }
        this.$nextTick(() => this.boxes[0]?.focus())
    },
    beforeUnmount() {
        clearInterval(this.timer)
    },
    methods: {
        // ---------- Datos del usuario ----------
        getStoredEmail() {
            // Ajusta esto a como tu AuthService guarda el usuario
            try {
                const u = AuthService.getUser?.()
                    || JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null')
                // Respaldo: correo enviado por la ruta (ej. /verify-email?sent=1&email=...)
                return u?.email || this.$route.query.email || ''
            } catch {
                return this.$route.query.email || ''
            }
        },

        // Respaldo: pedir el perfil al servidor si el usuario guardado no trae correo
        async loadEmailFromProfile() {
            try {
                const u = await AuthService.fetchProfile?.()
                if (u?.email) this.email = u.email
            } catch (_) { /* si falla, se muestra "tu correo" */ }
        },

        // ---------- Envío / reenvío ----------
        async sendCode(showToast = true) {
            if (this.sending) return
            this.sending = true
            this.errorText = ''
            try {
                const res = await api.sendEmailCode()
                if (res.data?.verified) return this.goHome()
                if (res.data?.email) this.email = res.data.email
                this.startCountdown(res.data?.resend_after || 60)
                this.resetCode()
                if (showToast) this.toast('Te enviamos un nuevo código', 'success-toast')
            } catch (e) {
                const data = e.response?.data
                if (e.response?.status === 429 && data?.retry_after) {
                    this.startCountdown(data.retry_after)
                } else {
                    this.toast(data?.message || 'No se pudo enviar el código', 'danger-toast')
                }
            } finally {
                this.sending = false
            }
        },

        startCountdown(seconds) {
            clearInterval(this.timer)
            this.resendIn = seconds
            this.timer = setInterval(() => {
                this.resendIn--
                if (this.resendIn <= 0) clearInterval(this.timer)
            }, 1000)
        },

        // ---------- Verificación ----------
        async verify() {
            if (this.code.length < 6 || this.verifying) return
            this.verifying = true
            this.errorText = ''
            this.hasError = false
            try {
                const res = await api.verifyEmailCode(this.code)
                if (res.data?.user) AuthService.setUser(res.data.user, true)
                await this.toast('¡Correo verificado!', 'success-toast', 1800)
                this.goHome()
            } catch (e) {
                const data = e.response?.data
                this.errorText = data?.errors?.code?.[0] || data?.message || 'No se pudo verificar el código'
                if (data?.attempts_remaining !== undefined) {
                    this.errorText += ` (${data.attempts_remaining} intentos restantes)`
                }
                if (data?.expired) this.resendIn = 0 // permite pedir uno nuevo ya
                this.triggerError()
            } finally {
                this.verifying = false
            }
        },

        goHome() {
            this.$router.replace('/tabs/tab1')
        },

        // ---------- Casillas ----------
        setBoxRef(el, i) {
            if (el) this.boxes[i] = el
        },
        onInput(i, e) {
            const v = e.target.value.replace(/\D/g, '').slice(-1)
            this.digits[i] = v
            e.target.value = v
            this.hasError = false
            if (v && i < 5) this.boxes[i + 1]?.focus()
            if (this.code.length === 6) this.verify()
        },
        onKeydown(i, e) {
            if (e.key === 'Backspace' && !this.digits[i] && i > 0) {
                this.digits[i - 1] = ''
                this.boxes[i - 1]?.focus()
            } else if (e.key === 'ArrowLeft' && i > 0) {
                this.boxes[i - 1]?.focus()
            } else if (e.key === 'ArrowRight' && i < 5) {
                this.boxes[i + 1]?.focus()
            }
        },
        onPaste(e) {
            const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6)
            if (!text) return
            text.split('').forEach((c, idx) => (this.digits[idx] = c))
            this.boxes[Math.min(text.length, 5)]?.focus()
            if (text.length === 6) this.verify()
        },
        resetCode() {
            this.digits = ['', '', '', '', '', '']
            this.errorText = ''
            this.hasError = false
        },
        triggerError() {
            this.hasError = true
            this.shaking = true
            setTimeout(() => {
                this.shaking = false
                this.resetCode()
                this.hasError = true
                this.boxes[0]?.focus()
            }, 450)
        },

        // ---------- Reporte (visual por ahora) ----------
        async submitReport() {
            // TODO: conectar con el endpoint de reportes cuando exista
            this.showReport = false
            this.reportText = ''
            await this.toast('Reporte enviado. Revisaremos tu caso.', 'success-toast', 2500)
        },

        // ---------- Salida ----------
        async logoutAndExit() {
            try {
                if (AuthService.logout) await AuthService.logout()
            } catch (_) { /* si falla el logout en el servidor, igual limpiamos local */ }
            localStorage.removeItem('auth_token')
            sessionStorage.removeItem('auth_token')
            this.$router.replace('/welcome')
        },

        async toast(message, cssClass, duration = 2500) {
            const t = await toastController.create({ message, duration, position: 'top', cssClass })
            await t.present()
        }
    }
}
</script>

<style scoped>
.verify-page {
    --background: #0f0f16;

    --morado: #8a2be2;
    --morado-claro: #b57bff;
    --morado-tinte: rgba(138, 43, 226, 0.16);
    --superficie: rgba(255, 255, 255, 0.05);
    --borde: rgba(255, 255, 255, 0.1);
    --texto-suave: rgba(255, 255, 255, 0.68);
}

.verify-container {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    padding: env(safe-area-inset-top) 1.25rem calc(1.5rem + env(safe-area-inset-bottom));
    max-width: 480px;
    margin: 0 auto;
}

/* ---------- Header ---------- */
.verify-header {
    display: flex;
    align-items: center;
    min-height: 56px;
}

.back-button {
    width: 44px;
    height: 44px;
    border: 1px solid var(--borde);
    border-radius: 50%;
    background: var(--superficie);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
}

/* ---------- Contenido ---------- */
.verify-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    flex: 1;
    padding-top: 0.75rem;
}

/* Ilustración con anillos */
.hero {
    position: relative;
    width: 168px;
    height: 168px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.5rem;
}

.ring {
    position: absolute;
    border-radius: 50%;
    background: var(--morado);
}

.ring-1 {
    width: 104px;
    height: 104px;
    opacity: 0.16;
}

.ring-2 {
    width: 136px;
    height: 136px;
    opacity: 0.09;
}

.ring-3 {
    width: 168px;
    height: 168px;
    opacity: 0.05;
    animation: latido 2.8s ease-in-out infinite;
}

.hero-logo {
    position: relative;
    width: 76px;
    height: auto;
    max-height: 76px;
    object-fit: contain;
}

.hero-badge {
    position: absolute;
    right: 30px;
    bottom: 26px;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 3px solid #0f0f16;
    background: var(--morado);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
}

@keyframes latido {

    0%,
    100% {
        transform: scale(1);
    }

    50% {
        transform: scale(1.06);
    }
}

.title {
    color: #fff;
    font-size: 1.65rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin: 0.5rem 0 0.4rem;
}

.description {
    color: var(--texto-suave);
    font-size: 0.95rem;
    line-height: 1.5;
    margin: 0 0 0.75rem;
}

.email-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 999px;
    background: var(--morado-tinte);
    border: 1px solid rgba(138, 43, 226, 0.35);
    color: #e6d3ff;
    font-size: 0.9rem;
    font-weight: 600;
    margin-bottom: 1.75rem;
    max-width: 100%;
    overflow-wrap: anywhere;
}

/* ---------- Casillas del código ---------- */
.code-boxes {
    display: flex;
    justify-content: center;
    gap: 8px;
    width: 100%;
    margin-bottom: 0.75rem;
}

.code-box {
    flex: 1;
    min-width: 0;
    max-width: 52px;
    height: 60px;
    border-radius: 14px;
    border: 1.5px solid var(--borde);
    background: var(--superficie);
    color: #fff;
    font-size: 1.6rem;
    font-weight: 700;
    text-align: center;
    outline: none;
    caret-color: var(--morado-claro);
    transition: border-color 0.18s, background 0.18s, box-shadow 0.18s;
}

/* separación visual 3 + 3 */
.code-box.gap-after {
    margin-right: 8px;
}

.code-box:focus {
    border-color: var(--morado);
    background: var(--morado-tinte);
    box-shadow: 0 0 0 4px rgba(138, 43, 226, 0.22);
}

.code-box.filled {
    border-color: rgba(181, 123, 255, 0.7);
    background: var(--morado-tinte);
}

.code-box.error {
    border-color: #ef4444;
    background: rgba(239, 68, 68, 0.12);
}

.code-box:disabled {
    opacity: 0.6;
}

.shake {
    animation: shake 0.45s;
}

@keyframes shake {

    0%,
    100% {
        transform: translateX(0);
    }

    20%,
    60% {
        transform: translateX(-8px);
    }

    40%,
    80% {
        transform: translateX(8px);
    }
}

.error-text {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    box-sizing: border-box;
    margin: 0.25rem 0 0.25rem;
    padding: 10px 12px;
    border-radius: 12px;
    background: rgba(239, 68, 68, 0.12);
    color: #fca5a5;
    font-size: 0.85rem;
    text-align: left;
}

.error-text svg {
    flex: none;
}

/* ---------- Botón verificar ---------- */
.verify-button {
    width: 100%;
    margin: 1rem 0 0;
    --background: var(--morado);
    --background-activated: #7522c4;
    --border-radius: 14px;
    height: 52px;
    font-size: 1rem;
    font-weight: 700;
    text-transform: none;
    letter-spacing: 0;
}

/* ---------- Reenviar ---------- */
.resend {
    margin-top: 0.75rem;
    min-height: 2.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
}

.resend-wait {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: var(--texto-suave);
    font-size: 0.85rem;
}

.resend-wait strong {
    color: #fff;
    font-variant-numeric: tabular-nums;
}

.link-button {
    --color: var(--morado-claro);
    font-weight: 700;
    text-transform: none;
    letter-spacing: 0;
}

/* ---------- Reporte ---------- */
.report-section {
    width: 100%;
    margin-top: 1rem;
    border: 1px solid var(--borde);
    border-radius: 16px;
    background: var(--superficie);
    overflow: hidden;
}

.report-toggle {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 14px;
    border: 0;
    background: transparent;
    color: #fff;
    font-size: 0.92rem;
    font-weight: 600;
    text-align: left;
}

.report-toggle-icon {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: var(--morado-tinte);
    color: var(--morado-claro);
    display: flex;
    align-items: center;
    justify-content: center;
}

.report-toggle-text {
    flex: 1;
}

.report-chevron {
    flex: none;
    color: var(--texto-suave);
    transition: transform 0.2s ease;
}

.report-chevron.abierto {
    transform: rotate(180deg);
}

.report-box {
    padding: 0 14px 14px;
    text-align: left;
    animation: fadeIn 0.3s ease-in-out;
}

.report-help {
    color: var(--texto-suave);
    font-size: 0.85rem;
    line-height: 1.45;
    margin: 0 0 0.75rem;
}

.report-textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 0.75rem;
    border-radius: 12px;
    border: 1px solid var(--borde);
    background: rgba(0, 0, 0, 0.25);
    color: #fff;
    font-size: 0.95rem;
    resize: none;
    outline: none;
    font-family: inherit;
}

.report-textarea:focus {
    border-color: var(--morado);
}

.report-meta {
    text-align: right;
    margin-top: 4px;
    font-size: 0.75rem;
    color: var(--texto-suave);
}

.report-button {
    margin-top: 0.5rem;
    --color: var(--morado-claro);
    --border-color: var(--morado);
    --border-radius: 12px;
    height: 48px;
    font-weight: 700;
    text-transform: none;
    letter-spacing: 0;
}

/* ---------- Cerrar sesión ---------- */
.logout-link {
    margin-top: auto;
    padding: 0 16px;
    min-height: 48px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    border: 0;
    background: transparent;
    color: var(--texto-suave);
    font-size: 0.9rem;
    font-weight: 600;
}

.logout-link ion-icon {
    font-size: 18px;
}

.back-button:focus-visible,
.report-toggle:focus-visible,
.logout-link:focus-visible {
    outline: 2px solid var(--morado-claro);
    outline-offset: 2px;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(8px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@media (prefers-reduced-motion: reduce) {

    .ring-3,
    .shake,
    .report-box {
        animation: none;
    }
}
</style>