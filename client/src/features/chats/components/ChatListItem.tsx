import { Check, Pencil, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { NavLink } from 'react-router'
import { CommonButton } from '../../../components/CommonButton'
import { cx } from '../../../lib/cx'
import { CHAT_NAME_MAX_LENGTH } from '../chats.constants'
import type { Chat } from '../chats.types'
import { chatTitle } from '../chats.utils'

interface ChatListItemProps {
  chat: Chat
  isDeleting: boolean // the delete request for this chat is in flight
  onNavigate: () => void
  onRename: (name: string) => void
  onDelete: () => void
}

type Mode = 'view' | 'rename' | 'confirmDelete'

// One row of the sidebar: a link to the chat, with inline rename and delete confirmation.
export function ChatListItem({ chat, isDeleting, onNavigate, onRename, onDelete }: ChatListItemProps) {
  const [mode, setMode] = useState<Mode>('view')
  const [name, setName] = useState('')
  const title = chatTitle(chat)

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
          maxLength={CHAT_NAME_MAX_LENGTH}
          autoFocus
          aria-label="Chat name"
          className="min-w-0 flex-1 rounded border border-line-strong bg-surface px-2 py-1 text-sm text-fg outline-none focus:border-primary"
        />
        <CommonButton type="submit" variant="ghost" size="iconSm" aria-label="Save name">
          <Check className="size-4" />
        </CommonButton>
        <CommonButton variant="ghost" size="iconSm" onClick={() => setMode('view')} aria-label="Cancel rename">
          <X className="size-4" />
        </CommonButton>
      </form>
    )
  }

  if (mode === 'confirmDelete') {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-danger-line bg-danger-soft px-2 py-1.5 text-sm text-danger-fg">
        <span className="min-w-0 flex-1 truncate">Delete “{title}”?</span>
        <CommonButton variant="danger" size="xs" onClick={onDelete} disabled={isDeleting}>
          {isDeleting ? 'Deleting…' : 'Delete'}
        </CommonButton>
        <CommonButton
          variant="ghost"
          size="iconSm"
          onClick={() => setMode('view')}
          disabled={isDeleting}
          aria-label="Cancel delete"
        >
          <X className="size-4" />
        </CommonButton>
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
            'block truncate rounded-lg border-l-[3px] py-2 pr-16 pl-3 text-sm',
            isActive
              ? 'border-primary bg-primary-soft font-medium text-primary-fg'
              : 'border-transparent text-fg hover:bg-surface-muted',
          )
        }
      >
        {title}
      </NavLink>
      {/* Shown on hover/focus with a mouse; always shown on touch screens, which have no hover. */}
      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
        <CommonButton
          variant="ghost"
          size="iconSm"
          onClick={startRename}
          disabled={isDeleting}
          aria-label={`Rename ${title}`}
        >
          <Pencil className="size-3.5" />
        </CommonButton>
        <CommonButton
          variant="ghost"
          size="iconSm"
          onClick={() => setMode('confirmDelete')}
          disabled={isDeleting}
          aria-label={`Delete ${title}`}
        >
          <Trash2 className="size-3.5" />
        </CommonButton>
      </div>
    </div>
  )
}
