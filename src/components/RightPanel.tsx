import { createElement, useEffect, useRef, useState } from 'react'
import { PLUGINS } from '@/lib/workspace'
import type { DirEntry, HarnessState } from '@/lib/workspace'
import {
  Check, ChevronDown, ChevronLeft, Compass, FileText, Folder, Globe,
  Grid, Maximize, PanelRight, Plus, Refresh, Terminal, Trash, X,
} from './icons'

export type RightView = 'start' | 'files' | 'terminal' | 'browser' | 'more' | 'plugins' | 'tasks'

interface RightPanelProps {
  view: RightView
  onViewChange: (view: RightView) => void
  onClose: () => void
  state: HarnessState
  workspacePath: string
  onTogglePlugin: (id: string) => void
  onAddTask: (name: string, schedule: string) => void
  onToggleTask: (id: string) => void
  onDeleteTask: (id: string) => void
  onCheckUpdate: () => void
  onWindowControl: (action: 'minimize' | 'maximize' | 'close') => void
}

const DEMO_ENTRIES: DirEntry[] = [
  { name: 'src', isDir: true, size: 0 },
  { name: 'electron', isDir: true, size: 0 },
  { name: 'package.json', isDir: false, size: 1024 },
  { name: 'README.md', isDir: false, size: 3139 },
]

interface TerminalLine {
  command: string
  output: string
  code?: number
}

const joinPath = (base: string, rel: string) => (base ? (rel ? `${base}/${rel}` : base) : rel)

const headerButton = 'flex h-7 w-7 items-center justify-center rounded-md text-[#8A909B] transition-colors hover:bg-black/[0.05] hover:text-[#30343B]'
const cardClass = 'group w-full cursor-pointer rounded-[16px] border border-[#E0E0E0] bg-white px-[18px] py-[10px] text-left shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-all hover:border-[#D3DCF0] hover:shadow-[0_4px_12px_rgba(16,24,40,0.07)]'

