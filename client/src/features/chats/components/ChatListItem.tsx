import { Check, Pencil, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { NavLink } from 'react-router'
import { cx } from '../../../lib/cx'
import type { Chat } from '../chats.types'
import { chatTitle } from '../chats.types'

interface ChatListItemProps {
  chat: Chat
  onNavigate: () => void
  onRename: (name: string) => void
  onDelete: () => void
}

type Mode = 'view' | 'rename' | 'confirmDelete'

const iconButton = 'rounded p-1 text-fg-muted hover:bg-secondary-hover hover:text-fg'

export function ChatListItem({ chat, onNavigate, onRename, onDelete }: ChatListItemProps) {
  const [mode, setMode] = useState<Mode>('view')
  const [name, setName] = useState('')

  function startRename() {
    setName(chat.name ?? '')
    setMode('rename')
  }

  function submitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed && trimmed !== chat.name) onRename(trimmed)
    setMode('view')
  }

  if (mode === 'rename') {
    return (
      <form onSubmit={submitRename} className="flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-1.5">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && setMode('view')}
          maxLength={100}
          autoFocus
          aria-label="Chat name"
          className="min-w-0 flex-1 rounded border border-line-strong bg-surface px-2 py-1 text-sm text-fg outline-none focus:border-primary"
        />
        <button type="submit" className={iconButton} aria-label="Save name">
          <Check className="size-4" />
        </button>
        <button type="button" onClick={() => setMode('view')} className={iconButton} aria-label="Cancel rename">
          <X className="size-4" />
        </button>
      </form>
    )
  }

  if (mode === 'confirmDelete') {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-danger-line bg-danger-soft px-2 py-1.5 text-sm text-danger-fg">
        <span className="min-w-0 flex-1 truncate">Delete “{chatTitle(chat)}”?</span>
        <button
          type="button"
          onClick={onDelete}
          className="rounded bg-danger px-2 py-0.5 text-xs font-medium text-on-danger hover:bg-danger-hover"
        >
          Delete
        </button>
        <button type="button" onClick={() => setMode('view')} className={iconButton} aria-label="Cancel delete">
          <X className="size-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="group relative">
      <NavLink
        to={`/chats/${chat.id}`}
        onClick={onNavigate}
        className={({ isActive }) =>
          cx(
            'block truncate rounded-lg py-2 pr-16 pl-3 text-sm',
            isActive ? 'bg-primary-soft font-medium text-primary-fg' : 'text-fg hover:bg-surface-muted',
          )
        }
      >
        {chatTitle(chat)}
      </NavLink>
      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
        <button type="button" onClick={startRename} className={iconButton} aria-label={`Rename ${chatTitle(chat)}`}>
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setMode('confirmDelete')}
          className={iconButton}
          aria-label={`Delete ${chatTitle(chat)}`}
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
