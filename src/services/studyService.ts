import { api } from './api';
import type { FinishPayload, StudyCalendar, StudyPage, StudyPreferences, StudyRanking, StudySession, StudySummary } from '@/types/study';
export const studyService = {
    async preferences(): Promise<StudyPreferences> { return (await api.get('/pomodoro/preferences')).data.data; },
    async savePreferences(data: Partial<StudyPreferences>): Promise<StudyPreferences> { return (await api.put('/pomodoro/preferences', data)).data.data; },
    async start(uuid: string, task_id: number | null, activity: string, mesa?: string): Promise<StudySession> {
        return (await api.post('/pomodoro/start', { uuid_cliente: uuid, task_id, activity: activity || null, ...(mesa ? { mesa } : {}) })).data.data;
    },
    async finish(payload: FinishPayload): Promise<StudySession> { return (await api.post('/pomodoro/complete', payload)).data.data; },
    async active(): Promise<StudySession | null> { return (await api.get('/pomodoro/active')).data.data; },
    async activeSnapshot(): Promise<{ session: StudySession | null; serverNow: string }> {
        const response = (await api.get('/pomodoro/active')).data;
        return { session: response.data, serverNow: response.server_now };
    },
    async summary(): Promise<StudySummary> { return (await api.get('/pomodoro/stats')).data.data; },
    async calendar(weeks = 18): Promise<StudyCalendar | null> {
        const data = (await api.get('/pomodoro/calendar', { params: { weeks } })).data.data;
        if (!data?.from) return null;
        return { ...data, days: Array.isArray(data.days) ? {} : data.days, top: data.top ?? [] }; // PHP manda [] cuando no hay días
    },
    /** Cuánta gente más está en enfoque ahora: solo el número */
    async others(): Promise<number> { return Number((await api.get('/pomodoro/now')).data.data?.others) || 0; },
    async history(page = 1): Promise<StudyPage> { return (await api.get('/pomodoro/sessions', { params: { page } })).data.data; },
    async ranking(period = 'week', scope = 'global'): Promise<StudyRanking> {
        return (await api.get('/pomodoro/leaderboard', { params: { period, scope } })).data.data;
    },
};
