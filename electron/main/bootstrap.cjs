const { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } = require('electron')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const fsp = require('node:fs/promises')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const RUNTIME_HOME = process.env.DSH_RUNTIME_HOME || path.join(os.homedir(), '.gzh-harness')
const NODE_BIN = path.join(RUNTIME_HOME, 'node24', 'bin', 'node')
const DSH_BIN = path.join(RUNTIME_HOME, 'dsh-runtime', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const DSH_HOME = path.join(RUNTIME_HOME, 'dsh-runtime', '.dsh-home')
const HOST = '127.0.0.1'
const DEV_URL = process.env.VITE_DEV_SERVER_URL
const RENDERER_HTML = path.join(__dirname, '../../dist/index.html')
const PRELOAD_DESKTOP = path.join(__dirname, 'preload-desktop.cjs')

let win = null
let dshChild = null
let dshOrigin = null
let shortcutPersistence = null

// Mirror official apps/desktop/src/keybindings.ts: device-local shortcut preferences
// with the official transaction coordinator so desktop plugin boot succeeds.
async function initShortcutPersistence() {
  const protocol = path.join(RUNTIME_HOME, 'dsh-runtime', 'node_modules', '@deepseek-ai',
    'dsh-client-shortcuts', 'lib', 'protocol.js')
  if (!fs.existsSync(protocol)) return
  const { ShortcutPersistence } = await import(pathToFileURL(protocol).href)
  const file = path.join(app.getPath('userData'), 'keybindings.json')
  const platform = process.platform === 'darwin' ? 'macos' : process.platform === 'win32' ? 'windows' : 'linux'
  shortcutPersistence = new ShortcutPersistence({
    read: async () => {
      try { return await fsp.readFile(file, 'utf8') }
      catch (error) { if (error.code === 'ENOENT') return null; throw error }
    },
    write: async raw => {
      const tmp = `${file}.${process.pid}.tmp`
      await fsp.writeFile(tmp, raw, { mode: 0o600 })
      await fsp.rename(tmp, file)
    },
  }, 'desktop', platform, false, snapshot => {
    if (win && !win.isDestroyed()) win.webContents.send('dsh-desktop:shortcuts-changed', snapshot)
  })
}

function portAvailable(port) {
  return new Promise(resolve => {
    const server = net.createServer()
    server.once('error', () => resolve(false))
    server.once('listening', () => server.close(() => resolve(true)))
    server.listen(port, HOST)
  })
}

async function findPort(start) {
  for (let port = start; port < start + 10; port++) {
    if (await portAvailable(port)) return port
  }
  return start
}

/** Boot the official `dsh web` runtime and resolve its one-time login URL. */
function startDshWeb() {
  if (!fs.existsSync(NODE_BIN) || !fs.existsSync(DSH_BIN)) return Promise.resolve(null)
  if (dshChild && !dshChild.killed) return Promise.resolve(null)

  return findPort(Number(process.env.DSH_PORT || 3080)).then(port => new Promise(resolve => {
    const proc = spawn(NODE_BIN, [
      DSH_BIN, 'web', '--no-open', '--host', HOST, '--port', String(port),
    ], {
      cwd: path.join(RUNTIME_HOME, 'dsh-runtime'),
      env: {
        ...process.env,
        DSH_HOME,
        PATH: `${path.join(RUNTIME_HOME, 'node24', 'bin')}:${process.env.PATH ?? ''}`,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    dshChild = proc

    let done = false
    const finish = url => {
      if (done) return
      done = true
      clearTimeout(timer)
      resolve(url)
    }
    const timer = setTimeout(() => finish(null), 60000)
    const onData = buf => {
      const match = buf.toString().match(/https?:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)
      if (match) finish(match[0])
    }
    proc.stdout.on('data', onData)
    proc.stderr.on('data', onData)
    proc.once('exit', () => finish(null))
    proc.once('error', () => finish(null))
  }))
}

function stopDshWeb() {
  if (dshChild && !dshChild.killed) dshChild.kill()
  dshChild = null
}

// Desktop bridge matching apps/desktop/src/preload-app.ts (official desktop shell).
ipcMain.handle('desktop:boot-ready', () => ({
  injections: [],
  streamBaseUrl: dshOrigin ?? undefined,
}))
ipcMain.handle('desktop:boot-failed', (_event, message) => {
  console.error('[desktop] web boot failed:', message)
})
ipcMain.handle('desktop:pick-dir', async () => {
  if (!win) return null
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory', 'createDirectory'],
  })
  return result.canceled ? null : result.filePaths[0] ?? null
})
ipcMain.handle('desktop:device-info', () => {
  const fields = {
    platform: process.platform,
    os: `${os.type()} ${os.release()}`,
    app_arch: process.arch,
    cpu: os.cpus()[0]?.model ?? '',
    memory_gib: (os.totalmem() / 1024 ** 3).toFixed(1),
  }
  return Object.entries(fields)
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${key}=${value}`)
    .join(';')
})
ipcMain.handle('desktop:has-api-key', () => Boolean(process.env.DEEPSEEK_API_KEY))
ipcMain.on('desktop:onboarding-active', () => {})
ipcMain.on('desktop:native-theme', (_event, source) => {
  if (source === 'system' || source === 'light' || source === 'dark') nativeTheme.themeSource = source
})
ipcMain.handle('desktop:locale-bootstrap', () => ({
  languages: [app.getLocale()],
  preference: null,
}))

// Desktop keyboard & shortcut preference bridge (official preload-app.ts contract).
ipcMain.handle('dsh-desktop:shortcuts-get', (_event, definitions) => {
  if (!shortcutPersistence) throw new Error('desktop shortcuts unavailable')
  shortcutPersistence.setDefinitions(definitions)
  return shortcutPersistence.readCurrent()
})
ipcMain.handle('dsh-desktop:shortcuts-edit', (_event, edit, revision) => {
  if (!shortcutPersistence) throw new Error('desktop shortcuts unavailable')
  return shortcutPersistence.edit(edit, revision)
})
ipcMain.handle('dsh-desktop:shortcuts-recording', () => {})
ipcMain.handle('dsh-desktop:shortcuts-close-window', () => {
  if (win && !win.isDestroyed()) win.close()
})

async function createWindow() {
  await initShortcutPersistence()
  win = new BrowserWindow({
    title: 'DeepSeek Harness',
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    ...(process.platform === 'darwin'
      ? {
        titleBarStyle: 'hiddenInset',
        trafficLightPosition: { x: 16, y: 18 },
        vibrancy: 'sidebar',
        visualEffectState: 'active',
        backgroundColor: '#00000000',
        acceptFirstMouse: true,
      }
      : { frame: false }),
    webPreferences: {
      preload: PRELOAD_DESKTOP,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      webviewTag: true,
    },
  })

  const sendFullscreen = () => {
    if (!win || win.isDestroyed()) return
    win.webContents.send('desktop:fullscreen', win.isFullScreen())
  }
  win.on('enter-full-screen', sendFullscreen)
  win.on('leave-full-screen', sendFullscreen)
  win.webContents.on('did-finish-load', sendFullscreen)

  const dshUrl = await startDshWeb()
  if (dshUrl) {
    dshOrigin = new URL(dshUrl).origin
    await win.loadURL(dshUrl)
  } else if (DEV_URL) {
    dshOrigin = new URL(DEV_URL).origin
    await win.loadURL(DEV_URL)
  } else {
    dshOrigin = null
    await win.loadFile(RENDERER_HTML)
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) shell.openExternal(url)
    return { action: 'deny' }
  })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.whenReady().then(createWindow)
  app.on('window-all-closed', () => {
    win = null
    stopDshWeb()
    if (process.platform !== 'darwin') app.quit()
  })
  app.on('before-quit', stopDshWeb)
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow()
  })
}
