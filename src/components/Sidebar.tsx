import { useState } from 'react'
import type { HarnessState, Session } from '@/lib/workspace'
import {
  BrandWordmark, ChevronDown, ChevronRight, CirclePlus, Clock, Download, Folder,
  FolderPlus, Grid, PanelLeft, PanelRight, Pencil, Plugins, Search, Trash, X,
} from './icons'

interface SidebarProps {
  state: HarnessState
  loggedIn: boolean
  onOpenUserMenu: () => void
  searchOpen: boolean
  searchQuery: string
  onSearchToggle: () => void
  onSearchChange: (q: string) => void
  onNewSession: () => void
  onSelectSession: (id: string) => void
  onRenameSession: (session: Session) => void
  onDeleteSession: (id: string) => void
  onSelectWorkspace: (id: string) => void
  onAddWorkspace: () => void
  onOpenWorkspace: () => void
  onSelectNav: (nav: 'plugins' | 'tasks' | 'more') => void
  onWindowControl: (action: 'minimize' | 'maximize' | 'close') => void
  onCollapse: () => void
  onCheckUpdate: () => void
}

const navButton = 'flex h-[38px] w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] text-[#0F1115] transition-colors hover:bg-black/[0.045]'
const iconButton = 'flex h-7 w-7 items-center justify-center rounded-md text-[#7C828D] transition-colors hover:bg-black/[0.05] hover:text-[#30343B]'

