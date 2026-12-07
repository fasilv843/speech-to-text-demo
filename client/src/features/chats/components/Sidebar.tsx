import { AudioLines, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Alert } from '../../../components/Alert'
import { commonButtonClass } from '../../../components/commonButton.styles'
import { StatusMessage } from '../../../components/StatusMessage'
import { cx } from '../../../lib/cx'
import { errorMessage } from '../../../lib/errors'
import { useChats, useDeleteChat, useRenameChat } from '../chats.queries'
import { ThemeSwitch } from '../../theme/components/ThemeSwitch'
import { ChatListItem } from './ChatListItem'

interface SidebarProps {
  activeChatId?: string
  isOpen: boolean // only matters on small screens; always visible from md up
  onClose: () => void
}

// Chat history: "New chat" plus the list of chats, each with rename and delete.
export function Sidebar({ activeChatId, isOpen, onClose }: SidebarProps) {
  const navigate = useNavigate()
  const chats = useChats()
  const renameMutation = useRenameChat()
  const deleteMutation = useDeleteChat()

  function handleDelete(chatId: string) {
    // Leave the chat first, so its conversation doesn't refetch a deleted chat (404).
    if (chatId === activeChatId) navigate('/')
    deleteMutation.mutate(chatId)
  }

  const mutationError = renameMutation.error ?? deleteMutation.error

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
        <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
          <span className="rounded-xl bg-primary p-1.5 text-on-primary">
            <AudioLines className="size-5" />
          </span>
          <span className="font-wide text-lg leading-none font-semibold tracking-tight">Speech to Text v2</span>
        </div>

        <div className="px-3 pb-4">
          <Link to="/" onClick={onClose} className={cx(commonButtonClass({ rounded: 'full' }), 'w-full')}>
            <Plus className="size-4" />
            New chat
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-3">
          {mutationError && (
            <Alert
              className="mb-2"
              onDismiss={() => {
                renameMutation.reset()
                deleteMutation.reset()
              }}
            >
              {errorMessage(mutationError)}
            </Alert>
          )}
          {chats.isPending && <StatusMessage>Loading chats…</StatusMessage>}
          {chats.isError && <Alert>Could not load chats: {errorMessage(chats.error)}</Alert>}
          {chats.data?.length === 0 && <StatusMessage>No chats yet.</StatusMessage>}

          <ul className="flex flex-col gap-0.5">
            {chats.data?.map((chat) => (
              <li key={chat.id}>
                <ChatListItem
                  chat={chat}
                  isDeleting={deleteMutation.isPending && deleteMutation.variables === chat.id}
                  onNavigate={onClose}
                  onRename={(name) => renameMutation.mutate({ chatId: chat.id, name })}
                  onDelete={() => handleDelete(chat.id)}
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-line px-3 py-3">
          <ThemeSwitch />
        </div>
      </aside>
    </>
  )
}
