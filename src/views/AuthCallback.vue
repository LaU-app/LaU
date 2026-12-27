<template>
    <MarcoEntrada :titulo="debugError ? 'No pudimos entrar' : 'Confirmando tu cuenta'" :texto="debugError || 'Un momento, ya casi.'">
        <p v-if="!debugError" style="margin-top: 24px" role="status"><IonSpinner name="crescent" aria-hidden="true" /><span class="solo-lector">Cargando</span></p>
        <button v-else type="button" class="lau-boton lau-boton--primario" style="margin-top: 24px" @click="goBack">Volver a entrar</button>
    </MarcoEntrada>
</template>

<script>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
// 2. Importamos los componentes esenciales de Ionic
import { IonSpinner } from '@ionic/vue';
import MarcoEntrada from '@/components/lau/MarcoEntrada.vue';
import { avisar } from '@/utils/useAvisos';
import oauthService from '../services/oauthServices';
import { AuthService } from '../services/auth';

export default {
    name: 'AuthCallback',
    // 3. Registramos los componentes
    components: {
        IonSpinner,
        MarcoEntrada
    },
    setup() {
        const router = useRouter();
        const debugError = ref(null);

        const goBack = () => router.replace('/login');

        onMounted(() => {
            const params = new URLSearchParams(window.location.search);
            const queryParams = Object.fromEntries(params.entries());

            if (queryParams.error) {
                debugError.value = queryParams.error === "access_denied" ? "Cancelaste el acceso. Podés intentarlo de nuevo." : "El proveedor no pudo confirmar tu cuenta.";
                return;
            }

            if (queryParams.code) {
                oauthService.listenForAuth(async (tokenData, err) => {
                    if (err) {
                        console.error("ERROR FINAL:", err);
                        debugError.value = err.message || "No pudimos confirmar tu cuenta.";
                        return;
                    }

                    try {
                        const provider = localStorage.getItem('auth_provider') || 'google';

                        const authData = await AuthService.socialLogin(provider, tokenData.accessToken);

                        // NUEVA LÓGICA: Evaluamos la respuesta del backend
                        if (authData.requires_registration) {
                            // Guardamos los datos de Google/Microsoft temporalmente
                            localStorage.setItem('social_temp_token', tokenData.accessToken);
                            localStorage.setItem('social_temp_provider', provider);
                            
                            // Tomar solo el primer nombre y primer apellido (formato hispano)
                            // Ejemplo: "MATEO ANDRÉ CANALES PINTO" -> "MATEO CANALES"
                            const fullName = authData.name || '';
                            const nameParts = fullName.trim().split(' ').filter(part => part.length > 0);
                            
                            let shortName;
                            if (nameParts.length >= 4) {
                                // 4 o más partes: primer nombre [0] + primer apellido [2]
                                shortName = `${nameParts[0]} ${nameParts[2]}`;
                            } else if (nameParts.length === 3) {
                                // 3 partes: primer nombre [0] + segundo apellido [2]
                                shortName = `${nameParts[0]} ${nameParts[2]}`;
                            } else if (nameParts.length === 2) {
                                // 2 partes: nombre [0] + apellido [1]
                                shortName = `${nameParts[0]} ${nameParts[1]}`;
                            } else {
                                // 1 parte o vacío: usar tal cual
                                shortName = fullName;
                            }
                            
                            localStorage.setItem('social_temp_name', shortName);
                            localStorage.setItem('social_temp_email', authData.email);
                            
                            // Si el backend identificó una universidad por el dominio, la guardamos
                            if (authData.universidad) {
                                localStorage.setItem('social_temp_universidad', JSON.stringify(authData.universidad));
                            }
                            
                            // Forzamos la redirección al registro
                            window.location.href = '/register';
                        } else {
                            // Login exitoso, ya tiene cuenta
                            avisar('Qué bueno verte');
                            window.location.href = '/tabs/tab1';
                        }

                    } catch (apiError) {
                        debugError.value = apiError.response?.data?.message || "LaU no respondió. Probá de nuevo.";
                    }
                });

                oauthService.handleCallback(queryParams);
            } else {
                debugError.value = "Este enlace no trae los datos de acceso. Empezá de nuevo desde Entrar.";
            }
        });

        return { debugError, goBack };
    }
}
</script>
