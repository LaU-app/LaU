<template>
  <form @submit.prevent="handleSubmit" class="encuesta">
    <!-- Pregunta -->
    <section class="tarjeta tarjeta-pregunta">
      <span class="etiqueta">Pregunta</span>
      <ion-textarea
        v-model="form.question"
        aria-label="Pregunta de la encuesta"
        class="campo-pregunta"
        placeholder="¿Qué quieres preguntar a tu comunidad?"
        maxlength="255"
        :rows="2"
        :auto-grow="true"
      ></ion-textarea>
      <span class="contador contador-derecha">{{ form.question.length }}/255</span>
    </section>

    <!-- Opciones -->
    <section class="bloque">
      <div class="bloque-cabecera">
        <h2>Opciones</h2>
        <span class="chip-info">{{ form.options.length }} de 5 · mínimo 2</span>
      </div>

      <div class="lista-opciones">
        <div v-for="(option, index) in form.options" :key="index" class="opcion">
          <span class="opcion-numero">{{ index + 1 }}</span>
          <ion-input
            v-model="form.options[index].text"
            class="opcion-input"
            :aria-label="`Opción ${index + 1}`"
            :placeholder="`Opción ${index + 1}`"
            maxlength="100"
          ></ion-input>
          <span class="contador">{{ option.text.length }}/100</span>
          <button
            v-if="form.options.length > 2"
            type="button"
            class="opcion-quitar"
            :aria-label="`Quitar opción ${index + 1}`"
            @click="removeOption(index)"
          >
            <ion-icon :icon="close"></ion-icon>
          </button>
        </div>

        <button
          v-if="form.options.length < 5"
          type="button"
          class="boton-agregar"
          @click="addOption"
        >
          <ion-icon :icon="add"></ion-icon>
          Agregar opción
        </button>
      </div>
    </section>

    <!-- Duración -->
    <section class="bloque">
      <div class="bloque-cabecera">
        <h2>Duración</h2>
        <span class="nota">Máximo 72 horas</span>
      </div>

      <div class="chips" role="radiogroup" aria-label="Duración de la encuesta">
        <button
          v-for="d in duraciones"
          :key="d.horas"
          type="button"
          role="radio"
          class="chip"
          :class="{ activo: isDuracionActiva(d.horas) }"
          :aria-checked="isDuracionActiva(d.horas)"
          @click="elegirDuracion(d.horas)"
        >
          {{ d.label }}
        </button>
        <button
          type="button"
          role="radio"
          class="chip"
          :class="{ activo: personalizada }"
          :aria-checked="personalizada"
          @click="personalizada = true"
        >
          Otro
        </button>
      </div>

      <div v-if="personalizada" class="rango">
        <ion-range
          v-model="form.expires_in_hours"
          aria-label="Duración en horas"
          :min="1"
          :max="72"
          :step="1"
          :pin="true"
          color="primary"
        >
          <span slot="start" class="nota">1 h</span>
          <span slot="end" class="nota">72 h</span>
        </ion-range>
      </div>

      <p class="nota-cierre">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        La encuesta cerrará en {{ formatExpireTime(form.expires_in_hours) }}
      </p>
    </section>

    <!-- Visibilidad -->
    <section class="bloque">
      <div class="bloque-cabecera">
        <h2>Visibilidad</h2>
      </div>
      <div class="tarjeta fila-visibilidad">
        <span class="visibilidad-icono">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
            <path d="M16 5.5a3.2 3.2 0 010 6M18 14.3c2 .7 3.5 2.6 3.5 5.7" />
          </svg>
        </span>
        <div class="visibilidad-texto">
          <strong>Solo mis seguidores</strong>
          <small>Solo ellos podrán ver y votar</small>
        </div>
        <ion-toggle
           mode="ios" 
          :checked="soloSeguidores"
          aria-label="Solo mis seguidores"
          @ionChange="onToggleVisibilidad"
        ></ion-toggle>
      </div>
    </section>

    <!-- Acciones -->
    <div class="barra-acciones">
      <ion-button class="boton-cancelar" fill="outline" type="button" @click="goBack">
        Cancelar
      </ion-button>
      <ion-button
        class="boton-publicar"
        type="submit"
        :disabled="isSubmitting || !isFormValid"
      >
        <ion-spinner v-if="isSubmitting" name="crescent" slot="start"></ion-spinner>
        {{ isSubmitting ? 'Creando...' : 'Publicar encuesta' }}
      </ion-button>
    </div>
  </form>

  <!-- Error message -->
  <ion-alert
    :is-open="showError"
    header="Error"
    :message="errorMessage"
    :buttons="['OK']"
    @didDismiss="showError = false"
  ></ion-alert>

  <!-- Success message -->
  <ion-toast
    :is-open="showSuccess"
    message="¡Encuesta creada exitosamente!"
    :duration="2000"
    position="top"
    @didDismiss="showSuccess = false"
  ></ion-toast>
