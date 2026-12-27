<template><ion-page class="estudio" :class="{ 'estudio--enfocado': enfocado }"><ion-content><StudyHub /></ion-content></ion-page></template>
<script setup lang="ts">
import { IonPage, IonContent } from '@ionic/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { study } from '@/utils/useStudy'
import StudyHub from '@/components/study/StudyHub.vue'
const route = useRoute()
const enfocado = computed(() => (!route.query.tab || route.query.tab === 'focus') && study.timer.phase === 'focus' && ['running', 'paused'].includes(study.timer.status))
</script>
