import { computed, reactive, ref } from 'vue';
import localforage from 'localforage';
import { App } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, NotificationType } from '@capacitor/haptics';
import { studyService } from '@/services/studyService';
import { closeInterval, DEFAULT_PREFERENCES, fixedDeadline, initialTimer, remainingAt, studiedSeconds } from './studyTimer';
import { cerrarAlarma, meTocaAvisar, mostrarAviso, permisoAvisos, programarAlarma, tituloPestana } from './estudio/alarma';
import { timbre, timbreActivo } from './estudio/audio';
import type { BlockSummary, StudyPreferences, TimerState } from '@/types/study';
const storage = localforage.createInstance({ name: 'LaU', storeName: 'study_v2' });
const timer = reactive(initialTimer());
const preferences = reactive<StudyPreferences>({ ...DEFAULT_PREFERENCES });
const busy = ref(false), ready = ref(false), error = ref(''), notice = ref(''), revision = ref(0);
const now = ref(Date.now());
const accountId = ref<number | null>(null);
const summary = ref<BlockSummary | null>(null);
let owner: number | null = null;
let chain: Promise<unknown> = Promise.resolve();
let interval: ReturnType<typeof setInterval> | null = null;
let appListener: PluginListenerHandle | null = null;
let foreground = true, lastTick = Date.now(), retryAt = 0;
const NOTIFICATION_ID = 83010;
const BREAK_NOTIFICATION_ID = 83011;
/** Pasadas tres horas sin estudiar, los ciclos hasta el descanso largo vuelven a empezar */
const CYCLE_GAP = 3 * 3600000;
// Otras pestañas del mismo navegador: sin esto, pausar en una no pausaba las demás y al final se sumaba tiempo que no se estudió
let tabs: BroadcastChannel | null = null;
function tellTabs() {
    tabs?.postMessage(JSON.parse(JSON.stringify({ owner, timer, preferences, summary: summary.value })));
}
function onTabs({ data }: MessageEvent) {
    // En fila con lo que esta pestaña esté haciendo; lo último que se guardó es lo que vale
    chain = chain.then(() => {
        if (!ready.value || !data || data.owner !== owner || owner !== userId()) return;
        Object.assign(timer, data.timer);
        Object.assign(preferences, data.preferences);
        summary.value = data.summary ?? null;
        now.value = Date.now();
        planWebAlarm();
    });
}
function userId(): number | null {
    const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    if (!token)
        return null;
    try {
        return JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null')?.id ?? null;
    }
    catch {
        return null;
    }
}
function message(e: unknown): string {
    const failure = e as {
        response?: {
            status?: number;
            data?: {
                message?: string;
            };
        };
        message?: string;
    };
    return failure.response?.data?.message || (e instanceof Error && !('isAxiosError' in e) ? e.message : '') || 'No pudimos conectar. Tu sesión se conserva en este dispositivo. Reintentá cuando tengas conexión.';
}
function serial<T>(action: () => Promise<T>): Promise<T | undefined> {
    const work = chain.then(async () => {
        busy.value = true;
        try {
            return await action();
        }
        catch (e) {
            error.value = message(e);
            return undefined;
        }
        finally {
            busy.value = false;
        }
    });
    chain = work;
    return work;
}
async function persist() {
    if (!owner || userId() !== owner)
        throw new Error('La cuenta cambió. Volvé a abrir Estudio.');
    await storage.setItem(`user:${owner}`, JSON.parse(JSON.stringify({ timer, preferences })));
    tellTabs();
}
/** En la web, el aviso y el fin de fase no dependen de que la pestaña esté a la vista */
function planWebAlarm() {
    if (Capacitor.isNativePlatform()) return;
    programarAlarma(timer.status === 'running' ? timer.deadline : null, () => {
        const late = timer.deadline ? Date.now() - timer.deadline : Infinity;
        // Si la computadora estuvo dormida no arranca sola: seguir es decisión de la persona
        if (timer.status === 'running' && remainingAt(timer, Date.now()) === 0) void serial(() => reconcile(late < 5000));
    });
}
/** Timbre y aviso al terminar una fase, si acaba de pasar */
function announce(phase: TimerState['phase'], deadline: number | null) {
    if (!deadline || Date.now() - deadline > 90000 || !meTocaAvisar(`${phase}:${deadline}`)) return;
    if (timbreActivo() && foregroundOrWeb()) timbre(phase === 'focus' ? 'focus' : 'break');
    if (!Capacitor.isNativePlatform())
        mostrarAviso(phase === 'focus' ? '¡Terminaste el bloque!' : 'Se terminó el descanso', phase === 'focus' ? 'Buen trabajo. Tomate un descanso.' : '¿Seguimos con otro bloque?');
}
const foregroundOrWeb = () => foreground || !Capacitor.isNativePlatform();
async function notifications() {
    if (!Capacitor.isNativePlatform())
        return planWebAlarm();
    try {
        await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }, { id: BREAK_NOTIFICATION_ID }] });
        if (timer.status !== 'running' || !timer.deadline || timer.deadline <= Date.now())
            return;
        if ((await LocalNotifications.checkPermissions()).display !== 'granted')
            return;
        const planned = [{ id: timer.phase === 'focus' ? NOTIFICATION_ID : BREAK_NOTIFICATION_ID,
                title: timer.phase === 'focus' ? '¡Bloque de enfoque terminado!' : 'Tu descanso terminó',
                body: timer.phase === 'focus' ? 'Buen trabajo. Tomate un descanso.' : 'Volvé a LaU para seguir estudiando.',
                schedule: { at: new Date(timer.deadline), allowWhileIdle: true } }];
        // En una mesa el descanso lo marca su reloj, no las preferencias propias
        if (timer.phase === 'focus' && !timer.session?.ends_at) {
            const long = (timer.completed + 1) % preferences.cycles_before_long_break === 0;
            const seconds = (long ? preferences.long_break_minutes : preferences.short_break_minutes) * 60;
            planned.push({ id: BREAK_NOTIFICATION_ID, title: 'Tu descanso terminó', body: 'Volvé a LaU para seguir estudiando.', schedule: { at: new Date(timer.deadline + seconds * 1000), allowWhileIdle: true } });
        }
        await LocalNotifications.schedule({ notifications: planned });
    }
    catch {
        notice.value = 'El temporizador sigue funcionando. No se pudo programar el aviso en este dispositivo.';
    }
}
async function syncPending() {
    if (!timer.pending || !owner || owner !== userId())
        return;
    const account = owner;
    let session;
    // Sin tiempo contado (se retomó en otro dispositivo y se cerró al instante) no hay nada que guardar: la API rechaza
    // un cierre «finished» vacío y la sesión quedaría en curso para siempre.
    if (timer.pending.status === 'finished' && !timer.pending.intervals.length)
        timer.pending.status = 'cancelled';
    try {
        session = await studyService.finish(timer.pending);
    } catch (failure) {
        const status = (failure as { response?: { status?: number } }).response?.status;
        if (status !== 404) throw failure;
        // A previous deployment may have created this session in the legacy table.
        // Keep the local record until the student explicitly decides to discard it.
        const active = await studyService.active();
        if (account !== userId()) return;
        if (!active || active.uuid_cliente !== timer.pending?.session_uuid)
            throw new Error('El bloque pendiente no existe en el registro actual. Podés descartarlo para iniciar otro enfoque.');
        throw failure;
    }
    if (account !== userId())
        return;
    const told = summary.value && summary.value.uuid === timer.pending?.session_uuid;
    if (told) summary.value = { ...summary.value!, task: session.task ?? null };
    timer.pending = null;
    error.value = '';
    // Si el resumen está a la vista, ya lo dice
    notice.value = session.status === 'cancelled' ? 'Bloque cancelado. Tus bloques anteriores se conservan.' : told ? '' : 'Tu tiempo de enfoque quedó guardado.';
    if (session.task?.status === 'completed') {
        timer.continueAfterBreak = false;
        timer.taskId = null;
        timer.activity = '';
        notice.value = told ? '' : '¡Completaste los pomodoros de tu tarea! Disfrutá el descanso y después elegí tu próxima meta.';
    }
    await persist();
    revision.value++;
}
async function syncActiveSession() {
    const active = await studyService.active();
    if (owner !== userId()) return;
    if (active) {
        if (timer.session?.uuid_cliente === active.uuid_cliente) return;
        Object.assign(timer, {
            session: active, status: 'recovery', phase: 'focus', taskId: active.task_id,
            activity: active.activity || active.task?.title || '', startUuid: null,
            deadline: null, segmentStart: null, intervals: [], pending: null,
            duration: active.target_seconds, remaining: active.target_seconds,
        });
        notice.value = '';
    } else if (timer.session || timer.status === 'recovery' || timer.startUuid) {
        Object.assign(timer, initialTimer());
        timer.duration = timer.remaining = preferences.focus_minutes * 60;
        notice.value = 'Esa sesión ya se cerró en otro dispositivo. Podés empezar un nuevo enfoque.';
    }
    await persist();
}
async function ensureAccount() {
    const id = userId();
    if (id === owner && ready.value)
        return;
    owner = id;
    accountId.value = id;
    revision.value++;
    ready.value = false;
    Object.assign(timer, initialTimer());
    Object.assign(preferences, DEFAULT_PREFERENCES);
    error.value = '';
    notice.value = '';
    summary.value = null;
    await notifications();
    if (!id)
        return;
    const saved = await storage.getItem<{
        timer: TimerState;
        preferences: StudyPreferences;
    }>(`user:${id}`);
    if (id !== userId())
        return;
    if (saved) {
        Object.assign(timer, saved.timer);
        Object.assign(preferences, saved.preferences);
    }
    ready.value = true;
    let failure: unknown = null;
    try {
        const p = await studyService.preferences();
        if (id !== userId()) return;
        Object.assign(preferences, p);
    } catch (e) { failure = e; }
    try { await syncPending(); } catch (e) { failure ??= e; }
    if (!timer.pending) {
        try { await syncActiveSession(); } catch (e) { failure ??= e; }
    }
    error.value = failure ? message(failure) : '';
    if (timer.status === 'idle' && timer.phase === 'focus')
        timer.duration = timer.remaining = preferences.focus_minutes * 60;
    await persist();
    await reconcile(false);
    await notifications();
}
/** Hasta cuándo corre: la hora de la mesa si la sesión tiene fin fijo; si no, lo que falta desde ahora */
function runUntil(own: number, at: number) {
    const fixed = fixedDeadline(timer.session, timer.serverOffset);
    timer.deadline = fixed ?? own;
    if (fixed !== null) timer.remaining = Math.max(0, Math.ceil((fixed - at) / 1000));
}
async function startFocus(mesa?: string) {
    if (!owner || !ready.value)
        return;
    await syncPending();
    if (timer.pending)
        return;
    if (timer.lastFocusEnd && Date.now() - timer.lastFocusEnd > CYCLE_GAP) timer.completed = 0;
    timer.startUuid ||= crypto.randomUUID();
    await persist(); // Retry a lost start response with exactly the same UUID.
    const account = owner;
    let session;
    try {
        session = await studyService.start(timer.startUuid, timer.taskId, timer.activity, mesa);
    }
    catch (failure) {
        const status = (failure as { response?: { status?: number } }).response?.status;
        if (status && [400, 401, 403, 404, 422].includes(status)) {
            // A definitive rejection did not start a block. Allow selecting another task.
            timer.startUuid = null;
            await persist();
        }
        else if (status === 409) {
            const active = await studyService.active();
            if (active && account === userId()) {
                timer.session = active;
                timer.startUuid = null;
                timer.status = 'recovery';
                timer.taskId = active.task_id;
                timer.activity = active.activity || active.task?.title || '';
                notice.value = '';
                await persist();
            }
            else if (!active && account === userId()) {
                timer.startUuid = null; // no había otra sesión: la mesa ya no estaba en enfoque
                await persist();
            }
        }
        throw failure;
    }
    if (account !== userId())
        return;
    if (session.status !== 'running') {
        timer.startUuid = null;
        await persist();
        throw new Error('Esta sesión ya terminó. Volvé a iniciar.');
    }
    const localStart = Date.now();
    Object.assign(timer, { continueAfterBreak: true, phase: 'focus', status: 'running', session, duration: session.target_seconds,
        remaining: session.target_seconds, intervals: [], serverOffset: Date.parse(session.started_at) - localStart,
        segmentStart: Date.parse(session.started_at) / 1000, startUuid: null });
    runUntil(localStart + session.target_seconds * 1000, localStart);
    summary.value = null;
    error.value = '';
    notice.value = '';
    await persist();
    await notifications();
}
async function finishFocus(cancelled = false, natural = false) {
    if (!timer.session)
        return;
    if (timer.status === 'running')
        closeInterval(timer, Date.now());
    const full = !cancelled && studiedSeconds(timer) === timer.duration, shared = Boolean(timer.session.ends_at);
    const end = timer.deadline ?? Date.now();
    timer.pending = { session_uuid: timer.session.uuid_cliente, status: cancelled ? 'cancelled' : 'finished', intervals: cancelled ? [] : [...timer.intervals] };
    const seconds = studiedSeconds(timer);
    if (full)
        timer.completed++;
    if (!cancelled && seconds > 0) {
        timer.lastFocusEnd = Math.min(end, Date.now());
        summary.value = { uuid: timer.session.uuid_cliente, seconds, full, activity: timer.taskId ? timer.activity : '', completed: timer.completed, task: null };
    }
    timer.session = null;
    timer.intervals = [];
    timer.segmentStart = null;
    timer.startUuid = null;
    if (natural && full && !shared) {
        const long = timer.completed % preferences.cycles_before_long_break === 0;
        timer.phase = long ? 'long_break' : 'short_break';
        timer.duration = timer.remaining = (long ? preferences.long_break_minutes : preferences.short_break_minutes) * 60;
        timer.deadline = end + timer.duration * 1000;
        timer.status = 'running';
    }
    else {
        timer.phase = 'focus';
        timer.status = 'idle';
        timer.deadline = null;
        timer.duration = timer.remaining = preferences.focus_minutes * 60;
    }
    await persist(); // Finalization and next phase are one durable snapshot before networking.
    await notifications();
    if (Capacitor.isNativePlatform() && foreground)
        Haptics.notification({ type: NotificationType.Success }).catch(() => { });
    await syncPending();
}
async function reconcile(autoStart: boolean) {
    if (!ready.value || owner !== userId())
        return;
    now.value = Date.now();
    if (timer.status !== 'running' || remainingAt(timer, now.value) > 0)
        return;
    announce(timer.phase, timer.deadline);
    if (timer.phase === 'focus') {
        await finishFocus(false, true);
        // Never manufacture subsequent focus cycles after suspension.
        if (timer.deadline && timer.deadline <= Date.now())
            await reconcile(false);
    }
    else {
        timer.phase = 'focus';
        timer.status = 'idle';
        timer.deadline = null;
        timer.duration = timer.remaining = preferences.focus_minutes * 60;
        notice.value = 'Descanso terminado. ¿Seguimos con otro bloque?';
        await persist();
        await notifications();
        if (autoStart && foreground && timer.continueAfterBreak)
            await startFocus();
    }
}
export const study = {
    timer, preferences, busy, ready, error, notice, revision, accountId, summary,
    remaining: computed(() => remainingAt(timer, now.value)),
    focusActive: computed(() => timer.status === 'running' || timer.status === 'paused' || timer.status === 'recovery'),
    initialize: () => serial(ensureAccount),
    selectTask: (taskId: number | null, activity = '') => serial(async () => {
        await ensureAccount();
        if (timer.status !== 'idle' || timer.phase !== 'focus' || timer.startUuid) {
            if (timer.taskId !== taskId)
                notice.value = 'Tu sesión sigue en curso. Terminala antes de elegir otra tarea.';
            return;
        }
        timer.taskId = taskId;
        timer.activity = activity;
        await persist();
    }),
    /** mesa: código de la mesa donde se estudia; el bloque termina cuando termina el de todos */
    start: (mesa?: string) => serial(async () => { await ensureAccount(); if (timer.status === 'idle')
        await startFocus(mesa); }),
    pause: () => serial(async () => {
        await reconcile(false);
        if (timer.status !== 'running')
            return;
        const at = Date.now();
        closeInterval(timer, at);
        timer.remaining = timer.phase === 'focus' && !timer.session?.ends_at ? timer.duration - studiedSeconds(timer) : remainingAt(timer, at);
        timer.status = 'paused';
        timer.deadline = null;
        await persist();
        await notifications();
    }),
    resume: () => serial(async () => {
        if (timer.status !== 'paused')
            return;
        const at = Date.now();
        // Align resumed intervals to whole server seconds; pauses are never counted.
        const serverSecond = Math.ceil((at + timer.serverOffset) / 1000);
        timer.segmentStart = timer.phase === 'focus' ? serverSecond : null;
        runUntil((timer.phase === 'focus' ? serverSecond * 1000 - timer.serverOffset : at) + timer.remaining * 1000, at);
        timer.status = 'running';
        if (timer.deadline! <= at) return finishFocus(false, true); // la mesa terminó mientras estabas en pausa
        await persist();
        await notifications();
    }),
    recover: () => serial(async () => {
        await ensureAccount();
        if (timer.status !== 'recovery') return;
        const account = owner;
        const { session, serverNow } = await studyService.activeSnapshot();
        if (account !== userId()) return;
        if (!session) {
            Object.assign(timer, initialTimer());
            timer.duration = timer.remaining = preferences.focus_minutes * 60;
            notice.value = 'Tu sesión ya terminó. Podés empezar un nuevo enfoque.';
            await persist();
            return;
        }
        // Only count intervals observed after this explicit continuation.
        // Historical wall time cannot tell us whether the student was paused.
        const offset = Date.parse(serverNow) - Date.now();
        if (!Number.isFinite(offset)) throw new Error('No pudimos continuar. Probá de nuevo.');
        const start = Math.ceil(Date.parse(serverNow) / 1000);
        Object.assign(timer, { session, taskId: session.task_id, activity: session.activity || session.task?.title || '',
            phase: 'focus', status: 'running', duration: session.target_seconds, remaining: session.target_seconds,
            intervals: [], segmentStart: start, serverOffset: offset, continueAfterBreak: true });
        runUntil(start * 1000 - offset + session.target_seconds * 1000, Date.now());
        error.value = ''; notice.value = '';
        await persist();
        await notifications();
    }),
    finish: (cancelled = false) => serial(async () => {
        if (timer.session)
            await finishFocus(cancelled);
        else if (!timer.startUuid) {
            timer.phase = 'focus';
            timer.status = 'idle';
            timer.deadline = null;
            timer.duration = timer.remaining = preferences.focus_minutes * 60;
            await persist();
            await notifications();
            await syncPending();
        }
    }),
    discardPending: () => serial(async () => {
        if (!timer.pending || !owner || owner !== userId()) return;
        const pending = timer.pending;
        const active = await studyService.active();
        if (active?.uuid_cliente === pending.session_uuid) {
            await studyService.finish({ session_uuid: pending.session_uuid, status: 'cancelled', intervals: [] });
        }
        timer.pending = null;
        await persist();
        await syncActiveSession();
        error.value = '';
        notice.value = 'Se descartó el bloque pendiente. Ya podés iniciar otro enfoque.';
        revision.value++;
    }),
    retry: () => serial(async () => {
        let failure: unknown = null;
        try { await syncPending(); } catch (e) { failure = e; }
        try { Object.assign(preferences, await studyService.preferences()); } catch (e) { failure ??= e; }
        if (!timer.pending) {
            try { await syncActiveSession(); } catch (e) { failure ??= e; }
        }
        if (timer.startUuid && !failure) await startFocus();
        await reconcile(false);
        if (failure) throw failure;
        if (!timer.pending) error.value = '';
    }),
    refreshRemote: (areas: string[] = []) => serial(async () => {
        await ensureAccount();
        let failure: unknown = null;
        if (areas.includes('preferences')) {
            try {
                Object.assign(preferences, await studyService.preferences());
                if (timer.status === 'idle' && timer.phase === 'focus')
                    timer.duration = timer.remaining = preferences.focus_minutes * 60;
            } catch (e) { failure = e; }
        }
        if (areas.includes('timer') && !timer.pending) {
            try { await syncActiveSession(); } catch (e) { failure ??= e; }
        }
        revision.value++;
        if (failure) throw failure;
        if (!timer.pending) error.value = '';
    }),
    savePreferences: (data: Partial<StudyPreferences>) => serial(async () => {
        const p = await studyService.savePreferences(data);
        Object.assign(preferences, p);
        if (timer.status === 'idle' && timer.phase === 'focus')
            timer.duration = timer.remaining = p.focus_minutes * 60;
        await persist();
        await notifications();
        error.value = '';
        revision.value++;
        return true;
    }),
    /** El dial: se ve al instante y se guarda como tu duración de siempre; si no se pudo guardar, vuelve a la anterior */
    setFocusMinutes: (minutes: number) => {
        const before = preferences.focus_minutes;
        const show = (n: number) => {
            preferences.focus_minutes = n;
            if (timer.status === 'idle' && timer.phase === 'focus') timer.duration = timer.remaining = n * 60;
        };
        show(minutes);
        return serial(async () => {
            try {
                Object.assign(preferences, await studyService.savePreferences({ focus_minutes: minutes }));
                show(preferences.focus_minutes);
                await persist();
                return true;
            } catch (e) { show(before); throw e; }
        });
    },
    dismissSummary: () => { summary.value = null; tellTabs(); },
    enableNotifications: () => serial(async () => {
        if (!Capacitor.isNativePlatform()) {
            const permiso = permisoAvisos();
            const final = permiso === 'default' ? await Notification.requestPermission() : permiso;
            notice.value = final === 'granted' ? 'Listo: te avisamos al terminar cada bloque.' : final === 'denied'
                ? 'El navegador tiene bloqueados los avisos de LaU. Podés permitirlos desde el candado de la dirección.' : 'Este navegador no muestra avisos. Igual suena el timbre al terminar.';
            return;
        }
        const result = await LocalNotifications.requestPermissions();
        notice.value = result.display === 'granted' ? 'Listo: te avisamos al terminar cada bloque.' : 'Podés habilitar los avisos desde los ajustes del teléfono.';
        await notifications();
    }),
};
const onVisibility = () => {
    foreground = document.visibilityState === 'visible';
    if (foreground)
        serial(async () => { await ensureAccount(); await reconcile(false); await syncPending(); });
};
const onOnline = () => { void study.retry(); };
const onAccount = () => { void study.initialize(); };
/** Con LaU en otra pestaña, el título cuenta cuánto falta */
function showTitle() {
    const left = remainingAt(timer, now.value);
    tituloPestana(timer.status === 'running' ? `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} ${timer.phase === 'focus' ? 'Enfoque' : 'Descanso'} en LaU` : null);
}
export async function startStudyRuntime() {
    if (interval)
        return;
    if (typeof BroadcastChannel !== 'undefined') {
        tabs = new BroadcastChannel('lau-estudio');
        tabs.onmessage = onTabs;
    }
    interval = setInterval(() => {
        const auto = Date.now() - lastTick < 5000;
        lastTick = Date.now();
        now.value = lastTick;
        if (!Capacitor.isNativePlatform()) showTitle();
        if (busy.value)
            return;
        if (owner !== userId() || !ready.value && userId()) {
            void study.initialize();
            return;
        }
        if (timer.status === 'running' && remainingAt(timer, now.value) === 0) {
            serial(() => reconcile(auto));
            return;
        }
        if (timer.pending && Date.now() > retryAt) {
            retryAt = Date.now() + 30000;
            serial(syncPending);
        }
    }, 500);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('study-account-changed', onAccount);
    if (Capacitor.isNativePlatform())
        appListener = await App.addListener('appStateChange', ({ isActive }) => {
            foreground = isActive;
            if (isActive)
                serial(async () => { await ensureAccount(); await reconcile(false); await syncPending(); });
        });
    await study.initialize();
}
export async function stopStudyRuntime() {
    if (interval)
        clearInterval(interval);
    interval = null;
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('study-account-changed', onAccount);
    tabs?.close();
    tabs = null;
    cerrarAlarma();
    tituloPestana(null);
    await appListener?.remove();
    appListener = null;
}
