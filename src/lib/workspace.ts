export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: number
}

export interface Session {
  id: string
  title: string
  workspaceId: string
  groupId: string
  messages: Message[]
  createdAt: number
  updatedAt: number
}

export interface Workspace {
  id: string
  name: string
  path: string
}

export interface Group {
  id: string
  name: string
}

export interface AutomationTask {
  id: string
  name: string
  schedule: string
  enabled: boolean
}

export type ThemeMode = 'light' | 'dark' | 'system'
export type PermissionMode = 'workspace' | 'ask' | 'agent'
export type StepDisplay = 'standard' | 'detailed' | 'compact'
export type StepCollapse = 'never' | 'onFinish' | 'afterDelay'

export interface AgentPreset {
  id: string
  name: string
  desc: string
  enabled: boolean
}

export interface FeedbackItem {
  id: string
  content: string
  createdAt: number
}

export interface AppSettings {
  language: 'zh' | 'en'
  theme: ThemeMode
  fontSize: number
  defaultPermission: PermissionMode
  stepDisplay: StepDisplay
  stepCollapse: StepCollapse
  defaultModel: string
  agentPresets: AgentPreset[]
}

export interface HarnessState {
  workspaces: Workspace[]
  groups: Group[]
  sessions: Session[]
  activeSessionId: string
  activeWorkspaceId: string
  mode: 'standard' | 'plan' | 'fast'
  model: string
  tasks: AutomationTask[]
  enabledPlugins: string[]
  settings: AppSettings
  loggedIn: boolean
  feedback: FeedbackItem[]
}

export interface DirEntry {
  name: string
  isDir: boolean
  size: number
}

export interface HarnessAPI {
  isElectron: true
  windowControl: (action: 'minimize' | 'maximize' | 'close') => Promise<void>
  pickDir: () => Promise<string | null>
  readDir: (dirPath?: string) => Promise<{ path: string; entries: DirEntry[] }>
  readFile: (filePath: string) => Promise<{ content: string; truncated: boolean }>
  openPath: (targetPath: string) => Promise<string>
  openSettings: (json: string) => Promise<string>
  runCommand: (command: string, cwd?: string) => Promise<{ stdout: string; stderr: string; code: number }>
  getVersion: () => Promise<string>
  checkUpdate: () => Promise<string>
}

declare global {
  interface Window {
    harness?: HarnessAPI
  }
}

const STORAGE_KEY = 'deepseek-harness-state-v1'

export const MODELS = [
  'DeepSeek-V4.1-Flash High',
  'Claude Sonnet 4.5',
  'GPT-5.1',
]

export const PLUGINS = [
  { id: 'files', name: '工作区文件', desc: '读写会话工作区文件' },
  { id: 'terminal', name: '终端命令', desc: '在会话工作区运行命令' },
  { id: 'browser', name: '网页浏览', desc: '打开并预览网页' },
  { id: 'update', name: '自动更新', desc: '检查并安装新版本' },
]

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'zh',
  theme: 'system',
  fontSize: 14,
  defaultPermission: 'workspace',
  stepDisplay: 'standard',
  stepCollapse: 'never',
  defaultModel: MODELS[0],
  agentPresets: [
    { id: 'general', name: '通用助手', desc: '适用于日常对话与文件操作', enabled: true },
    { id: 'coder', name: '编码助手', desc: '侧重代码阅读、修改与终端命令', enabled: true },
    { id: 'research', name: '研究助手', desc: '侧重网页检索与资料整理', enabled: false },
  ],
}

const createId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

export function createSession(workspaceId: string, groupId = 'default', title = '新会话'): Session {
  const now = Date.now()
  return { id: createId(), title, workspaceId, groupId, messages: [], createdAt: now, updatedAt: now }
}

export function createMessage(role: Message['role'], content: string): Message {
  return { id: createId(), role, content, createdAt: Date.now() }
}

export function defaultState(): HarnessState {
  const session = createSession('default', 'default', '新会话')
  return {
    workspaces: [{ id: 'default', name: '默认工作区', path: '' }],
    groups: [{ id: 'ungrouped', name: '未分组' }],
    sessions: [session],
    activeSessionId: session.id,
    activeWorkspaceId: 'default',
    mode: 'standard',
    model: MODELS[0],
    tasks: [],
    enabledPlugins: PLUGINS.map(p => p.id),
    settings: DEFAULT_SETTINGS,
    loggedIn: true,
    feedback: [],
  }
}

export function loadState(): HarnessState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<HarnessState>
    const base = defaultState()
    return {
      ...base,
      ...parsed,
      workspaces: parsed.workspaces?.length ? parsed.workspaces : base.workspaces,
      groups: parsed.groups?.length ? parsed.groups : base.groups,
      sessions: parsed.sessions?.length ? parsed.sessions : base.sessions,
      enabledPlugins: parsed.enabledPlugins ?? base.enabledPlugins,
      tasks: parsed.tasks ?? [],
      settings: {
        ...base.settings,
        ...parsed.settings,
        agentPresets: parsed.settings?.agentPresets?.length
          ? parsed.settings.agentPresets
          : base.settings.agentPresets,
      },
      loggedIn: parsed.loggedIn ?? true,
      feedback: parsed.feedback ?? [],
    }
  } catch {
    return defaultState()
  }
}

export function saveState(state: HarnessState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore quota errors
  }
}

export function getWorkspacePath(state: HarnessState): string | undefined {
  return state.workspaces.find(w => w.id === state.activeWorkspaceId)?.path
}

export function countTokens(text: string): number {
  return text.trim() ? Math.max(1, Math.round(text.length / 2.2)) : 1214
}

export { createId }
