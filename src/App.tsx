import { useCallback, useEffect, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { MainStage } from '@/components/MainStage'
import { ConfirmModal, SettingsModal, TextModal, Toast, UserMenu } from '@/components/Overlays'
import { RightPanel, type RightView } from '@/components/RightPanel'
import { Sidebar } from '@/components/Sidebar'
import {
  createId, createMessage, createSession, getWorkspacePath,
  loadState, saveState,
} from '@/lib/workspace'
import type { AppSettings, DirEntry, HarnessState, Session } from '@/lib/workspace'

export default function App() {
  const [state, setState] = useState<HarnessState>(() => loadState())
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(280)
  const [rightOpen, setRightOpen] = useState(true)
  const [rightWidth, setRightWidth] = useState(300)
  const [rightView, setRightView] = useState<RightView>('start')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [workspaceFiles, setWorkspaceFiles] = useState<DirEntry[]>([])
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<Session | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => saveState(state), [state])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Theme: light / dark / follow system
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.appTheme =
        state.settings.theme === 'system' ? (media.matches ? 'dark' : 'light') : state.settings.theme
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [state.settings.theme])

  const activeWorkspacePath = getWorkspacePath(state) ?? ''

  useEffect(() => {
    if (!window.harness?.isElectron) return
    window.harness.readDir(activeWorkspacePath)
      .then(res => setWorkspaceFiles(res.entries))
      .catch(() => setWorkspaceFiles([]))
  }, [activeWorkspacePath])

  const activeSession = state.sessions.find(s => s.id === state.activeSessionId)

  const openRight = useCallback((view: RightView) => {
    setRightOpen(true)
    setRightView(view)
  }, [])

  const windowControl = useCallback((action: 'minimize' | 'maximize' | 'close') => {
    window.harness?.windowControl(action)
  }, [])

  const startResize = useCallback((side: 'left' | 'right') => (e: ReactMouseEvent) => {
    e.preventDefault()
    document.body.classList.add('is-resizing')
    const onMove = (ev: MouseEvent) => {
      if (side === 'left') {
        setSidebarWidth(Math.min(420, Math.max(220, ev.clientX)))
      } else {
        setRightWidth(Math.min(480, Math.max(240, window.innerWidth - ev.clientX)))
      }
    }
    const onUp = () => {
      document.body.classList.remove('is-resizing')
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('blur', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('blur', onUp)
  }, [])

  const newSession = useCallback(() => {
    const session = createSession(state.activeWorkspaceId)
    setState(prev => ({
      ...prev,
      sessions: [session, ...prev.sessions],
      activeSessionId: session.id,
      model: prev.settings.defaultModel,
    }))
  }, [state.activeWorkspaceId])

  const checkUpdate = useCallback(async () => {
    const result = await window.harness?.checkUpdate()
    setNotice(result || '当前为浏览器预览模式，更新检查需在 Electron 桌面环境中运行。')
  }, [])

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState(prev => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [])

  const openConfig = useCallback(async () => {
    if (!window.harness?.isElectron) {
      setNotice('打开配置文件需在 Electron 桌面环境中运行。')
      return
    }
    const file = await window.harness.openSettings(JSON.stringify(state.settings, null, 2))
    setNotice(`已打开配置文件：${file}`)
  }, [state.settings])

  const submitFeedback = useCallback((content: string) => {
    setState(prev => ({ ...prev, feedback: [...prev.feedback, { id: createId(), content, createdAt: Date.now() }] }))
    setFeedbackOpen(false)
    setNotice('反馈已提交，感谢你的建议。')
  }, [])

  const logout = useCallback(() => {
    setState(prev => ({ ...prev, loggedIn: false }))
    setLogoutOpen(false)
    setSettingsOpen(false)
    setNotice('已退出登录（本地预览账号）。')
  }, [])

  const login = useCallback(() => {
    setState(prev => ({ ...prev, loggedIn: true }))
    setUserMenuOpen(false)
    setNotice('已登录本地预览账号。')
  }, [])

  // Global shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (e.metaKey && key === 'p') {
        e.preventDefault()
        openRight('files')
      } else if (e.ctrlKey && e.key === '`') {
        e.preventDefault()
        openRight('terminal')
      } else if (e.metaKey && key === 't') {
        e.preventDefault()
        openRight('browser')
      } else if (e.metaKey && key === 'b') {
        e.preventDefault()
        setSidebarCollapsed(c => !c)
      } else if (e.metaKey && key === ',') {
        e.preventDefault()
        setUserMenuOpen(false)
        setSettingsOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openRight])

  const selectSession = (id: string) => setState(prev => ({ ...prev, activeSessionId: id }))

  const renameSession = (session: Session) => setRenameTarget(session)

  const submitRename = (title: string) => {
    const target = renameTarget
    setRenameTarget(null)
    if (!target) return
    setState(prev => ({
      ...prev,
      sessions: prev.sessions.map(s => s.id === target.id ? { ...s, title } : s),
    }))
  }

  const deleteSession = (id: string) => {
    setState(prev => {
      const remaining = prev.sessions.filter(s => s.id !== id)
      const sessions = remaining.length ? remaining : [createSession(prev.activeWorkspaceId)]
      return {
        ...prev,
        sessions,
        activeSessionId: prev.activeSessionId === id ? sessions[0].id : prev.activeSessionId,
      }
    })
  }

  const selectWorkspace = (id: string) => {
    setState(prev => {
      const sessions = prev.sessions.filter(s => s.workspaceId === id)
      const active = sessions.find(s => s.id === prev.activeSessionId)
        ? prev.activeSessionId
        : sessions[0]?.id ?? createSession(id).id
      return {
        ...prev,
        activeWorkspaceId: id,
        activeSessionId: active,
        sessions: sessions.length ? prev.sessions : [createSession(id), ...prev.sessions],
      }
    })
  }

  const addWorkspace = async () => {
    if (!window.harness?.isElectron) {
      setNotice('选择本地工作区目录需在 Electron 桌面环境中运行。')
      return
    }
    const dir = await window.harness.pickDir()
    if (!dir) return
    const name = dir.split(/[\\/]/).filter(Boolean).pop() ?? dir
    setState(prev => {
      const existing = prev.workspaces.find(w => w.path === dir)
      if (existing) return { ...prev, activeWorkspaceId: existing.id }
      const id = createId()
      const session = createSession(id)
      return {
        ...prev,
        workspaces: [...prev.workspaces, { id, name, path: dir }],
        sessions: [session, ...prev.sessions],
        activeWorkspaceId: id,
        activeSessionId: session.id,
      }
    })
  }

  const openWorkspace = async () => {
    if (!window.harness?.isElectron) {
      setNotice('打开工作区目录需在 Electron 桌面环境中运行。')
      return
    }
    await window.harness.openPath(activeWorkspacePath)
  }

  const sendMessage = (text: string) => {
    const command = text.startsWith('/') ? text.split(/\s/)[0] : null
    if (command === '/new') { newSession(); return }
    if (command === '/files') { openRight('files'); return }
    if (command === '/terminal') { openRight('terminal'); return }
    if (command === '/browser') { openRight('browser'); return }
    if (command === '/task') { openRight('tasks'); return }

    const userMsg = createMessage('user', text)
    const workspaceName = state.workspaces.find(w => w.id === state.activeWorkspaceId)?.name ?? '默认工作区'
    const reply = createMessage(
      'assistant',
      `已收到：${text}\n\n当前工作区：${workspaceName} · 模型：${state.model}\n这是本地布局预览，尚未接入 AI 后端。可使用右侧「工作区文件 / 新建终端 / 浏览器」操作本地工作区。`,
    )
    setState(prev => ({
      ...prev,
      sessions: prev.sessions.map(s => {
        if (s.id !== prev.activeSessionId) return s
        const messages = [...s.messages, userMsg, reply]
        return {
          ...s,
          title: s.messages.length === 0 ? text.slice(0, 24) : s.title,
          messages,
          updatedAt: Date.now(),
        }
      }),
    }))
  }

  return (
    <div className='flex h-screen w-screen overflow-hidden bg-white'>
      {!sidebarCollapsed && (
        <div className='relative h-full shrink-0' style={{ width: sidebarWidth }}>
          <Sidebar
            state={state}
            loggedIn={state.loggedIn}
            onOpenUserMenu={() => setUserMenuOpen(o => !o)}
            searchOpen={searchOpen}
            searchQuery={searchQuery}
            onSearchToggle={() => { setSearchOpen(o => !o); setSearchQuery('') }}
            onSearchChange={setSearchQuery}
            onNewSession={newSession}
            onSelectSession={selectSession}
            onRenameSession={renameSession}
            onDeleteSession={deleteSession}
            onSelectWorkspace={selectWorkspace}
            onAddWorkspace={addWorkspace}
            onOpenWorkspace={openWorkspace}
            onSelectNav={nav => openRight(nav)}
            onWindowControl={windowControl}
            onCollapse={() => setSidebarCollapsed(true)}
            onCheckUpdate={checkUpdate}
          />
          <div
            onMouseDown={startResize('left')}
            className='absolute inset-y-0 -right-[3px] z-20 w-[7px] cursor-col-resize hover:bg-[#4B83F2]/30'
          />
        </div>
      )}

      <MainStage
        state={state}
        session={activeSession}
        sidebarCollapsed={sidebarCollapsed}
        rightOpen={rightOpen}
        files={workspaceFiles}
        onToggleSidebar={() => setSidebarCollapsed(c => !c)}
        onToggleRightPanel={() => setRightOpen(o => !o)}
        onWorkspaceChange={selectWorkspace}
        onModeChange={mode => setState(prev => ({ ...prev, mode }))}
        onModelChange={model => setState(prev => ({ ...prev, model }))}
        onSend={sendMessage}
      />

      {rightOpen && (
        <div className='relative h-full shrink-0' style={{ width: rightWidth }}>
          <div
            onMouseDown={startResize('right')}
            className='absolute inset-y-0 -left-[3px] z-20 w-[7px] cursor-col-resize hover:bg-[#4B83F2]/30'
          />
          <RightPanel
          view={rightView}
          onViewChange={setRightView}
          onClose={() => setRightOpen(false)}
          state={state}
          workspacePath={activeWorkspacePath}
            onTogglePlugin={id => setState(prev => ({
              ...prev,
              enabledPlugins: prev.enabledPlugins.includes(id)
                ? prev.enabledPlugins.filter(p => p !== id)
                : [...prev.enabledPlugins, id],
            }))}
            onAddTask={(name, schedule) => setState(prev => ({
              ...prev,
              tasks: [...prev.tasks, { id: createId(), name, schedule, enabled: true }],
            }))}
            onToggleTask={id => setState(prev => ({
              ...prev,
              tasks: prev.tasks.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t),
            }))}
            onDeleteTask={id => setState(prev => ({
              ...prev,
              tasks: prev.tasks.filter(t => t.id !== id),
            }))}
            onCheckUpdate={checkUpdate}
            onWindowControl={windowControl}
          />
        </div>
      )}

      {userMenuOpen && (
        <UserMenu
          lang={state.settings.language}
          loggedIn={state.loggedIn}
          onSettings={() => { setUserMenuOpen(false); setSettingsOpen(true) }}
          onFeedback={() => { setUserMenuOpen(false); setFeedbackOpen(true) }}
          onLogout={() => { setUserMenuOpen(false); setLogoutOpen(true) }}
          onLogin={login}
          onClose={() => setUserMenuOpen(false)}
        />
      )}
      {settingsOpen && (
        <SettingsModal
          state={state}
          onChange={updateSettings}
          onOpenConfig={openConfig}
          onLogout={() => { setSettingsOpen(false); setLogoutOpen(true) }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {feedbackOpen && (
        <TextModal
          title={state.settings.language === 'en' ? 'Feedback' : '意见反馈'}
          lang={state.settings.language}
          placeholder={state.settings.language === 'en' ? 'Tell us what you think...' : '说说你的想法或遇到的问题...'}
          multiline
          confirmLabel={state.settings.language === 'en' ? 'Submit' : '提交'}
          onSubmit={submitFeedback}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
      {renameTarget && (
        <TextModal
          title='重命名会话'
          defaultValue={renameTarget.title}
          confirmLabel='保存'
          onSubmit={submitRename}
          onClose={() => setRenameTarget(null)}
        />
      )}
      {logoutOpen && (
        <ConfirmModal
          title='退出登录'
          message='退出后本地预览账号将显示为未登录，界面数据不会丢失。'
          confirmLabel='退出登录'
          onConfirm={logout}
          onClose={() => setLogoutOpen(false)}
        />
      )}
      {notice && <Toast message={notice} />}
    </div>
  )
}
