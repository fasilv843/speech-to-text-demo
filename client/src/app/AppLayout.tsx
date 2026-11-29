import { useState } from 'react'
import { useMatch } from 'react-router'
import { Sidebar } from '../features/chats/components/Sidebar'
import { ConversationView } from '../features/messages/components/ConversationView'

// The conversation stays mounted when the URL changes from "/" to "/chats/:id"
// (a new chat gets its id on the first send), so in-flight state isn't lost.
export function AppLayout() {
  const chatId = useMatch('/chats/:chatId')?.params.chatId
  const [isSidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-dvh bg-page text-fg">
      <Sidebar activeChatId={chatId} isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="flex min-w-0 flex-1 flex-col bg-surface">
        <ConversationView chatId={chatId} onOpenSidebar={() => setSidebarOpen(true)} />
      </main>
    </div>
  )
}
