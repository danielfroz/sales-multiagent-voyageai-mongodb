'use client'

import { RSLogo } from "@/components/RSLogo"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useAlert, useApi } from "@/hooks"
import * as r from '@/lib/redux'
import { format } from "date-fns"
import { DollarSign, Home, MapPin, Phone, User } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { v7 } from "uuid"

const STATUSES = [
  { key: 'qualifying', label: 'Qualifying', color: 'bg-blue-500' },
  { key: 'scheduling', label: 'Scheduling', color: 'bg-amber-500' },
  { key: 'completed',  label: 'Completed',  color: 'bg-emerald-500' },
]

const OPERATION_LABEL = {
  buy: 'Buy',
  rent: 'Rent',
}

const Page = () => {
  const api = useApi()
  const alert = useAlert()
  const dispatch = useDispatch()
  const router = useRouter()
  const opportunities = useSelector(state => state.opportunity.opportunities)
  const [loading, setLoading] = useState(false)

  function handleSelect(op) {
    dispatch(r.opportunityOpportunity(op))
    router.push(`/admin/opportunity/${op.id}`)
  }

  useEffect(() => {
    list()
    const interval = setInterval(() => list(), 5* 1000)
    return () => clearInterval(interval)
  }, [])

  function list() {
    setLoading(true)
    const id = v7()
    const query = { id, sid: id }
    api.post('/opportunity/list', query)
      .then(res => {
        dispatch(r.opportunityOpportunities(res.opportunities))
      })
      .catch(error => {
        alert.error({ id, error })
      })
      .finally(() => {
        setLoading(false)
      })
  }

  return (
    <div className="h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="bg-zinc-900 text-white px-4 py-5 shrink-0 flex items-center gap-3">
        <RSLogo/>
        <div>
          <h1 className="text-xl font-semibold">Opportunities</h1>
          <p className="text-sm text-zinc-400 mt-1">Qualification pipeline</p>
        </div>
      </header>

      {/* Kanban board */}
      {loading && (!STATUSES || STATUSES.length == 0) ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 overflow-x-auto flex-1">
          {STATUSES.map(s => (
            <div key={s.key} className="flex flex-col gap-2">
              <Skeleton className="h-8 rounded-lg" />
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 overflow-x-auto flex-1">
          {STATUSES.map(status => (
            <KanbanColumn
              key={status.key}
              status={status}
              opportunities={opportunities}
              onSelect={handleSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default Page

function OpportunityCard({ opportunity, onClick }) {
  const op = opportunity

  return (
    <Card className="cursor-pointer hover:ring-2 hover:ring-zinc-300 dark:hover:ring-zinc-600 transition-all" onClick={onClick}>
      <CardContent className="flex flex-col gap-2 py-3 px-3">
        {/* Customer */}
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center size-7 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">
            <User className="size-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{op.customer?.name}</p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Phone className="size-3" />
              <span>{op.customer?.mobile}</span>
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {op.operation && (
            <Badge variant="secondary" className="text-[10px]">
              {OPERATION_LABEL[op.operation] ?? op.operation}
            </Badge>
          )}
          {op.location && (
            <Badge variant="outline" className="text-[10px]">
              <MapPin className="size-3 mr-0.5" />
              {op.location}
            </Badge>
          )}
          {op.budget != null && (
            <Badge variant="outline" className="text-[10px]">
              <DollarSign className="size-3 mr-0.5" />
              {op.budget.toLocaleString()}
            </Badge>
          )}
        </div>

        {/* Property match */}
        {op.property && (
          <div className="flex items-center gap-2 rounded-md bg-zinc-50 dark:bg-zinc-800 px-2 py-1.5 text-xs text-muted-foreground">
            <Home className="size-3.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground truncate">{op.property.name}</p>
              <span>{op.property.city} &middot; {op.property.size}m² &middot; ${op.property.price?.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* Timestamp */}
        <p className="text-[10px] text-muted-foreground text-right">
          {op.updated ? format(new Date(op.updated), 'dd/MM/yyyy HH:mm') : ''}
        </p>
      </CardContent>
    </Card>
  )
}

const KanbanColumn = ({ status, opportunities, onSelect }) => {
  const items = opportunities?.filter(o => o.status === status.key) ?? []

  return (
    <div className="flex flex-col">
      {/* Column header */}
      <div className="flex items-center gap-2 px-3 py-2 mb-2">
        <span className={`size-2.5 rounded-full ${status.color}`} />
        <h2 className="text-sm font-semibold">{status.label}</h2>
        <span className="text-xs text-muted-foreground ml-auto">{items.length}</span>
      </div>

      {/* Cards */}
      <ScrollArea className="flex-1 overflow-hidden">
        <div className="flex flex-col gap-2 px-1 pb-4">
          {items.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              No opportunities
            </div>
          ) : (
            items.map(op => <OpportunityCard key={op.id} opportunity={op} onClick={() => onSelect(op)} />)
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
