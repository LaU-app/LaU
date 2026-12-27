import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, reactive, ref } from 'vue'
vi.mock('@/components/study/mesa/AccesoMesas.vue', () => ({ default: { template: '<i />' } })) // tiene sus propias pruebas
vi.mock('@ionic/vue', () => ({ IonIcon: { template: '<span />' }, IonModal: { template: '<div><slot /></div>' }, alertController: { create: vi.fn(async () => ({ present: vi.fn() })) } }))
vi.mock('@/services/tasksService', () => ({ default: { getTaskById: vi.fn(async () => ({ data: { completed_pomodoros: 1, estimated_pomodoros: 3 } })), getTasks: vi.fn(async () => ({ data: { data: [] } })) } }))
vi.mock('@/services/studyService', () => ({ studyService: { summary: vi.fn(async () => ({ today_seconds: 0 })), others: vi.fn(async () => 3) } }))
vi.mock('@/utils/escenas', () => ({ inundar: (_e: Event, _c: string, seguir: () => void) => seguir() }))
vi.mock('@/utils/useStudy', () => {
  const timer = reactive({ phase: 'focus', status: 'idle', duration: 1500, completed: 0, activity: '', taskId: null, startUuid: null, pending: null, session: null })
  return { study: {
    timer, preferences: reactive({ focus_minutes: 25, cycles_before_long_break: 4, daily_goal_minutes: 50 }), remaining: ref(1500), busy: ref(false), ready: ref(true), revision: ref(0), accountId: ref(1), summary: ref(null), notice: ref(''), error: ref(''),
    focusActive: computed(() => ['running', 'paused', 'recovery'].includes(timer.status)),
    start: vi.fn(), pause: vi.fn(), resume: vi.fn(), recover: vi.fn(), finish: vi.fn(), selectTask: vi.fn(), enableNotifications: vi.fn(), savePreferences: vi.fn(async () => true), setFocusMinutes: vi.fn(async () => true), dismissSummary: vi.fn(),
  } }
})
import StudyFocus from '@/components/study/StudyFocus.vue'
import { alertController } from '@ionic/vue'
import { study } from '@/utils/useStudy'
const sesion = study as any
describe('Study focus decisions', () => {
  beforeEach(() => { Object.assign(sesion.timer, { phase: 'focus', status: 'idle', taskId: null, activity: '', completed: 0 }); sesion.summary.value = null; vi.clearAllMocks() })
  const render = () => mount(StudyFocus, { global: { stubs: { IonIcon: true, RetratoFicha: true, RouterLink: { template: '<a><slot/></a>' } } } })
  const principal = (w: ReturnType<typeof render>) => w.findAll('.foco__principal')
  it('selects a task separately from starting and offers one primary action', async () => {
    sesion.timer.taskId = 42; sesion.timer.activity = 'Matemáticas'
    const wrapper = render()
    expect(wrapper.get('h1').text()).toBe('Matemáticas')
    expect(wrapper.get('[role="timer"]').attributes('aria-label')).toContain('25:00')
    expect(study.start).not.toHaveBeenCalled()
    expect(principal(wrapper)).toHaveLength(1)
    await principal(wrapper)[0].trigger('click')
    expect(study.start).toHaveBeenCalledOnce()
    expect(study.enableNotifications).not.toHaveBeenCalled()
    wrapper.unmount()
  })
  it('keeps running and paused controls unambiguous', async () => {
    sesion.timer.status = 'running'; const wrapper = render()
    const controles = () => wrapper.findAll('.foco__controles button').map(b => b.text())
    expect(controles()).toEqual(['Pausar', 'Reiniciar', 'Terminar antes'])
    await principal(wrapper)[0].trigger('click'); expect(study.pause).toHaveBeenCalledOnce()
    sesion.timer.status = 'paused'; await wrapper.vm.$nextTick()
    expect(controles()).toEqual(['Continuar', 'Reiniciar', 'Terminar antes'])
    await principal(wrapper)[0].trigger('click'); expect(study.resume).toHaveBeenCalledOnce()
    // Terminar o reiniciar pide confirmación: un toque de más no borra lo estudiado
    await wrapper.findAll('.foco__controles button')[2].trigger('click')
    expect(alertController.create).toHaveBeenCalledOnce(); expect(study.finish).not.toHaveBeenCalled()
    wrapper.unmount()
  })
  it('offers recovery in human language and calls the continuation action', async () => {
    sesion.timer.status = 'recovery'; const wrapper = render()
    expect(wrapper.text()).toContain('Tenés una sesión en curso')
    expect(wrapper.text()).not.toMatch(/estado local|dispositivo|sincroniz|API/i)
    expect(wrapper.find('[role="timer"]').exists()).toBe(false)
    await principal(wrapper)[0].trigger('click'); expect(study.recover).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
  it('chooses the minutes with the dial before starting, and saves them first', async () => {
    const wrapper = render(), dial = wrapper.get('[role="slider"]')
    expect(dial.attributes('aria-valuetext')).toBe('25 minutos')
    await dial.trigger('keydown', { key: 'ArrowUp' }); await dial.trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.get('[role="timer"]').attributes('aria-label')).toContain('35:00')
    expect(study.setFocusMinutes).not.toHaveBeenCalled()
    await principal(wrapper)[0].trigger('click')
    expect(study.setFocusMinutes).toHaveBeenCalledExactlyOnceWith(35)
    expect((study.setFocusMinutes as any).mock.invocationCallOrder[0]).toBeLessThan((study.start as any).mock.invocationCallOrder[0])
    wrapper.unmount()
  })
  it('turns a break into the next block with one tap and tells what the last one left', async () => {
    Object.assign(sesion.timer, { phase: 'short_break', status: 'running', completed: 1 })
    sesion.summary.value = { uuid: 'a', seconds: 1500, full: true, activity: '', completed: 1, task: null }
    const wrapper = render()
    expect(wrapper.find('[role="slider"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('¡Bloque completo!')
    await principal(wrapper)[0].trigger('click')
    expect(study.finish).toHaveBeenCalledOnce(); expect(study.start).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
