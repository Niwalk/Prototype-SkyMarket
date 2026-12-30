
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from 'react'

type Route = {
  path?: string
  index?: boolean
  Component: ComponentType
  children?: Route[]
}

type Router = {
  routes: Route[]
}

type Location = {
  pathname: string
}

type NavigationContextValue = {
  location: Location
  navigate: (to: string) => void
}

const NavigationContext = createContext<NavigationContextValue | null>(null)
const OutletContext = createContext<ReactNode>(null)

// Detect whether the application is running inside packaged Electron.
const isElectron = window.location.protocol === 'file:'

function getPathname() {
  if (isElectron) {
    const hashPath = window.location.hash.slice(1)
    return hashPath || '/'
  }

  return window.location.pathname
}

export function createBrowserRouter(routes: Route[]): Router {
  return { routes }
}

export function RouterProvider({ router }: { router: Router }) {
  const [location, setLocation] = useState<Location>(() => ({
    pathname: getPathname(),
  }))

  useEffect(() => {
    const updateLocation = () => {
      setLocation({ pathname: getPathname() })
    }

    const eventName = isElectron ? 'hashchange' : 'popstate'

    window.addEventListener(eventName, updateLocation)

    return () => {
      window.removeEventListener(eventName, updateLocation)
    }
  }, [])

  const navigate = useCallback((to: string) => {
    if (to === '#') return

    if (isElectron) {
      const nextPath = to.startsWith('/') ? to : `/${to}`
      const nextHash = `#${nextPath}`

      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash
      } else {
        setLocation({ pathname: nextPath })
      }

      return
    }

    window.history.pushState(null, '', to)
    setLocation({ pathname: window.location.pathname })
  }, [])

  const root = router.routes[0]
  const routePath = location.pathname.replace(/^\/|\/$/g, '')

  const child =
    root.children?.find(
      (route) => route.index && routePath === ''
    ) ||
    root.children?.find(
      (route) => route.path === routePath
    ) ||
    root.children?.find(
      (route) => route.path === '*'
    )

  const RootComponent = root.Component
  const PageComponent = child?.Component

  return (
    <NavigationContext.Provider value={{ location, navigate }}>
      <OutletContext.Provider value={PageComponent ? <PageComponent /> : null}>
        <RootComponent />
      </OutletContext.Provider>
    </NavigationContext.Provider>
  )
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string
}

export function Link({ to, onClick, ...props }: LinkProps) {
  const navigate = useNavigate()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    event.preventDefault()
    navigate(to)
  }

  return <a href={to} onClick={handleClick} {...props} />
}

export function Outlet() {
  return useContext(OutletContext)
}

export function useLocation() {
  const context = useContext(NavigationContext)

  if (!context) throw new Error('RouterProvider is missing')

  return context.location
}

export function useNavigate() {
  const context = useContext(NavigationContext)

  if (!context) throw new Error('RouterProvider is missing')

  return context.navigate
}
