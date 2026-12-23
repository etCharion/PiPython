import { useEffect, useState } from 'react'
import { padDriver } from './padDriver'
// The controller covers the window even where the browser has no full screen, for example on an iPhone.
export function useFullScreen(): [boolean, (on: boolean) => void] {
  const [full, set] = useState(false)
  useEffect(() => {
    const change = () => { if (!document.fullscreenElement) set(false) }
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  useEffect(() => {
    if (!full) return
    document.documentElement.classList.add('padOnly')
    // The screen of a phone would go dark while the thumbs rest on the sticks.
    let lamp: WakeLockSentinel | undefined, over = false
    const light = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then(l => { if (over) void l.release(); else lamp = l }).catch(() => {}) }
    light()
    document.addEventListener('visibilitychange', light)
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('.modal')) set(false) }
    window.addEventListener('keydown', escape)
    return () => {
      over = true
      void lamp?.release().catch(() => {})
      document.removeEventListener('visibilitychange', light)
      window.removeEventListener('keydown', escape)
      document.documentElement.classList.remove('padOnly')
      padDriver.rest()
    }
  }, [full])
  return [full, on => {
    set(on)
    if (!on) { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); return }
    // Turning the phone works only in full screen and only on Android.
    void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => (screen.orientation as any)?.lock?.('landscape')?.catch(() => {})).catch(() => {})
  }]
}
