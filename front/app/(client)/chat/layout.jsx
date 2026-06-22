
import AuthCheck from './AuthCheck'

export default function Layout({ children }) {
  return (
    <main className="h-screen flex flex-col">
      <AuthCheck>
        {children}
      </AuthCheck>
    </main>
  )
}
