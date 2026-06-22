'use client'

import { RSLogo } from "@/components/RSLogo"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useAlert, useApi } from "@/hooks"
import * as r from '@/lib/redux'
import { format } from "date-fns"
import { ArrowLeft, Bot, DollarSign, Home, MapPin, Phone, Ruler, User } from "lucide-react"
import { useRouter } from "next/navigation"
import { use, useEffect, useState } from "react"
import Markdown from "react-markdown"
import { useDispatch, useSelector } from "react-redux"
import { v7 } from "uuid"

const STATUS_CONFIG = {
  qualifying: { label: 'Qualifying', color: 'bg-blue-500' },
  scheduling: { label: 'Scheduling', color: 'bg-amber-500' },
  completed:  { label: 'Completed',  color: 'bg-emerald-500' },
}

const OPERATION_LABEL = {
  buy: 'Buy',
  rent: 'Rent',
}

const Page = ({ params }) => {
  const { id } = use(params)
  const router = useRouter()
  const dispatch = useDispatch()
  const opportunity = useSelector(state => state.opportunity.opportunity)
  const opportunities = useSelector(state => state.opportunity.opportunities)

  useEffect(() => {
    if (!opportunity || opportunity.id !== id) {
      const found = opportunities?.find(o => o.id === id)
      if (found) {
        dispatch(r.opportunityOpportunity(found))
      }
    }
  }, [id, opportunities])

  if (!opportunity || opportunity.id !== id) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center text-muted-foreground text-sm">
        Opportunity not found
      </div>
    )
  }

  const op = opportunity
  const statusCfg = STATUS_CONFIG[op.status] ?? STATUS_CONFIG.unknown

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="bg-zinc-900 text-white px-4 py-5 flex items-center gap-3">
        <RSLogo />
        <button onClick={() => router.push('/admin/opportunity')} className="p-1 rounded hover:bg-zinc-800 transition-colors">
          <ArrowLeft className="size-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold">Opportunity</h1>
          <p className="text-xs text-zinc-400 mt-0.5">{id}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${statusCfg.color}`} />
          <span className="text-sm font-medium">{statusCfg.label}</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4 flex flex-col gap-4">
        <Details/>
        <Conversation/>
      </div>
    </div>
  )
}

export default Page

const Details = () => {
  const opportunity = useSelector(state => state.opportunity.opportunity)
  const op = opportunity
  const statusCfg = STATUS_CONFIG[op.status] ?? STATUS_CONFIG.unknown

  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Customer */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">
            <User className="size-5" />
          </div>
          <div>
            <p className="font-medium text-sm">{op.customer?.name}</p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Phone className="size-3" />
              <span>{op.customer?.mobile}</span>
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">Operation</span>
            <span className="text-sm font-medium">
              {op.operation ? (OPERATION_LABEL[op.operation] ?? op.operation) : '—'}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">Location</span>
            <div className="flex items-center gap-1 text-sm font-medium">
              {op.location ? (
                <>
                  <MapPin className="size-3 text-muted-foreground" />
                  {op.location}
                </>
              ) : '—'}
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">Budget</span>
            <div className="flex items-center gap-1 text-sm font-medium">
              {op.budget != null ? (
                <>
                  <DollarSign className="size-3 text-muted-foreground" />
                  {op.budget.toLocaleString()}
                </>
              ) : '—'}
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">Status</span>
            <Badge variant="secondary" className="w-fit">
              {statusCfg.label}
            </Badge>
          </div>
        </div>

        {/* Property match */}
        {op.property && (
          <div className="rounded-lg border bg-zinc-50 dark:bg-zinc-800 p-3">
            <p className="text-xs text-muted-foreground mb-2">Matched Property</p>
            <div className="flex items-center gap-3">
              <Home className="size-5 text-zinc-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{op.property.name}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" />{op.property.city}
                  </span>
                  <span className="flex items-center gap-1">
                    <Ruler className="size-3" />{op.property.size}m²
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="size-3" />${op.property.price?.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Timestamps */}
        <div className="flex gap-4 text-xs text-muted-foreground">
          {op.created && <span>Created: {format(new Date(op.created), 'dd/MM/yyyy HH:mm')}</span>}
          {op.updated && <span>Updated: {format(new Date(op.updated), 'dd/MM/yyyy HH:mm')}</span>}
        </div>
      </CardContent>
    </Card>
  )
}

const Conversation = () => {
  const api = useApi()
  const alert = useAlert()
  const opportunity = useSelector(state => state.opportunity.opportunity)
  const [messages, setMessages] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    load()
  }, [ opportunity ])

  function load() {
    if(!opportunity)
      return

    setLoading(true)

    const sid = v7()
    const query = {
      id: sid,
      sid,
      customer: opportunity.customer.id,
      opportunity: opportunity.id,
    }
    api.post('/chat/message/list', query)
      .then(res => {
        setMessages(res.messages ?? [])
      })
      .catch(error => {
        alert.error({ id: sid, error })
      })
      .finally(() => {
        setLoading(false)
      })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Conversation</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : messages && messages.length > 0 ? (
          <div className="h-[500px]">
            <ScrollArea className="h-full">
              <div className="flex flex-col gap-3 pr-2">
                {messages.map((msg, idx) => (
                  <ChatBubble key={msg.id ?? idx} message={msg} />
                ))}
              </div>
            </ScrollArea>
          </div>
        ) : (
          <div className="text-center py-8 text-sm text-muted-foreground">
            <Bot className="size-8 mx-auto mb-2 text-zinc-300" />
            <p>No messages in this conversation</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const ChatBubble = ({ message }) => {
  const isUser = message.sender === 'user' || message.role === 'human'

  return (
    <div className={`flex items-end gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <Avatar size="sm">
        <AvatarFallback className={isUser ? 'bg-emerald-600 text-white' : 'bg-zinc-700 text-white'}>
          {isUser ? <User className="size-3" /> : <Bot className="size-3" />}
        </AvatarFallback>
      </Avatar>
      <div
        className={`
          relative max-w-[75%] rounded-2xl px-4 py-2 text-sm
          ${isUser
            ? 'bg-emerald-500 text-white rounded-br-sm'
            : 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 rounded-bl-sm'
          }
        `}
      >
        <div className="markdown-bubble break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
          <Markdown>{message.content}</Markdown>
        </div>
        <span className={`text-[10px] mt-1 block text-right ${isUser ? 'text-emerald-100' : 'text-zinc-400'}`}>
          {message.created ? format(new Date(message.created), 'HH:mm') : ''}
        </span>
      </div>
    </div>
  )
}