</template>

<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import {
  IonButton,
  IonIcon,
  IonInput,
  IonTextarea,
  IonToggle,
  IonRange,
  IonAlert,
  IonToast,
  IonSpinner,
} from "@ionic/vue";
import { close, add } from "ionicons/icons";
import pollsService from "@/services/pollsService";

const router = useRouter();

const form = ref({
  question: "",
  options: [
    { text: "" },
    { text: "" },
  ],
  expires_in_hours: 24,
  visibility: "public",
});

const isSubmitting = ref(false);
const showError = ref(false);
const showSuccess = ref(false);
const errorMessage = ref("");

// Duraciones rápidas. "Otro" muestra el slider para elegir cualquier hora (1-72).
const duraciones = [
  { horas: 1, label: "1 h" },
  { horas: 6, label: "6 h" },
  { horas: 24, label: "24 h" },
  { horas: 72, label: "3 días" },
];
const personalizada = ref(false);

const isDuracionActiva = (horas) =>
  !personalizada.value && form.value.expires_in_hours === horas;

const elegirDuracion = (horas) => {
  personalizada.value = false;
  form.value.expires_in_hours = horas;
};

// Visibilidad: el toggle es booleano, el formulario guarda 'followers' | 'public'
const soloSeguidores = computed(() => form.value.visibility === "followers");

const onToggleVisibilidad = (event) => {
  form.value.visibility = event.detail.checked ? "followers" : "public";
};

const isFormValid = computed(() => {
  if (!form.value.question.trim()) return false;
  if (form.value.options.length < 2) return false;
  if (form.value.options.length > 5) return false;
  return form.value.options.every((opt) => opt.text.trim().length > 0);
});

const goBack = () => {
  router.back();
};

const addOption = () => {
  if (form.value.options.length < 5) {
    form.value.options.push({ text: "" });
  }
};

const removeOption = (index) => {
  if (form.value.options.length > 2) {
    form.value.options.splice(index, 1);
  }
};

const formatExpireTime = (hours) => {
  if (hours < 24) {
    return `${hours} hora${hours !== 1 ? "s" : ""}`;
  }
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  let result = `${days} día${days !== 1 ? "s" : ""}`;
  if (remainingHours > 0) {
    result += ` y ${remainingHours} hora${remainingHours !== 1 ? "s" : ""}`;
  }
  return result;
};

const handleSubmit = async () => {
  if (!isFormValid.value) return;

  isSubmitting.value = true;

  const response = await pollsService.createPoll(
    form.value.question,
    form.value.options,
    form.value.expires_in_hours,
    form.value.visibility
  );

  isSubmitting.value = false;

  if (response.success) {
    showSuccess.value = true;
    setTimeout(() => {
      router.push({
        path: "/tabs/tab1",
        state: { pollCreated: true },
      });
    }, 1500);
  } else {
    errorMessage.value = response.error || "Error al crear la encuesta";
    showError.value = true;
  }
};
</script>

