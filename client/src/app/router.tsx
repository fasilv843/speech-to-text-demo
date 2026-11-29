import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './AppLayout'

// "/" = new chat, "/chats/:chatId" = existing chat. AppLayout reads the URL itself,
// so the child routes only define which URLs are valid.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [{ index: true }, { path: 'chats/:chatId' }],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
