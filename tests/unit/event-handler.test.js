import { describe, expect, it, vi } from 'vitest'
import EventHandler, { setEventBridge } from '../../js/src/dom/event-handler.js'

describe('event namespace isolation', () => {
  it.each(['click', 'selected'])('removes only the requested component namespace for %s', type => {
    const element = new EventTarget()
    const own = vi.fn()
    const similar = vi.fn()
    const unrelated = vi.fn()
    EventHandler.on(element, `${type}.super-select.base`, own)
    EventHandler.on(element, `${type}.super-select.extra`, similar)
    EventHandler.on(element, `${type}.application`, unrelated)

    EventHandler.off(element, '.super-select.base')
    for (const event of new Set([type, `${type}.super-select.base`, `${type}.super-select.extra`, `${type}.application`])) {
      element.dispatchEvent(new Event(event))
    }
    expect(own).not.toHaveBeenCalled()
    expect(similar).toHaveBeenCalledOnce()
    expect(unrelated).toHaveBeenCalledOnce()
    EventHandler.off(element, '.super-select')
    EventHandler.off(element, '.application')
  })

  it('matches namespace tokens when removing a native event type', () => {
    const element = new EventTarget()
    const own = vi.fn()
    const similar = vi.fn()
    EventHandler.on(element, 'click.super-select.base', own)
    EventHandler.on(element, 'click.super-select.bas', similar)
    EventHandler.off(element, 'click.super-select.base')
    element.dispatchEvent(new Event('click'))
    expect(own).not.toHaveBeenCalled()
    expect(similar).toHaveBeenCalledOnce()
    EventHandler.off(element, 'click')
  })

  it('keeps registrations of the same callback in separate namespaces independent', () => {
    const element = new EventTarget()
    const callback = vi.fn()
    EventHandler.on(element, 'click.application', callback)
    EventHandler.on(element, 'click.super-select.base', callback)
    EventHandler.off(element, 'click.super-select.base', callback)
    element.dispatchEvent(new Event('click'))
    expect(callback).toHaveBeenCalledOnce()
    EventHandler.off(element, 'click')
  })

  it('removes a one-off callback from its namespace without removing another registration', () => {
    const element = new EventTarget()
    const callback = vi.fn()
    EventHandler.one(element, 'click.super-select.base', callback)
    EventHandler.on(element, 'click.application', callback)
    element.dispatchEvent(new Event('click'))
    element.dispatchEvent(new Event('click'))
    expect(callback).toHaveBeenCalledTimes(3)
    EventHandler.off(element, 'click')
  })
})

describe('one-off registration isolation', () => {
  it('removes only itself when another namespace contains its namespace tokens', () => {
    const element = new EventTarget()
    const callback = vi.fn()
    EventHandler.one(element, 'click.super-select', callback)
    EventHandler.on(element, 'click.super-select.base', callback)
    element.dispatchEvent(new Event('click'))
    element.dispatchEvent(new Event('click'))
    expect(callback).toHaveBeenCalledTimes(3)
    EventHandler.off(element, 'click')
  })
})

describe('library events', () => {
  it('dispatches a bubbling, cancelable event with the payload as properties', () => {
    const element = new EventTarget()
    const listener = vi.fn(event => event.preventDefault())
    element.addEventListener('show.super-select', listener)
    const event = EventHandler.trigger(element, 'show.super-select', { relatedTarget: 'button', detailFree: true })
    expect(listener).toHaveBeenCalledOnce()
    expect(event).toMatchObject({ type: 'show.super-select', bubbles: true, cancelable: true, relatedTarget: 'button', detailFree: true })
    expect(event.defaultPrevented).toBe(true)
    expect(EventHandler.trigger(null, 'show.super-select')).toBeNull()
    element.removeEventListener('show.super-select', listener)
  })

  it('removes a one-off listener after the first event', () => {
    const element = new EventTarget()
    const callback = vi.fn()
    EventHandler.one(element, 'hidden.super-select', callback)
    EventHandler.trigger(element, 'hidden.super-select')
    EventHandler.trigger(element, 'hidden.super-select')
    expect(callback).toHaveBeenCalledOnce()
  })

  it('lets a generic bridge see namespaced events first and align cancelation and propagation', () => {
    const element = new EventTarget()
    const calls = []
    const prevented = vi.fn()
    let reply = { defaultPrevented: true }
    setEventBridge((target, name, detail) => {
      calls.push([target === element, name, detail])
      return reply
    })
    try {
      const native = vi.fn()
      element.addEventListener('hide.super-select', native)
      const first = EventHandler.trigger(element, 'hide.super-select', { reason: 'api' })
      expect(first.defaultPrevented).toBe(true)
      expect(first.bubbles).toBe(true)
      // A native listener that cancels the event reaches the bridged system too.
      reply = { preventDefault: prevented }
      element.addEventListener('hide.super-select', event => event.preventDefault(), { once: true })
      EventHandler.trigger(element, 'hide.super-select')
      expect(prevented).toHaveBeenCalledOnce()
      // Stopped propagation and immediate propagation in the other system.
      reply = { propagationStopped: true }
      expect(EventHandler.trigger(element, 'hide.super-select').bubbles).toBe(false)
      reply = { immediatePropagationStopped: true }
      EventHandler.trigger(element, 'hide.super-select')
      expect(native).toHaveBeenCalledTimes(3)
      // Plain DOM events are never bridged.
      EventHandler.trigger(element, 'click')
      expect(calls.map(([same, name]) => [same, name])).toEqual(Array(4).fill([true, 'hide.super-select']))
      expect(calls[0][2]).toEqual({ reason: 'api' })
    } finally {
      setEventBridge(null)
    }
  })
})