export function Sidebar({
  state, loggedIn, onOpenUserMenu, searchOpen, searchQuery, onSearchToggle, onSearchChange,
  onNewSession, onSelectSession, onRenameSession, onDeleteSession,
  onSelectWorkspace, onAddWorkspace, onOpenWorkspace, onSelectNav,
  onWindowControl, onCollapse, onCheckUpdate,
}: SidebarProps) {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [hoveredSession, setHoveredSession] = useState<string | null>(null)

  const query = searchQuery.trim().toLowerCase()
  const visibleSessions = state.sessions.filter(s => !query || s.title.toLowerCase().includes(query))
  const isElectron = Boolean(window.harness?.isElectron)

  const toggleGroup = (id: string) =>
    setCollapsedGroups(prev => ({ ...prev, [id]: !prev[id] }))

  const renderSession = (session: Session) => {
    const active = session.id === state.activeSessionId
    return (
      <div
        key={session.id}
        onClick={() => onSelectSession(session.id)}
        onMouseEnter={() => setHoveredSession(session.id)}
        onMouseLeave={() => setHoveredSession(null)}
        className={`group flex h-8 cursor-pointer items-center justify-between rounded-md pl-6 pr-2 text-[13px] transition-colors ${
          active ? 'bg-[#E0E1E2] font-medium text-[#0F1115]' : 'text-[#4B505A] hover:bg-black/[0.04]'
        }`}
      >
        <span className='truncate'>{session.title}</span>
        {hoveredSession === session.id && (
          <span className='flex items-center gap-0.5' onClick={e => e.stopPropagation()}>
            <button className={iconButton} title='重命名' onClick={() => onRenameSession(session)}>
              <Pencil size={13} />
            </button>
            {state.sessions.length > 1 && (
              <button className={iconButton} title='删除会话' onClick={() => onDeleteSession(session.id)}>
                <Trash size={13} />
              </button>
            )}
          </span>
        )}
      </div>
    )
  }

  return (
    <aside className='flex h-full w-full flex-col border-r border-[#E0E0E0] bg-[#EBEBEB] text-[#0F1115]'>
      {/* Window chrome */}
      <div className='app-drag flex h-10 shrink-0 items-center justify-between px-5'>
        <div className='flex items-center gap-2'>
          {isElectron ? (
            <span className='w-[68px]' />
          ) : (
            <>
              <button
                title='关闭'
                onClick={() => onWindowControl('close')}
                className='h-3 w-3 rounded-full bg-[#FF5F57] border border-black/10'
              />
              <button
                title='最小化'
                onClick={() => onWindowControl('minimize')}
                className='h-3 w-3 rounded-full bg-[#FEBC2E] border border-black/10'
              />
              <button
                title='最大化'
                onClick={() => onWindowControl('maximize')}
                className='h-3 w-3 rounded-full bg-[#28C840] border border-black/10'
              />
            </>
          )}
        </div>
        <button className={iconButton} title='收起侧边栏' onClick={onCollapse}>
          <PanelLeft size={15} />
        </button>
      </div>

      {/* Brand */}
      <div className='flex items-center px-3.5 pb-2 pt-[18px]'>
        <BrandWordmark size={24} className='text-[#0F1115]' />
      </div>

      {/* New session */}
      <div className='px-3 pb-2'>
        <button
          onClick={onNewSession}
          className='flex h-[37px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#E0E0E0] bg-white text-[13px] font-medium text-[#0F1115] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[#FAFBFC]'
        >
          <CirclePlus size={15} /> 新会话
        </button>
      </div>

      {/* Nav */}
      <nav className='mt-[11px] px-2 pb-2'>
        <button className={navButton} onClick={() => onSelectNav('plugins')}>
          <Plugins size={16} /> 插件
        </button>
        <button className={navButton} onClick={() => onSelectNav('tasks')}>
          <Clock size={16} /> 自动化任务
        </button>
        <button className={navButton} onClick={() => onSelectNav('more')}>
          <Grid size={15} /> 更多
        </button>
      </nav>

      {/* Workspace header */}
      <div className='mt-[11px] flex items-center justify-between px-4 pb-1'>
        <span className='text-[12px] font-medium text-[#8A909B]'>工作区</span>
        <div className='flex items-center gap-0.5'>
          <button className={iconButton} title='搜索会话' onClick={onSearchToggle}>
            {searchOpen ? <X size={14} /> : <Search size={14} />}
          </button>
          <button className={iconButton} title='添加工作区目录' onClick={onAddWorkspace}>
            <FolderPlus size={14} />
          </button>
          <button className={iconButton} title='打开工作区目录' onClick={onOpenWorkspace}>
            <PanelRight size={14} />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className='px-3 pb-2'>
          <input
            autoFocus
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder='搜索会话...'
            className='h-8 w-full rounded-md border border-[#DFE2E8] bg-white px-2.5 text-[12px] outline-none focus:border-[#4B83F2]'
          />
        </div>
      )}

      {/* Workspace tree */}
      <div className='flex-1 overflow-y-auto px-3 pb-3'>
        {state.workspaces.map(ws => {
          const selected = ws.id === state.activeWorkspaceId
          const wsSessions = visibleSessions.filter(s => s.workspaceId === ws.id)
          const directSessions = wsSessions.filter(s => !state.groups.some(g => g.id === s.groupId))
          return (
            <div key={ws.id} className='mb-1'>
              <div
                onClick={() => onSelectWorkspace(ws.id)}
                className={`flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-[13px] transition-colors ${
                  selected ? 'font-medium text-[#0F1115]' : 'text-[#4B505A] hover:bg-black/[0.04]'
                }`}
              >
                <Folder size={15} className={selected ? 'text-[#3B82F6]' : 'text-[#7C828D]'} />
                <span className='truncate'>{ws.name}</span>
              </div>
              {directSessions.map(renderSession)}
              {state.groups.map(group => {
                const items = wsSessions.filter(s => s.groupId === group.id)
                const collapsed = collapsedGroups[group.id]
                return (
                  <div key={group.id}>
                    <button
                      onClick={() => toggleGroup(group.id)}
                      className='flex h-8 w-full items-center gap-1.5 rounded-md pl-2 pr-2 text-[13px] text-[#4B505A] hover:bg-black/[0.04]'
                    >
                      {collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                      <Folder size={14} className='text-[#8A909B]' />
                      <span className='truncate'>{group.name}</span>
                    </button>
                    {!collapsed && items.map(renderSession)}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {/* Footer */}
      <div className='flex h-14 shrink-0 items-center justify-between px-3.5'>
        <button
          onClick={onOpenUserMenu}
          title='账号与设置'
          className='flex items-center gap-2 rounded-lg px-1 py-1 transition-colors hover:bg-black/[0.045]'
        >
          <span className='flex h-7 w-7 items-center justify-center rounded-full bg-[#2C3038] text-[11px] font-semibold text-white'>
            {loggedIn ? 'A' : '?'}
          </span>
          <span className='text-[13px] font-medium text-[#30343B]'>{loggedIn ? 'AHao' : '未登录'}</span>
        </button>
        <button
          onClick={onCheckUpdate}
          className='flex items-center gap-1 rounded-md bg-[#E5EEFF] px-2 py-1 text-[11px] font-medium text-[#4B83F2] transition-colors hover:bg-[#D8E6FF]'
        >
          <Download size={12} /> 新版本
        </button>
      </div>
    </aside>
  )
}
