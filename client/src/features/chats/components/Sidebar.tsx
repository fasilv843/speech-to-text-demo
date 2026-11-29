import { AudioLines, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Alert } from '../../../components/Alert'
import { cx } from '../../../lib/cx'
import { errorMessage } from '../../../lib/http'
import { useChats, useDeleteChat, useRenameChat } from '../chats.queries'
import { ChatListItem } from './ChatListItem'

interface SidebarProps {
  activeChatId?: string
  isOpen: boolean // only matters on small screens; always visible from md up
  onClose: () => void
}

export function Sidebar({ activeChatId, isOpen, onClose }: SidebarProps) {
  const navigate = useNavigate()
  const chats = useChats()
  const renameChat = useRenameChat()
  const deleteChat = useDeleteChat()

  function handleDelete(chatId: string) {
    // Leave the chat first, so its conversation doesn't refetch a deleted chat (404).
    if (chatId === activeChatId) navigate('/')
    deleteChat.mutate(chatId)
  }

  const mutationError = renameChat.error ?? deleteChat.error

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-20 bg-backdrop md:hidden" onClick={onClose} aria-hidden />}

      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-line bg-surface transition-transform md:static md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Chats"
      >
        <div className="flex items-center gap-2 px-4 py-3">
          <AudioLines className="size-5 text-primary" />
          <span className="font-semibold">Speech to Text</span>
        </div>

        <div className="px-3 pb-3">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
          >
            <Plus className="size-4" />
            New chat
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-3">
          {mutationError && (
            <Alert
              className="mb-2"
              onDismiss={() => {
                renameChat.reset()
                deleteChat.reset()
              }}
            >
              {errorMessage(mutationError)}
            </Alert>
          )}
          {chats.isPending && <p className="px-3 py-2 text-sm text-fg-muted">Loading chats…</p>}
          {chats.isError && <Alert>Could not load chats: {errorMessage(chats.error)}</Alert>}
          {chats.data?.length === 0 && <p className="px-3 py-2 text-sm text-fg-muted">No chats yet.</p>}

          <ul className="flex flex-col gap-0.5">
            {chats.data?.map((chat) => (
              <li key={chat.id}>
                <ChatListItem
                  chat={chat}
                  onNavigate={onClose}
                  onRename={(name) => renameChat.mutate({ chatId: chat.id, name })}
                  onDelete={() => handleDelete(chat.id)}
                />
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  )
}
