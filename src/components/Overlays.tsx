import { useEffect, useState } from 'react'
import { MODELS } from '@/lib/workspace'
import type { AppSettings, HarnessState, ThemeMode } from '@/lib/workspace'
import { Check, ChevronDown, Grid, Plugins, Settings, X } from './icons'

type Lang = AppSettings['language']
const t = (lang: Lang, zh: string, en: string) => (lang === 'en' ? en : zh)

function Icon({ path, size = 16 }: { path: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor'
      strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d={path} />
    </svg>
  )
}

const ICONS = {
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20a8 8 0 0 1 16 0',
  feedback: 'M21 3 3 10l7 3 3 7 8-17ZM10 13l4-4',
  logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10',
  sun: 'M12 6V3M12 21v-3M6 12H3M21 12h-3M6.3 6.3 4.2 4.2M19.8 19.8l-2.1-2.1M6.3 17.7l-2.1 2.1M19.8 4.2l-2.1 2.1',
  moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z',
  monitor: 'M3 5h18v11H3V5ZM8 20h8M12 16v4',
  model: 'm12 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z',
  wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0V6a2 2 0 0 1 2-2h11M16 13h2',
}

function Modal({
  children, onClose, width = 720, height,
}: { children: React.ReactNode; onClose: () => void; width?: number; height?: number }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/25' onMouseDown={onClose}>
      <div
        style={{ width, height: height ? `min(${height}px, 86vh)` : undefined }}
        onMouseDown={e => e.stopPropagation()}
        className='flex max-h-[86vh] flex-col overflow-hidden rounded-[20px] border border-[#E6E6E6] bg-white shadow-[0_24px_80px_rgba(16,24,40,0.22)]'
      >
        {children}
      </div>
    </div>
  )
}

function Select<T extends string | number>({
  value, options, onChange, width = 116,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  width?: number
}) {
  return (
    <div className='relative shrink-0' style={{ width }}>
      <select
        value={value}
        onChange={e => {
          const found = options.find(o => String(o.value) === e.target.value)
          if (found) onChange(found.value)
        }}
        className='h-8 w-full appearance-none rounded-lg border border-[#E6E6E6] bg-[#F7F7F8] pl-3 pr-7 text-[12px] text-[#30343B] outline-none focus:border-[#9DBBF5]'
      >
        {options.map(o => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={12} className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A909B]' />
    </div>
  )
}

function Row({
  label, desc, children,
}: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className='flex items-center justify-between gap-4 border-b border-[#F0F0F0] px-4 py-3 last:border-b-0'>
      <div className='min-w-0'>
        <div className='text-[13px] text-[#0F1115]'>{label}</div>
        {desc && <div className='mt-0.5 text-[11px] text-[#9AA0AA]'>{desc}</div>}
      </div>
      {children}
    </div>
  )
}

/* ---------------- User menu ---------------- */

interface UserMenuProps {
  lang: Lang
  loggedIn: boolean
  onSettings: () => void
  onFeedback: () => void
  onLogout: () => void
  onLogin: () => void
  onClose: () => void
}

export function UserMenu({ lang, loggedIn, onSettings, onFeedback, onLogout, onLogin, onClose }: UserMenuProps) {
  const item = 'flex h-[46px] w-full items-center gap-3 px-4 text-left text-[14px] text-[#0F1115] transition-colors hover:bg-[#F5F6F8]'
  return (
    <div className='fixed inset-0 z-40' onMouseDown={onClose}>
      <div
        onMouseDown={e => e.stopPropagation()}
        className='absolute bottom-[68px] left-3 w-[240px] rounded-[18px] border border-[#EDEDED] bg-white py-2 shadow-[0_12px_40px_rgba(16,24,40,0.14)]'
      >
        <button className={item} onClick={onSettings}>
          <Settings size={17} className='text-[#4B505A]' />
          <span>{t(lang, '设置', 'Settings')}</span>
          <span className='ml-auto text-[11px] text-[#AEB4BE]'>⌘ ,</span>
        </button>
        <button className={item} onClick={onFeedback}>
          <Icon path={ICONS.feedback} size={17} />
          <span>{t(lang, '意见反馈', 'Feedback')}</span>
        </button>
        <div className='my-1 border-t border-[#F0F0F0]' />
        <button className={item} onClick={loggedIn ? onLogout : onLogin}>
          <Icon path={ICONS.logout} size={17} />
          <span>{loggedIn ? t(lang, '退出登录', 'Log out') : t(lang, '登录', 'Log in')}</span>
        </button>
      </div>
    </div>
  )
}

/* ---------------- Settings modal ---------------- */

type SettingsTab = 'account' | 'general' | 'model' | 'presets'

interface SettingsModalProps {
  state: HarnessState
  onChange: (patch: Partial<AppSettings>) => void
  onOpenConfig: () => void
  onLogout: () => void
  onClose: () => void
}

