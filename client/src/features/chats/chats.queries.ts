import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../app/queryKeys'
import { deleteChat, listChats, renameChat } from './chats.api'

export function useChats() {
  return useQuery({ queryKey: queryKeys.chats, queryFn: listChats })
}

export function useRenameChat() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ chatId, name }: { chatId: string; name: string }) => renameChat(chatId, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.chats }),
  })
}

export function useDeleteChat() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (chatId: string) => deleteChat(chatId),
    onSuccess: (_result, chatId) => {
      queryClient.removeQueries({ queryKey: queryKeys.messages(chatId) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.chats, exact: true })
    },
  })
}
