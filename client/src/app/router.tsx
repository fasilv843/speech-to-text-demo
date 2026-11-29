import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './AppLayout'
import { RouteErrorBoundary } from './RouteErrorBoundary'

// "/" = new chat, "/chats/:chatId" = existing chat. AppLayout reads the URL itself,
// so the child routes only define which URLs are valid.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [{ index: true }, { path: 'chats/:chatId' }],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
