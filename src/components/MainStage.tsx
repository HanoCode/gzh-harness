import { useEffect, useRef, useState } from 'react'
import { countTokens, MODELS } from '@/lib/workspace'
import type { AppSettings, DirEntry, HarnessState, Session } from '@/lib/workspace'
import {
  ArrowUp, ChevronDown, CirclePlus, FishLogo, Folder, PanelLeft, PanelRight, Settings, Sliders,
} from './icons'

interface MainStageProps {
  state: HarnessState
  session: Session | undefined
  sidebarCollapsed: boolean
  rightOpen: boolean
  files: DirEntry[]
  onToggleSidebar: () => void
  onToggleRightPanel: () => void
  onWorkspaceChange: (id: string) => void
  onModeChange: (mode: HarnessState['mode']) => void
  onModelChange: (model: string) => void
  onSend: (text: string) => void
}

const COMMANDS = [
  { label: '/new', desc: '新建会话' },
  { label: '/files', desc: '打开工作区文件' },
  { label: '/terminal', desc: '打开终端' },
  { label: '/browser', desc: '打开浏览器' },
  { label: '/task', desc: '创建自动化任务' },
]

const STEP_LINES: Record<AppSettings['stepDisplay'], string[]> = {
  compact: ['读取工作区上下文'],
  standard: ['读取工作区上下文', '生成本地回执'],
  detailed: ['读取工作区上下文', '检查可用工具', '生成本地回执', '写入会话记录'],
}

function StepBlock({ display, collapse }: { display: AppSettings['stepDisplay']; collapse: AppSettings['stepCollapse'] }) {
  const lines = STEP_LINES[display]
  const body = (
    <div className='space-y-1'>
      {lines.map(line => (
        <div key={line} className='flex items-center gap-2 text-[11px] text-[#9AA0AA]'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#7BA3F5]' />
          {line}
        </div>
      ))}
    </div>
  )
  if (collapse === 'never') {
    return <div className='ml-[34px] mt-1'><div className='mb-1 text-[11px] text-[#B0B6C0]'>工作步骤</div>{body}</div>
  }
  return (
    <details className='ml-[34px] mt-1' open={collapse === 'afterDelay'}>
      <summary className='mb-1 cursor-pointer text-[11px] text-[#B0B6C0]'>工作步骤</summary>
      {body}
    </details>
  )
}

const MODES: { value: HarnessState['mode']; label: string }[] = [
  { value: 'standard', label: '标准模式' },
  { value: 'plan', label: '规划模式' },
  { value: 'fast', label: '快速模式' },
]

