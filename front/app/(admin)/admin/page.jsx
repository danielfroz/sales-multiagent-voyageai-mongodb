'use client'

import { RSLogo } from "@/components/RSLogo"
import { Card, CardContent } from "@/components/ui/card"
import { Home, LayoutDashboard } from "lucide-react"
import { useRouter } from "next/navigation"

const SECTIONS = [
  {
    label: 'Opportunities',
    description: 'Qualification pipeline kanban',
    href: '/admin/opportunity',
    icon: LayoutDashboard,
    color: 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400',
  },
  {
    label: 'Properties',
    description: 'Manage property listings',
    href: '/admin/property',
    icon: Home,
    color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400',
  },
]

const Page = () => {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="bg-zinc-900 text-white px-4 py-5 flex items-center gap-3">
        <RSLogo href="/" />
        <div>
          <h1 className="text-xl font-semibold">Admin</h1>
          <p className="text-sm text-zinc-400 mt-1">RS Agent management</p>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="grid gap-3">
          {SECTIONS.map(section => (
            <Card
              key={section.href}
              className="cursor-pointer hover:ring-2 hover:ring-zinc-300 dark:hover:ring-zinc-600 transition-all"
              onClick={() => router.push(section.href)}
            >
              <CardContent className="flex items-center gap-4 py-4">
                <div className={`flex items-center justify-center size-12 rounded-lg shrink-0 ${section.color}`}>
                  <section.icon className="size-6" />
                </div>
                <div>
                  <p className="font-medium text-sm">{section.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{section.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Page