export function SettingsModal({ state, onChange, onOpenConfig, onLogout, onClose }: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('general')
  const s = state.settings
  const lang = s.language

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'account', label: t(lang, '账号与余额', 'Account & Billing'), icon: <Icon path={ICONS.user} size={15} /> },
    { id: 'general', label: t(lang, '通用设置', 'General'), icon: <Settings size={15} /> },
    { id: 'model', label: t(lang, '模型', 'Models'), icon: <Icon path={ICONS.model} size={15} /> },
    { id: 'presets', label: t(lang, 'Agent 预设', 'Agent Presets'), icon: <Plugins size={15} /> },
  ]

  const themes: { value: ThemeMode; label: string; icon: string }[] = [
    { value: 'light', label: t(lang, '浅色', 'Light'), icon: ICONS.sun },
    { value: 'dark', label: t(lang, '深色', 'Dark'), icon: ICONS.moon },
    { value: 'system', label: t(lang, '跟随系统', 'System'), icon: ICONS.monitor },
  ]

  return (
    <Modal onClose={onClose} width={720} height={656}>
      <div className='flex h-[52px] shrink-0 items-center justify-between border-b border-[#F0F0F0] px-5'>
        <span className='text-[15px] font-semibold text-[#0F1115]'>{t(lang, '设置', 'Settings')}</span>
        <div className='flex items-center gap-2'>
          <button
            onClick={onOpenConfig}
            className='rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-[11px] text-[#4B505A] transition-colors hover:bg-[#F7F7F8]'
          >
            {t(lang, '打开配置文件', 'Open config file')}
          </button>
          <button onClick={onClose} title={t(lang, '关闭', 'Close')} className='flex h-7 w-7 items-center justify-center rounded-lg text-[#8A909B] hover:bg-[#F3F4F6]'>
            <X size={15} />
          </button>
        </div>
      </div>

      <div className='flex min-h-0 flex-1'>
        {/* Tabs */}
        <nav className='w-[170px] shrink-0 space-y-1 border-r border-[#F0F0F0] p-3'>
          {tabs.map(item => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[12px] transition-colors ${
                tab === item.id ? 'bg-[#EEF3FF] font-medium text-[#4B83F2]' : 'text-[#4B505A] hover:bg-[#F5F6F8]'
              }`}
            >
              {item.icon}
              <span className='truncate'>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className='min-w-0 flex-1 overflow-y-auto px-6 pb-6 pt-5'>
          {tab === 'general' && (
            <>
              <h2 className='mb-5 text-[16px] font-semibold text-[#0F1115]'>{t(lang, '通用设置', 'General')}</h2>
              <h3 className='mb-2 text-[12px] font-semibold text-[#4B505A]'>{t(lang, '常规', 'General')}</h3>
              <div className='rounded-2xl border border-[#E9E9E9]'>
                <Row label={t(lang, '语言', 'Language')}>
                  <Select
                    value={s.language}
                    options={[{ value: 'zh', label: '中文' }, { value: 'en', label: 'English' }]}
                    onChange={language => onChange({ language })}
                  />
                </Row>
              </div>

              <h3 className='mb-2 mt-5 text-[12px] font-semibold text-[#4B505A]'>{t(lang, '外观', 'Appearance')}</h3>
              <div className='grid grid-cols-3 gap-3'>
                {themes.map(theme => (
                  <button
                    key={theme.value}
                    onClick={() => onChange({ theme: theme.value })}
                    className={`flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border text-[12px] transition-colors ${
                      s.theme === theme.value
                        ? 'border-[#9DBBF5] bg-[#F5F8FF] text-[#4B83F2]'
                        : 'border-[#EDEDED] bg-[#FAFAFB] text-[#6E747F] hover:bg-[#F3F5F9]'
                    }`}
                  >
                    <Icon path={theme.icon} size={17} />
                    {theme.label}
                  </button>
                ))}
              </div>
              <div className='mt-3 rounded-2xl border border-[#E9E9E9]'>
                <Row label={t(lang, '字号大小', 'Font size')} desc={t(lang, '仅影响会话内容的字号', 'Only affects conversation text')}>
                  <div className='flex items-center gap-1.5'>
                    <Select
                      value={s.fontSize}
                      options={[12, 13, 14, 15, 16, 18].map(n => ({ value: n, label: String(n) }))}
                      onChange={fontSize => onChange({ fontSize })}
                      width={70}
                    />
                    <span className='text-[11px] text-[#9AA0AA]'>px</span>
                  </div>
                </Row>
              </div>

              <h3 className='mb-2 mt-5 text-[12px] font-semibold text-[#4B505A]'>{t(lang, '会话偏好', 'Session preferences')}</h3>
              <div className='rounded-2xl border border-[#E9E9E9]'>
                <Row label={t(lang, '会话默认权限', 'Default permission')} desc={t(lang, '选择新会话的默认权限模式', 'Permission mode for new sessions')}>
                  <Select
                    value={s.defaultPermission}
                    options={[
                      { value: 'workspace', label: t(lang, '工作区内修改', 'Edit in workspace') },
                      { value: 'ask', label: t(lang, '仅问答', 'Ask only') },
                      { value: 'agent', label: t(lang, '代理执行', 'Agent execution') },
                    ]}
                    onChange={defaultPermission => onChange({ defaultPermission })}
                    width={140}
                  />
                </Row>
                <Row label={t(lang, '工作步骤展示', 'Step display')} desc={t(lang, '选择希望看到多少工具调用细节', 'How much tool-call detail to show')}>
                  <Select
                    value={s.stepDisplay}
                    options={[
                      { value: 'standard', label: t(lang, '标准', 'Standard') },
                      { value: 'detailed', label: t(lang, '详细', 'Detailed') },
                      { value: 'compact', label: t(lang, '精简', 'Compact') },
                    ]}
                    onChange={stepDisplay => onChange({ stepDisplay })}
                    width={100}
                  />
                </Row>
                <Row label={t(lang, '工作步骤收起时机', 'Collapse steps')} desc={t(lang, '工具调用完成后如何收起', 'When to collapse completed tool calls')}>
                  <Select
                    value={s.stepCollapse}
                    options={[
                      { value: 'never', label: t(lang, '不收起', 'Never') },
                      { value: 'onFinish', label: t(lang, '完成后收起', 'On finish') },
                      { value: 'afterDelay', label: t(lang, '延迟收起', 'After delay') },
                    ]}
                    onChange={stepCollapse => onChange({ stepCollapse })}
                    width={120}
                  />
                </Row>
              </div>
            </>
          )}

          {tab === 'account' && (
            <>
              <h2 className='mb-5 text-[16px] font-semibold text-[#0F1115]'>{t(lang, '账号与余额', 'Account & Billing')}</h2>
              <div className='flex items-center gap-3 rounded-2xl border border-[#E9E9E9] p-4'>
                <span className='flex h-11 w-11 items-center justify-center rounded-full bg-[#2C3038] text-[15px] font-semibold text-white'>A</span>
                <div>
                  <div className='text-[14px] font-medium text-[#0F1115]'>AHao</div>
                  <div className='text-[11px] text-[#9AA0AA]'>
                    {state.loggedIn ? t(lang, '已登录 · 本地预览账号', 'Signed in · local preview account') : t(lang, '未登录', 'Signed out')}
                  </div>
                </div>
              </div>
              <div className='mt-4 rounded-2xl border border-[#E9E9E9]'>
                <Row label={t(lang, '余额', 'Balance')} desc={t(lang, '本地预览模式不连接计费服务', 'Billing service is offline in preview mode')}>
                  <span className='text-[12px] text-[#9AA0AA]'>¥ 0.00</span>
                </Row>
                <Row label={t(lang, '已提交反馈', 'Feedback submitted')}>
                  <span className='text-[12px] text-[#9AA0AA]'>{state.feedback.length}</span>
                </Row>
              </div>
              <button
                onClick={onLogout}
                disabled={!state.loggedIn}
                className='mt-4 flex h-9 items-center gap-2 rounded-lg border border-[#F0D7D7] px-3 text-[12px] text-[#D14343] transition-colors hover:bg-[#FFF5F5] disabled:opacity-40'
              >
                <Icon path={ICONS.logout} size={14} /> {t(lang, '退出登录', 'Log out')}
              </button>
            </>
          )}

          {tab === 'model' && (
            <>
              <h2 className='mb-1 text-[16px] font-semibold text-[#0F1115]'>{t(lang, '模型', 'Models')}</h2>
              <p className='mb-4 text-[11px] text-[#9AA0AA]'>{t(lang, '选择新会话使用的默认模型', 'Default model for new sessions')}</p>
              <div className='space-y-2'>
                {MODELS.map(model => (
                  <button
                    key={model}
                    onClick={() => onChange({ defaultModel: model })}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-[13px] transition-colors ${
                      s.defaultModel === model ? 'border-[#9DBBF5] bg-[#F5F8FF] text-[#4B83F2]' : 'border-[#E9E9E9] text-[#30343B] hover:bg-[#F7F7F8]'
                    }`}
                  >
                    <span className='flex items-center gap-2.5'><Icon path={ICONS.model} size={16} />{model}</span>
                    {s.defaultModel === model && <Check size={15} />}
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'presets' && (
            <>
              <h2 className='mb-1 text-[16px] font-semibold text-[#0F1115]'>{t(lang, 'Agent 预设', 'Agent Presets')}</h2>
              <p className='mb-4 text-[11px] text-[#9AA0AA]'>{t(lang, '启用的预设会出现在新建会话中', 'Enabled presets appear in new sessions')}</p>
              <div className='space-y-2'>
                {s.agentPresets.map(preset => (
                  <button
                    key={preset.id}
                    onClick={() => onChange({
                      agentPresets: s.agentPresets.map(p => p.id === preset.id ? { ...p, enabled: !p.enabled } : p),
                    })}
                    className='flex w-full items-center justify-between rounded-xl border border-[#E9E9E9] px-4 py-3 text-left transition-colors hover:bg-[#F7F7F8]'
                  >
                    <span>
                      <span className='flex items-center gap-2 text-[13px] font-medium text-[#2A2E35]'><Grid size={14} />{preset.name}</span>
                      <span className='mt-1 block pl-[22px] text-[11px] text-[#9AA0AA]'>{preset.desc}</span>
                    </span>
                    <span className={`flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${preset.enabled ? 'bg-[#4B83F2]' : 'bg-[#D8DCE4]'}`}>
                      <span className={`h-3 w-3 rounded-full bg-white transition-transform ${preset.enabled ? 'translate-x-3' : ''}`} />
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}

/* ---------------- Text / confirm / toast ---------------- */

interface TextModalProps {
  title: string
  lang?: Lang
  placeholder?: string
  defaultValue?: string
  multiline?: boolean
  confirmLabel: string
  onSubmit: (value: string) => void
  onClose: () => void
}

export function TextModal({ title, lang = 'zh', placeholder, defaultValue = '', multiline, confirmLabel, onSubmit, onClose }: TextModalProps) {
  const [value, setValue] = useState(defaultValue)
  return (
    <Modal onClose={onClose} width={420}>
      <div className='flex h-[52px] shrink-0 items-center justify-between border-b border-[#F0F0F0] px-5'>
        <span className='text-[14px] font-semibold text-[#0F1115]'>{title}</span>
        <button onClick={onClose} className='flex h-7 w-7 items-center justify-center rounded-lg text-[#8A909B] hover:bg-[#F3F4F6]'>
          <X size={15} />
        </button>
      </div>
      <div className='p-5'>
        {multiline ? (
          <textarea
            autoFocus
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder={placeholder}
            rows={5}
            className='w-full resize-none rounded-xl border border-[#E6E6E6] px-3 py-2.5 text-[13px] leading-6 text-[#1F232A] outline-none focus:border-[#9DBBF5]'
          />
        ) : (
          <input
            autoFocus
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && value.trim()) onSubmit(value.trim()) }}
            placeholder={placeholder}
            className='h-10 w-full rounded-xl border border-[#E6E6E6] px-3 text-[13px] text-[#1F232A] outline-none focus:border-[#9DBBF5]'
          />
        )}
      </div>
      <div className='flex justify-end gap-2 border-t border-[#F0F0F0] px-5 py-3'>
        <button onClick={onClose} className='h-8 rounded-lg border border-[#E6E6E6] px-4 text-[12px] text-[#4B505A] hover:bg-[#F7F7F8]'>
          {t(lang, '取消', 'Cancel')}
        </button>
        <button
          disabled={!value.trim()}
          onClick={() => onSubmit(value.trim())}
          className='h-8 rounded-lg bg-[#4B83F2] px-4 text-[12px] font-medium text-white hover:bg-[#3B73E3] disabled:bg-[#C7D8FA]'
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

interface ConfirmModalProps {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmModal({ title, message, confirmLabel, onConfirm, onClose }: ConfirmModalProps) {
  return (
    <Modal onClose={onClose} width={400}>
      <div className='flex h-[52px] shrink-0 items-center border-b border-[#F0F0F0] px-5 text-[14px] font-semibold text-[#0F1115]'>{title}</div>
      <p className='px-5 py-5 text-[13px] leading-6 text-[#4B505A]'>{message}</p>
      <div className='flex justify-end gap-2 border-t border-[#F0F0F0] px-5 py-3'>
        <button onClick={onClose} className='h-8 rounded-lg border border-[#E6E6E6] px-4 text-[12px] text-[#4B505A] hover:bg-[#F7F7F8]'>取消</button>
        <button onClick={onConfirm} className='h-8 rounded-lg bg-[#D14343] px-4 text-[12px] font-medium text-white hover:bg-[#BD3A3A]'>{confirmLabel}</button>
      </div>
    </Modal>
  )
}

export function Toast({ message }: { message: string }) {
  return (
    <div className='pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-[#E6E6E6] bg-white px-4 py-2.5 text-[12px] text-[#30343B] shadow-[0_8px_28px_rgba(16,24,40,0.14)]'>
      {message}
    </div>
  )
}