function Menu<T extends string>({
  icon, label, value, options, onChange,
}: {
  icon?: React.ReactNode
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className='relative' ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className='flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-[#6E747F] transition-colors hover:bg-black/[0.04]'
      >
        {icon}
        <span>{label}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className='absolute left-0 top-full z-20 mt-1 min-w-[160px] rounded-xl border border-[#E6E8EC] bg-white p-1 shadow-[0_8px_24px_rgba(16,24,40,0.1)]'>
          {options.map(opt => (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false) }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors hover:bg-[#F3F5F9] ${
                opt.value === value ? 'font-medium text-[#4B83F2]' : 'text-[#3A3F48]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function MainStage({
  state, session, sidebarCollapsed, rightOpen, files,
  onToggleSidebar, onToggleRightPanel, onWorkspaceChange, onModeChange,
  onModelChange, onSend,
}: MainStageProps) {
  const [draft, setDraft] = useState('')
  const [scope, setScope] = useState<'workspace' | 'ask' | 'agent'>(state.settings.defaultPermission)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messages = session?.messages ?? []
  const hasMessages = messages.length > 0

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  useEffect(() => {
    setScope(state.settings.defaultPermission)
  }, [state.settings.defaultPermission])

  const suggestion = (() => {
    const tail = draft.split(/\s/).pop() ?? ''
    if (tail.startsWith('/')) {
      return COMMANDS.filter(c => c.label.startsWith(tail)).map(c => ({ label: c.label, desc: c.desc }))
    }
    if (tail.startsWith('@')) {
      const q = tail.slice(1).toLowerCase()
      return files
        .filter(f => f.name.toLowerCase().includes(q))
        .slice(0, 6)
        .map(f => ({ label: `@${f.name}`, desc: f.isDir ? '文件夹' : '文件' }))
    }
    return []
  })()

  const applySuggestion = (label: string) => {
    const parts = draft.split(/\s/)
    parts[parts.length - 1] = label
    setDraft(parts.join(' ') + ' ')
    textareaRef.current?.focus()
  }

  const submit = () => {
    const text = draft.trim()
    if (!text) return
    onSend(text)
    setDraft('')
  }

  const composer = (
    <div className='relative w-full max-w-[660px]'>
      {suggestion.length > 0 && (
        <div className='absolute bottom-full left-0 z-20 mb-2 w-full max-w-[380px] overflow-hidden rounded-xl border border-[#E6E8EC] bg-white p-1 shadow-[0_10px_30px_rgba(16,24,40,0.12)]'>
          {suggestion.map(item => (
            <button
              key={item.label}
              onClick={() => applySuggestion(item.label)}
              className='flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] hover:bg-[#F3F5F9]'
            >
              <span className='font-medium text-[#2A2E35]'>{item.label}</span>
              <span className='text-[11px] text-[#9AA0AA]'>{item.desc}</span>
            </button>
          ))}
        </div>
      )}
      <div className='rounded-[20px] border border-[#E6E6E6] bg-white shadow-[0_2px_14px_rgba(16,24,40,0.05)] transition-shadow focus-within:border-[#C8D8FA] focus-within:shadow-[0_4px_20px_rgba(75,131,242,0.09)]'>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          rows={2}
          placeholder='描述你想要构建的内容，/ 调用指令，@ 文件或对话'
          className='h-[57px] w-full resize-none bg-transparent px-4 pb-1 pt-[18px] text-[13px] leading-6 text-[#1F232A] outline-none placeholder:text-[#ADB2BA]'
        />
        <div className='flex h-[48px] items-center justify-between px-[14px] pb-[10px]'>
          <div className='flex items-center gap-1'>
            <button
              title='添加上下文'
              onClick={() => setDraft(d => d + '@')}
              className='flex h-7 w-7 items-center justify-center rounded-full text-[#5B626E] transition-colors hover:bg-[#F4F6FA]'
            >
              <CirclePlus size={17} />
            </button>
            <Menu
              label={scope === 'workspace' ? '工作区内修改' : scope === 'ask' ? '仅问答' : '代理执行'}
              value={scope}
              options={[
                { value: 'workspace', label: '工作区内修改' },
                { value: 'ask', label: '仅问答' },
                { value: 'agent', label: '代理执行' },
              ]}
              onChange={setScope}
              icon={<Settings size={12} />}
            />
          </div>
          <div className='flex items-center gap-1.5'>
            <span className='pr-1 text-[11px] font-medium text-[#4B83F2]'>{countTokens(draft)}</span>
            <Menu
              label={state.model}
              value={state.model}
              options={MODELS.map(m => ({ value: m, label: m }))}
              onChange={onModelChange}
            />
            <button
              title='发送'
              onClick={submit}
              disabled={!draft.trim()}
              className='flex h-8 w-8 items-center justify-center rounded-full bg-[#7BA3F5] text-white transition-colors hover:bg-[#5E8CF0] disabled:cursor-not-allowed disabled:bg-[#C7D8FA]'
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <main className='relative flex h-full min-w-0 flex-1 flex-col bg-white'>
      {/* Floating panel toggles */}
      <div className='pointer-events-none absolute left-[84px] top-[4px] z-10 flex items-center gap-1'>
        {sidebarCollapsed && (
          <button
            title='展开侧边栏'
            onClick={onToggleSidebar}
            className='pointer-events-auto flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAECEF] bg-white text-[#6E747F] shadow-sm hover:bg-[#F6F7F9]'
          >
            <PanelLeft size={15} />
          </button>
        )}
      </div>
      {!hasMessages ? (
        <div className='flex flex-1 flex-col items-center px-5 pt-[307px]'>
          <div className='mb-[20px] flex items-center gap-2.5'>
            <FishLogo size={27} className='text-[#0F1115]' />
            <h1 className='text-[26px] font-semibold tracking-tight text-[#0F1115]'>
              探索未至之境
            </h1>
            <span className='rounded-[5px] bg-[#E9F0FF] px-1.5 py-[2px] text-[11px] font-medium text-[#4B83F2]'>
              预览版
            </span>
          </div>
          <div className='mb-[9px] flex w-full max-w-[660px] items-center gap-1'>
            <Menu
              label={state.workspaces.find(w => w.id === state.activeWorkspaceId)?.name ?? '默认工作区'}
              value={state.activeWorkspaceId}
              options={state.workspaces.map(w => ({ value: w.id, label: w.name }))}
              onChange={onWorkspaceChange}
              icon={<Folder size={13} />}
            />
            <Menu
              label={MODES.find(m => m.value === state.mode)?.label ?? '标准模式'}
              value={state.mode}
              options={MODES}
              onChange={onModeChange}
              icon={<Sliders size={13} />}
            />
          </div>
          {composer}
        </div>
      ) : (
        <>
          <div className='flex-1 overflow-y-auto px-6 pb-4 pt-14'>
            <div className='mx-auto flex max-w-[680px] flex-col gap-5'>
              {messages.map(msg => (
                <div key={msg.id}>
                  <div className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'assistant' && <FishLogo size={22} className='mt-0.5 shrink-0 text-[#0F1115]' />}
                    <div
                      style={{ fontSize: state.settings.fontSize }}
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-6 ${
                        msg.role === 'user'
                          ? 'bg-[#EEF3FF] text-[#1F232A]'
                          : 'border border-[#ECEEF2] bg-white text-[#30343B]'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                  {msg.role === 'assistant' && (
                    <StepBlock display={state.settings.stepDisplay} collapse={state.settings.stepCollapse} />
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
          <div className='flex justify-center px-5 pb-5'>{composer}</div>
        </>
      )}

      {!rightOpen && (
        <div className='pointer-events-none absolute right-3 top-3 z-10'>
          <button
            title='展开工具面板'
            onClick={onToggleRightPanel}
            className='pointer-events-auto flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAECEF] bg-white text-[#6E747F] shadow-sm hover:bg-[#F6F7F9]'
          >
            <PanelRight size={15} />
          </button>
        </div>
      )}
    </main>
  )
}
