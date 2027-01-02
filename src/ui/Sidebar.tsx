import {
  BookOpen,
  CircleHelp,
  Ellipsis,
  Folder,
  HardDrive,
  MessageCircle,
  PanelLeftClose,
  Plus,
  SquarePen,
  Trash2,
} from 'lucide-react'
import type { Workspace } from '../library/storage.ts'
import type { Collection } from '../types.ts'
import { Brand } from './common.tsx'

type Props = {
  state: Workspace
  current: Collection
  reader: boolean
  select: (collection: Collection, chatId?: string) => void
  manage: (collection: Collection) => void
  deleteChat: (id: string) => void
  create: () => void
  close: () => void
  help: () => void
}

export function Sidebar({ state, current, reader, select, manage, deleteChat, create, close, help }: Props) {
  return (
    <div className="sidebar">
      <div className="row spread">
        <Brand />
        <button className="icon" aria-label="Close sidebar" onClick={close}>
          <PanelLeftClose size={19} />
        </button>
      </div>
      {!reader && (
        <button className="new" onClick={create}>
          <Plus size={18} />
          New collection
        </button>
      )}
      <div className="scroll-sidebar">
        <div className="sidebar-label">Collections</div>
        {state.collections.map((item) => {
          const Icon = item.sample ? BookOpen : Folder
          return (
            <div className={'nav-item' + (item === current ? ' selected' : '')} key={item.id}>
              <button onClick={() => select(item)}>
                <Icon />
                <span className="ellipsis">{item.name}</span>
              </button>
              {!reader && (
                <button className="icon" aria-label={'Manage ' + item.name} onClick={() => manage(item)}>
                  <Ellipsis />
                </button>
              )}
            </div>
          )
        })}
        <div className="sidebar-label row spread">
          Recent chats
          <button className="icon" aria-label="New chat" title="New chat" onClick={() => select(current)}>
            <SquarePen />
          </button>
        </div>
        {!current.chats.length && <div className="nav-hint">Your chats will appear here.</div>}
        {current.chats.map((chat) => (
          <div className={'nav-item' + (chat.id === state.chatId ? ' selected' : '')} key={chat.id}>
            <button onClick={() => select(current, chat.id)}>
              <MessageCircle />
              <span className="ellipsis">{chat.turns[0].question}</span>
            </button>
            <button className="icon" aria-label="Delete chat" onClick={() => deleteChat(chat.id)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <div className="sidebar-footer">
        <button onClick={help}>
          <CircleHelp />
          How it works
        </button>
        <div className="row">
          <HardDrive />
          {reader ? 'Offline reader' : 'Local workspace'}
          <span className="dot" />
        </div>
      </div>
    </div>
  )
}
