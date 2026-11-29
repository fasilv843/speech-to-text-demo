import { TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { CommonButton } from '../components/CommonButton'
import { commonButtonClass } from '../components/commonButton.styles'
import { errorMessage } from '../lib/errors'

// Shown instead of the app when a component throws while rendering
// (react-router's errorElement), so the user never gets a blank page.
export function RouteErrorBoundary() {
  const error = useRouteError()
  const detail = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : errorMessage(error)

  return (
    <div role="alert" className="flex h-dvh flex-col items-center justify-center gap-4 bg-page px-6 text-center text-fg">
      <span className="rounded-full bg-danger-soft p-4 text-danger-fg">
        <TriangleAlert className="size-6" />
      </span>
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="max-w-md text-sm text-fg-muted">{detail}</p>
      <div className="flex gap-2">
        <CommonButton onClick={() => window.location.reload()}>Reload</CommonButton>
        <Link to="/" reloadDocument className={commonButtonClass({ variant: 'secondary' })}>
          Go to new chat
        </Link>
      </div>
    </div>
  )
}
