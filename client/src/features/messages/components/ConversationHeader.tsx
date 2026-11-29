import { Menu } from 'lucide-react'
import { CommonButton } from '../../../components/CommonButton'

interface ConversationHeaderProps {
  title: string
  onOpenSidebar: () => void
}

// Top bar of the conversation: the chat title, plus a menu button for the sidebar on small screens.
export function ConversationHeader({ title, onOpenSidebar }: ConversationHeaderProps) {
  return (
    <header className="flex items-center gap-2 border-b border-line px-4 py-3 sm:px-6">
      <CommonButton
        variant="ghost"
        size="iconMd"
        rounded="lg"
        onClick={onOpenSidebar}
        className="md:hidden"
        aria-label="Open chat list"
      >
        <Menu className="size-5" />
      </CommonButton>
      <h1 className="truncate text-base font-medium text-fg">{title}</h1>
    </header>
  )
}
