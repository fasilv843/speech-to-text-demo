import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../app/queryKeys'
import { createChat } from '../chats/chats.api'
import { editLastMessage, listMessages, sendMessage } from './messages.api'
import type { CreateMessageInput, Message, MessageExchange } from './messages.types'

// chatId undefined = new chat, nothing to load yet (skipToken keeps the query idle).
export function useMessages(chatId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.messages(chatId ?? ''),
    queryFn: chatId ? () => listMessages(chatId) : skipToken,
  })
}

interface SendVariables {
  chatId?: string // undefined = start a new chat with this message
  input: CreateMessageInput
}

export interface SendResult {
  chatId: string
  exchange: MessageExchange
}

export function useSendMessage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ chatId, input }: SendVariables): Promise<SendResult> => {
      const id = chatId ?? (await createChat()).id
      return { chatId: id, exchange: await sendMessage(id, input) }
    },
    onSuccess: ({ chatId, exchange }) => {
      const added = [exchange.userMessage, exchange.assistantMessage].filter((m): m is Message => m !== null)
      queryClient.setQueryData<Message[]>(queryKeys.messages(chatId), (old = []) => [...old, ...added])
      return queryClient.invalidateQueries({ queryKey: queryKeys.chats, exact: true })
    },
  })
}

interface EditVariables {
  chatId: string
  messageId: string
  content: string
}

export function useEditLastMessage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ chatId, messageId, content }: EditVariables) => editLastMessage(chatId, messageId, content),
    onSuccess: (_exchange, { chatId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.messages(chatId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.chats, exact: true }),
      ]),
  })
}
