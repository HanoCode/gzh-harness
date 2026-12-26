const { contextBridge, ipcRenderer, webUtils } = require('electron')

// Mirrors official apps/desktop/src/preload-platform.ts:
// shared Web UI CSS scopes desktop-only layout and vibrancy rules on data-platform.
function markDocumentPlatform() {
  const mark = () => { document.documentElement.dataset.platform = process.platform }
  if (document.documentElement) mark()
  else window.addEventListener('DOMContentLoaded', mark)
}
markDocumentPlatform()

ipcRenderer.on('desktop:fullscreen', (_event, fullscreen) => {
  const root = document.documentElement
  if (!root) return
  if (fullscreen) root.dataset.fullscreen = 'true'
  else delete root.dataset.fullscreen
})

// Mirrors official apps/desktop/src/preload-theme.ts: native chrome and
// macOS vibrancy follow the app's theme preference.
function syncNativeTheme() {
  let sent
  const send = () => {
    const value = document.documentElement.getAttribute('data-ds-theme-source')
    if (value === null || value === sent) return
    sent = value
    ipcRenderer.send('desktop:native-theme', value)
  }
  const observe = () => {
    new MutationObserver(send).observe(document.documentElement, { attributeFilter: ['data-ds-theme-source'] })
    send()
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', observe, { once: true })
  else observe()
}
syncNativeTheme()

contextBridge.exposeInMainWorld('dshDesktopBoot', {
  ready: () => ipcRenderer.invoke('desktop:boot-ready'),
  failed: message => ipcRenderer.invoke('desktop:boot-failed', message),
})

const shortcutListeners = new Set()
let shortcutRevision = null
ipcRenderer.on('dsh-desktop:shortcuts-changed', (_event, snapshot) => {
  shortcutRevision = snapshot.revision
  for (const listener of shortcutListeners) listener(snapshot)
})

contextBridge.exposeInMainWorld('dshDesktop', {
  protocolVersion: 1,
  deviceInfo: () => ipcRenderer.invoke('desktop:device-info'),
  keyboard: {
    closeWindow: revision => ipcRenderer.invoke('dsh-desktop:shortcuts-close-window', revision),
    subscribe: listener => {
      const handle = (_event, input) => {
        if (input.kind === 'iframe') {
          const element = document.activeElement
          if (!(element instanceof HTMLIFrameElement) || !element.isConnected
            || !element.matches('iframe[data-sidebar-browser-frame], iframe[data-html-preview]')) return
          if (input.frameName === '' || element.name !== input.frameName) return
        }
        if (input.kind === 'webview') {
          const element = document.activeElement
          if (element?.matches('webview[data-sidebar-browser-frame]') !== true || !element.isConnected
            || input.frameName === '' || element.getAttribute('name') !== input.frameName) return
        }
        listener(input)
      }
      const onKeyDown = event => {
        if (shortcutRevision === null) return
        listener({
          kind: 'keyboard', frameName: '', revision: shortcutRevision, code: event.code,
          control: event.ctrlKey, alt: event.altKey, shift: event.shiftKey, meta: event.metaKey,
          repeat: event.repeat,
        })
      }
      ipcRenderer.on('dsh-desktop:shortcuts-input', handle)
      window.addEventListener('keydown', onKeyDown, true)
      return () => {
        ipcRenderer.off('dsh-desktop:shortcuts-input', handle)
        window.removeEventListener('keydown', onKeyDown, true)
      }
    },
  },
  shortcuts: {
    get: definitions => ipcRenderer.invoke('dsh-desktop:shortcuts-get', definitions),
    edit: (edit, revision) => ipcRenderer.invoke('dsh-desktop:shortcuts-edit', edit, revision),
    recording: active => ipcRenderer.invoke('dsh-desktop:shortcuts-recording', active),
    subscribe: listener => {
      shortcutListeners.add(listener)
      return () => { shortcutListeners.delete(listener) }
    },
  },
})

contextBridge.exposeInMainWorld('dshOnboarding', {
  hasApiKey: () => ipcRenderer.invoke('desktop:has-api-key'),
  setActive: active => { ipcRenderer.send('desktop:onboarding-active', active) },
})

contextBridge.exposeInMainWorld('__DSH_DIRECTORY_PICKER__', {
  pick: () => ipcRenderer.invoke('desktop:pick-dir'),
})

contextBridge.exposeInMainWorld('__DSH_HOST_PATHS__', {
  pathFor: file => webUtils.getPathForFile(file),
})

contextBridge.exposeInMainWorld('__DSH_LOCALE__', {
  read: () => ipcRenderer.invoke('desktop:locale-bootstrap'),
  onChange: () => {},
})