export function RightPanel({
  view, onViewChange, onClose, state, workspacePath, onTogglePlugin,
  onAddTask, onToggleTask, onDeleteTask, onCheckUpdate, onWindowControl,
}: RightPanelProps) {
  const isElectron = Boolean(window.harness?.isElectron)

  // File explorer state
  const [dirStack, setDirStack] = useState<string[]>([])
  const [entries, setEntries] = useState<DirEntry[]>(DEMO_ENTRIES)
  const [preview, setPreview] = useState<{ name: string; content: string; truncated: boolean } | null>(null)
  const [fileError, setFileError] = useState('')

  const currentDir = dirStack[dirStack.length - 1] ?? ''

  useEffect(() => {
    setDirStack([])
    setPreview(null)
    setFileError('')
  }, [workspacePath])

  useEffect(() => {
    if (view !== 'files' || !isElectron) {
      if (!isElectron) setEntries(DEMO_ENTRIES)
      return
    }
    let cancelled = false
    window.harness!.readDir(joinPath(workspacePath, currentDir))
      .then(res => { if (!cancelled) setEntries(res.entries) })
      .catch(err => { if (!cancelled) setFileError(String(err)) })
    return () => { cancelled = true }
  }, [view, currentDir, workspacePath, isElectron])

  const openEntry = async (entry: DirEntry) => {
    setFileError('')
    if (entry.isDir) {
      setPreview(null)
      setDirStack(prev => [...prev, entry.name])
      return
    }
    if (!isElectron) {
      setPreview({ name: entry.name, content: '在 Electron 桌面环境中可预览工作区文件。', truncated: false })
      return
    }
    try {
      const target = joinPath(workspacePath, [...dirStack, entry.name].join('/'))
      const res = await window.harness!.readFile(target)
      setPreview({ name: entry.name, ...res })
    } catch (err) {
      setFileError(String(err))
    }
  }

  // Terminal state
  const [cmd, setCmd] = useState('')
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const termEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines])

  const runCommand = async () => {
    const command = cmd.trim()
    if (!command || busy) return
    setCmd('')
    setHistory(prev => [command, ...prev])
    setHistoryIndex(-1)
    setBusy(true)
    try {
      const res = isElectron
        ? await window.harness!.runCommand(command, workspacePath)
        : { stdout: '终端命令需要在 Electron 桌面环境中运行。', stderr: '', code: 0 }
      setLines(prev => [...prev, { command, output: res.stdout + (res.stderr ? `\n${res.stderr}` : ''), code: res.code }])
    } catch (err) {
      setLines(prev => [...prev, { command, output: String(err), code: 1 }])
    } finally {
      setBusy(false)
    }
  }

  // Browser state
  const [url, setUrl] = useState('https://github.com')
  const [loadedUrl, setLoadedUrl] = useState('')
  const [browserError, setBrowserError] = useState('')

  // Tasks state
  const [taskName, setTaskName] = useState('')
  const [taskSchedule, setTaskSchedule] = useState('每天 09:00')

  const titles: Record<RightView, string> = {
    start: '开始', files: '工作区文件', terminal: '新建终端', browser: '浏览器',
    more: '更多工具', plugins: '插件', tasks: '自动化任务',
  }

  return (
    <aside className='flex h-full w-full flex-col border-l border-[#E0E0E0] bg-white'>
      {/* Header */}
      <div className='app-drag flex h-10 shrink-0 items-center justify-between px-3'>
        <button
          onClick={() => onViewChange('start')}
          className='flex items-center gap-1.5 rounded-md px-1 py-1 text-[12px] font-medium text-[#4B505A] hover:text-[#181A1F]'
        >
          {view === 'start' ? <Refresh size={13} /> : <ChevronLeft size={14} />}
          <span>{titles[view]}</span>
        </button>
        <div className='flex items-center gap-0.5'>
          <button className={headerButton} title='切换面板' onClick={() => onViewChange('start')}>
            <PanelRight size={14} />
          </button>
          <button className={headerButton} title='最大化窗口' onClick={() => onWindowControl('maximize')}>
            <Maximize size={13} />
          </button>
          <button className={headerButton} title='关闭面板' onClick={onClose}>
            <PanelRight size={14} />
          </button>
        </div>
      </div>

      {/* Start view */}
      {view === 'start' && (
        <div className='flex flex-1 flex-col overflow-y-auto px-6 pt-[155px]'>
          <div className='mb-[35px] flex justify-center'>
            <div className='flex h-[46px] w-[46px] items-center justify-center rounded-full border border-[#E5E5E5] bg-[#F7F7F8] text-[#B8BEC8] shadow-[0_1px_2px_rgba(16,24,40,0.03)]'>
              <Compass size={24} strokeWidth={1.4} />
            </div>
          </div>
          <div className='flex flex-col gap-[14px]'>
            <button className={`${cardClass} min-h-[66px]`} onClick={() => onViewChange('files')}>
              <div className='flex items-center gap-[14px]'>
                <span className='flex h-[18px] w-[18px] items-center justify-center text-[#EFA227]'>
                  <Folder size={18} fill='currentColor' strokeWidth={1.5} />
                </span>
                <span className='text-[13px] leading-[1.4] text-[#0F1115]'>工作区文件</span>
                <span className='ml-auto text-[10px] text-[#AEB4BE]'>⌘ P</span>
              </div>
              <p className='mt-[4px] pl-[32px] text-[11px] leading-[1.4] text-[#9AA0AA]'>浏览会话工作区的文件</p>
            </button>

            <button className={`${cardClass} min-h-[66px]`} onClick={() => onViewChange('terminal')}>
              <div className='flex items-center gap-[14px]'>
                <span className='flex h-[18px] w-[18px] items-center justify-center text-[#4B83F2]'>
                  <Terminal size={18} />
                </span>
                <span className='text-[13px] leading-[1.4] text-[#0F1115]'>新建终端</span>
                <ChevronDown size={12} className='text-[#AEB4BE]' />
                <span className='ml-auto text-[10px] text-[#AEB4BE]'>⌃ `</span>
              </div>
              <p className='mt-[4px] pl-[32px] text-[11px] leading-[1.4] text-[#9AA0AA]'>在会话工作区运行命令</p>
            </button>

            <button className={`${cardClass} min-h-[66px]`} onClick={() => onViewChange('browser')}>
              <div className='flex items-center gap-[14px]'>
                <span className='flex h-[18px] w-[18px] items-center justify-center text-[#4B83F2]'>
                  <Globe size={18} />
                </span>
                <span className='text-[13px] leading-[1.4] text-[#0F1115]'>浏览器</span>
                <span className='ml-auto text-[10px] text-[#AEB4BE]'>⌘ T</span>
              </div>
              <p className='mt-[4px] pl-[32px] text-[11px] leading-[1.4] text-[#9AA0AA]'>浏览网页</p>
            </button>

            <button className={`${cardClass} min-h-[56px]`} onClick={() => onViewChange('more')}>
              <div className='flex items-center gap-[14px]'>
                <span className='flex h-[18px] w-[18px] items-center justify-center text-[#7C828D]'>
                  <Grid size={15} />
                </span>
                <span className='text-[13px] leading-[1.4] text-[#0F1115]'>更多工具</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* File explorer */}
      {view === 'files' && (
        <div className='flex flex-1 flex-col overflow-hidden'>
          <div className='flex items-center gap-1 border-b border-[#ECEEF2] px-3 py-2 text-[11px] text-[#6E747F]'>
            <button onClick={() => setDirStack([])} className='hover:text-[#181A1F]'>工作区</button>
            {dirStack.map((part, i) => (
              <span key={i} className='flex items-center gap-1 truncate'>
                <span className='text-[#C4C9D2]'>/</span>
                <button
                  onClick={() => setDirStack(prev => prev.slice(0, i + 1))}
                  className='max-w-[80px] truncate hover:text-[#181A1F]'
                >
                  {part}
                </button>
              </span>
            ))}
          </div>
          {preview && (
            <div className='border-b border-[#ECEEF2] bg-[#FAFBFC] px-3 py-2'>
              <div className='mb-1 flex items-center justify-between'>
                <span className='truncate text-[11px] font-medium text-[#2A2E35]'>{preview.name}</span>
                <button className='text-[#9AA0AA] hover:text-[#30343B]' onClick={() => setPreview(null)}>
                  <X size={13} />
                </button>
              </div>
              <pre className='max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-4 text-[#5B626E]'>
                {preview.content}
                {preview.truncated ? '\n…（内容已截断）' : ''}
              </pre>
            </div>
          )}
          {fileError && <div className='px-3 py-2 text-[11px] text-red-500'>{fileError}</div>}
          <div className='flex-1 overflow-y-auto p-2'>
            {entries.map(entry => (
              <button
                key={entry.name}
                onClick={() => openEntry(entry)}
                className='flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] text-[#3A3F48] hover:bg-[#F3F5F9]'
              >
                {entry.isDir
                  ? <Folder size={14} className='shrink-0 text-[#EFA227]' />
                  : <FileText size={14} className='shrink-0 text-[#9AA0AA]' />}
                <span className='truncate'>{entry.name}</span>
                {!entry.isDir && (
                  <span className='ml-auto shrink-0 text-[10px] text-[#B5BBC5]'>
                    {entry.size > 1024 ? `${(entry.size / 1024).toFixed(1)}K` : entry.size}
                  </span>
                )}
              </button>
            ))}
            {entries.length === 0 && (
              <p className='px-2 py-4 text-center text-[11px] text-[#9AA0AA]'>空目录</p>
            )}
          </div>
        </div>
      )}

      {/* Terminal */}
      {view === 'terminal' && (
        <div className='flex flex-1 flex-col overflow-hidden bg-[#FCFCFD]'>
          <div className='flex-1 space-y-2 overflow-auto p-3 font-mono text-[11px] leading-5'>
            <div className='text-[#9AA0AA]'>deepseek harness terminal · 工作区命令</div>
            {lines.map((line, i) => (
              <div key={i}>
                <div className='text-[#4B83F2]'>$ {line.command}</div>
                {line.output && (
                  <pre className={`whitespace-pre-wrap break-all ${line.code ? 'text-[#D14343]' : 'text-[#3A3F48]'}`}>
                    {line.output}
                  </pre>
                )}
              </div>
            ))}
            <div ref={termEndRef} />
          </div>
          <div className='flex items-center gap-1 border-t border-[#ECEEF2] px-2.5 py-2'>
            <span className='font-mono text-[12px] text-[#4B83F2]'>$</span>
            <input
              value={cmd}
              onChange={e => setCmd(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') runCommand()
                if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  const next = Math.min(historyIndex + 1, history.length - 1)
                  if (next >= 0) { setHistoryIndex(next); setCmd(history[next]) }
                }
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  const next = historyIndex - 1
                  setHistoryIndex(next)
                  setCmd(next >= 0 ? history[next] : '')
                }
              }}
              placeholder={busy ? '执行中...' : '输入命令，如 ls / git status'}
              disabled={busy}
              className='min-w-0 flex-1 bg-transparent font-mono text-[11px] text-[#1F232A] outline-none placeholder:text-[#B0B6C0]'
            />
          </div>
        </div>
      )}

      {/* Browser */}
      {view === 'browser' && (
        <div className='flex flex-1 flex-col overflow-hidden'>
          <form
            onSubmit={e => {
              e.preventDefault()
              const target = url.trim()
              if (!target) return
              const normalized = target.startsWith('http') ? target : `https://${target}`
              setUrl(normalized)
              setLoadedUrl(normalized)
              setBrowserError('')
            }}
            className='flex items-center gap-1 border-b border-[#ECEEF2] px-2.5 py-2'
          >
            <input
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder='输入网址'
              className='min-w-0 flex-1 rounded-md bg-[#F4F6F9] px-2 py-1 text-[11px] text-[#30343B] outline-none focus:ring-1 focus:ring-[#C8D8FA]'
            />
            <button type='submit' className='rounded-md px-2 py-1 text-[11px] font-medium text-[#4B83F2] hover:bg-[#EEF3FF]'>
              打开
            </button>
          </form>
          <div className='flex items-center gap-1.5 border-b border-[#ECEEF2] px-3 py-1.5 text-[10px] text-[#9AA0AA]'>
            <span>快捷：</span>
            {['github.com', 'npmjs.com'].map(site => (
              <button
                key={site}
                onClick={() => { setUrl(`https://${site}`); setLoadedUrl(`https://${site}`); setBrowserError('') }}
                className='rounded bg-[#F3F5F9] px-1.5 py-0.5 hover:text-[#4B83F2]'
              >
                {site}
              </button>
            ))}
          </div>
          <div className='relative flex-1 overflow-hidden'>
            {isElectron && loadedUrl ? (
              createElement('webview', {
                src: loadedUrl,
                className: 'h-full w-full',
                allowpopups: 'true',
                onDidFailLoad: () => setBrowserError('页面加载失败，请检查网络或网址。'),
              })
            ) : (
              <div className='flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-[11px] text-[#9AA0AA]'>
                <Globe size={24} className='text-[#C8CDD6]' />
                <span>{isElectron ? '输入网址开始浏览' : '内置浏览器需在 Electron 桌面环境中使用'}</span>
                {browserError && <span className='text-red-500'>{browserError}</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* More tools */}
      {view === 'more' && (
        <div className='flex-1 space-y-3 overflow-y-auto p-3.5'>
          <button className={`${cardClass} flex items-center justify-between`} onClick={() => onViewChange('plugins')}>
            <span className='flex items-center gap-2 text-[12px] font-medium text-[#2A2E35]'>
              <Grid size={14} className='text-[#7C828D]' /> 插件管理
            </span>
            <span className='text-[11px] text-[#9AA0AA]'>{state.enabledPlugins.length}/{PLUGINS.length}</span>
          </button>
          <button className={`${cardClass} flex items-center justify-between`} onClick={() => onViewChange('tasks')}>
            <span className='flex items-center gap-2 text-[12px] font-medium text-[#2A2E35]'>
              <Refresh size={14} className='text-[#7C828D]' /> 自动化任务
            </span>
            <span className='text-[11px] text-[#9AA0AA]'>{state.tasks.length}</span>
          </button>
          <button className={`${cardClass} flex items-center justify-between`} onClick={onCheckUpdate}>
            <span className='flex items-center gap-2 text-[12px] font-medium text-[#2A2E35]'>
              <Refresh size={14} className='text-[#4B83F2]' /> 检查更新
            </span>
            <span className='text-[10px] text-[#AEB4BE]'>新版本</span>
          </button>
          <div className='rounded-xl border border-[#ECEEF2] bg-[#FAFBFC] p-3 text-[11px] leading-5 text-[#9AA0AA]'>
            <div className='font-medium text-[#4B505A]'>关于 deepseek HARNESS</div>
            <div className='mt-1'>Electron + Vite + React 工作区框架</div>
            <div>本地版本 v1.0.0 · 预览版</div>
          </div>
        </div>
      )}

      {/* Plugins */}
      {view === 'plugins' && (
        <div className='flex-1 space-y-2 overflow-y-auto p-3'>
          {PLUGINS.map(plugin => {
            const enabled = state.enabledPlugins.includes(plugin.id)
            return (
              <button
                key={plugin.id}
                onClick={() => onTogglePlugin(plugin.id)}
                className={cardClass}
              >
                <div className='flex items-center justify-between'>
                  <span className='text-[12px] font-medium text-[#2A2E35]'>{plugin.name}</span>
                  <span className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${enabled ? 'bg-[#4B83F2]' : 'bg-[#D8DCE4]'}`}>
                    <span className={`h-3 w-3 rounded-full bg-white transition-transform ${enabled ? 'translate-x-3' : ''}`} />
                  </span>
                </div>
                <p className='mt-1 text-[11px] text-[#9AA0AA]'>{plugin.desc}</p>
              </button>
            )
          })}
        </div>
      )}

      {/* Automation tasks */}
      {view === 'tasks' && (
        <div className='flex flex-1 flex-col overflow-hidden p-3'>
          <form
            onSubmit={e => {
              e.preventDefault()
              if (!taskName.trim()) return
              onAddTask(taskName.trim(), taskSchedule)
              setTaskName('')
            }}
            className='mb-3 space-y-1.5'
          >
            <input
              value={taskName}
              onChange={e => setTaskName(e.target.value)}
              placeholder='任务名称'
              className='h-8 w-full rounded-md border border-[#E5E7EB] px-2 text-[11px] outline-none focus:border-[#4B83F2]'
            />
            <div className='flex gap-1.5'>
              <input
                value={taskSchedule}
                onChange={e => setTaskSchedule(e.target.value)}
                placeholder='执行周期'
                className='h-8 min-w-0 flex-1 rounded-md border border-[#E5E7EB] px-2 text-[11px] outline-none focus:border-[#4B83F2]'
              />
              <button type='submit' className='flex h-8 w-8 items-center justify-center rounded-md bg-[#4B83F2] text-white hover:bg-[#3B73E3]'>
                <Plus size={14} />
              </button>
            </div>
          </form>
          <div className='flex-1 space-y-2 overflow-y-auto'>
            {state.tasks.map(task => (
              <div key={task.id} className='rounded-xl border border-[#E9EBEF] bg-white p-2.5'>
                <div className='flex items-center justify-between gap-1'>
                  <span className='truncate text-[12px] font-medium text-[#2A2E35]'>{task.name}</span>
                  <div className='flex shrink-0 items-center gap-0.5'>
                    <button
                      title={task.enabled ? '停用' : '启用'}
                      onClick={() => onToggleTask(task.id)}
                      className={`flex h-5 w-5 items-center justify-center rounded ${task.enabled ? 'text-[#4B83F2]' : 'text-[#C4C9D2]'}`}
                    >
                      <Check size={13} />
                    </button>
                    <button title='删除' onClick={() => onDeleteTask(task.id)} className='flex h-5 w-5 items-center justify-center rounded text-[#AEB4BE] hover:text-red-500'>
                      <Trash size={12} />
                    </button>
                  </div>
                </div>
                <p className='mt-1 text-[10px] text-[#9AA0AA]'>{task.schedule}</p>
              </div>
            ))}
            {state.tasks.length === 0 && (
              <p className='py-8 text-center text-[11px] text-[#B0B6C0]'>暂无自动化任务</p>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