<style scoped>
/* ---------- Tokens (usan las variables de Ionic y caen a la paleta oscura) ---------- */
.encuesta {
  --c-superficie: var(--ion-card-background, #16181f);
  --c-superficie-2: var(--ion-color-step-100, #1d2029);
  --c-borde: var(--ion-border-color, var(--ion-color-step-150, #23262f));
  --c-texto: var(--ion-text-color, #f2f4f8);
  --c-suave: var(--ion-color-medium, #9aa1b2);
  --c-acento: var(--ion-color-primary, #6e9bff);
  --c-acento-tinte: rgba(var(--ion-color-primary-rgb, 110, 155, 255), 0.16);
  --c-sobre-acento: var(--ion-color-primary-contrast, #0d0e12);

  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 4px 0 8px;
  color: var(--c-texto);
}

/* ---------- Bloques y tarjetas ---------- */
.tarjeta {
  background: var(--c-superficie);
  border: 1px solid var(--c-borde);
  border-radius: 16px;
}

.bloque-cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.bloque-cabecera h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.nota {
  font-size: 12px;
  color: var(--c-suave);
}

.contador {
  font-size: 12px;
  color: var(--c-suave);
  white-space: nowrap;
}

.contador-derecha {
  display: block;
  text-align: right;
}

/* ---------- Pregunta ---------- */
.tarjeta-pregunta {
  padding: 14px 16px 10px;
}

.etiqueta {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--c-suave);
}

.campo-pregunta {
  --padding-start: 0;
  --padding-end: 0;
  --padding-top: 0;
  --padding-bottom: 0;
  --background: transparent;
  margin-top: 6px;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.35;
  min-height: 52px;
}

/* ---------- Opciones ---------- */
.chip-info {
  font-size: 12px;
  font-weight: 600;
  color: var(--c-suave);
  background: var(--c-superficie);
  border: 1px solid var(--c-borde);
  border-radius: 999px;
  padding: 4px 10px;
}

.lista-opciones {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opcion {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 0 8px 0 14px;
  background: var(--c-superficie);
  border: 1px solid var(--c-borde);
  border-radius: 14px;
}

.opcion:focus-within {
  border-color: var(--c-acento);
}

.opcion-numero {
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--c-acento-tinte);
  color: var(--c-acento);
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.opcion-input {
  --padding-start: 0;
  --padding-end: 0;
  --background: transparent;
  flex: 1;
  min-width: 0;
  font-size: 16px;
  font-weight: 500;
}

.opcion-quitar {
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
  font-size: 20px;
}

.boton-agregar {
  height: 52px;
  border: 1.5px dashed var(--c-borde);
  border-radius: 14px;
  background: transparent;
  color: var(--c-acento);
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

/* ---------- Duración ---------- */
.chips {
  display: flex;
  gap: 8px;
}

.chip {
  flex: 1;
  min-width: 0;
  height: 48px;
  border: 1px solid var(--c-borde);
  border-radius: 12px;
  background: var(--c-superficie);
  color: var(--c-texto);
  font-size: 14px;
  font-weight: 600;
}

.chip.activo {
  border-color: var(--c-acento);
  background: var(--c-acento-tinte);
  color: var(--c-acento);
  font-weight: 700;
}

.rango {
  margin-top: 8px;
}

.nota-cierre {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 10px 0 0;
  font-size: 13px;
  color: var(--c-suave);
}

/* ---------- Visibilidad ---------- */
.fila-visibilidad {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
}

.visibilidad-icono {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--c-acento-tinte);
  color: var(--c-acento);
  display: flex;
  align-items: center;
  justify-content: center;
}

.visibilidad-texto {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.visibilidad-texto strong {
  font-size: 15px;
  font-weight: 600;
}

.visibilidad-texto small {
  font-size: 12px;
  color: var(--c-suave);
}

/* ---------- Barra de acciones ---------- */
.barra-acciones {
  display: flex;
  gap: 12px;
  margin-top: 4px;
  padding: 0 0 calc(16px + env(safe-area-inset-bottom));
}

.boton-cancelar,
.boton-publicar {
  --border-radius: 14px;
  height: 52px;
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  text-transform: none;
  letter-spacing: 0;
}

.boton-cancelar {
  flex: 1;
}

.boton-publicar {
  flex: 1.4;
}

/* Foco visible para teclado */
.chip:focus-visible,
.boton-agregar:focus-visible,
.opcion-quitar:focus-visible {
  outline: 2px solid var(--c-acento);
  outline-offset: 2px;
}
</style>