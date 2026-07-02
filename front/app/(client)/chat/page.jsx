'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAlert, useApi } from '@/hooks'
import * as r from '@/lib/redux'
import { format } from 'date-fns'
import { Bot, Phone, Send, Trash2, User } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import { useDispatch, useSelector } from 'react-redux'
import { v7 } from 'uuid'

const Page = () => {
  const api = useApi()
  const alert = useAlert()
  const dispatch = useDispatch()
  const router = useRouter()
  const { session, messages, loading } = useSelector((state) => state.chat)
  const customer = useSelector((state) => state.customer.customer)
  const [input, setInput] = useState('')
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if(!session) {
      dispatch(r.chatSession(v7()))
    }
  }, [])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      const viewport = scrollRef.current.querySelector('[data-slot="scroll-area-viewport"]')
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight
      }
    }
  }, [messages, loading])

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function sendMessage() {
    const text = input.trim()
    if (!text || loading) return

    // Add user message
    dispatch(r.chatAddMessage({
      id: Date.now(),
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    }))
    setInput('')

    const id = v7()
    const cmd = {
      id,
      sid: id,
      sessionid: session,
      customer,
      message: text
    }
    dispatch(r.chatLoading(true))
    api.post('/chat/message/add', cmd)
      .then(res => {
        const { reply, opportunity } = res
        // guarantee that session id is always consistent with opportunity.
        // sometimes we can recover from past opportunities...
        dispatch(r.chatSession(opportunity.id))
        dispatch(r.chatAddMessage({
          id: Date.now(),
          sender: 'ai',
          text: reply,
          timestamp: new Date().toISOString(),
        }))
      })
      .catch(error => {
        alert.error({ id, error })
      })
      .finally(() => {
          dispatch(r.chatLoading(false))
      })
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  function quitCustomer() {
    dispatch(r.chatClear());
    dispatch(r.customerClear())
  }

  return (
    <div className="flex flex-col h-full bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 bg-emerald-600 text-white shadow-md">
        <Avatar className='cursor-pointer' onClick={() => quitCustomer()}>
          <AvatarFallback className="bg-emerald-700 text-white">
            <Bot className="size-4" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h1 className="font-semibold text-base">Agent</h1>
          <p className="text-xs text-emerald-100">
            {loading ? 'typing...' : 'online'}
          </p>
          <div className='text-xs'>{session}</div>
        </div>
        <button 
          className="p-2 rounded-full hover:bg-emerald-700 transition-colors cursor-pointer"
          title="Clear chat"
          onClick={() => quitCustomer()}
        >
          <Trash2 className="size-4" />
        </button>

        {/* Customer info */}
        {customer && (
          <div className="flex items-center gap-2 ml-2 pl-3 border-l border-emerald-500">
            <div className="text-right">
              <p className="text-sm font-medium">{customer.name}</p>
              <div className="flex items-center gap-1 justify-end text-xs text-emerald-100">
                <Phone className="size-3" />
                <span>{customer.mobile}</span>
              </div>
            </div>
            <Avatar size="sm">
              <AvatarFallback className="bg-emerald-700 text-white">
                <User className="size-3" />
              </AvatarFallback>
            </Avatar>
          </div>
        )}
      </header>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 overflow-hidden">
        <div className="flex flex-col gap-3 p-4 min-h-full">
          {messages.length === 0 && (
            <div className="flex-1 flex items-center justify-center text-zinc-400 text-sm py-20">
              <div className="text-center">
                <Bot className="size-12 mx-auto mb-3 text-zinc-300" />
                <p>Send a message to start the conversation</p>
              </div>
            </div>
          )}
          {messages.map((msg) => (
            <ChatBubble key={msg.id} message={msg} />
          ))}
          {loading && <TypingIndicator />}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t bg-white dark:bg-zinc-900 px-4 py-3">
        <div className="flex items-end gap-2 max-w-4xl mx-auto">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="flex-1 resize-none rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent placeholder:text-zinc-400"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            className="flex items-center justify-center size-10 rounded-full bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <Send className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default Page


function ChatBubble({ message }) {
  const isUser = message.sender === 'user'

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
          <Markdown>{message.text}</Markdown>
        </div>
        <span className={`text-[10px] mt-1 block text-right ${isUser ? 'text-emerald-100' : 'text-zinc-400'}`}>
          {format(new Date(message.timestamp), 'HH:mm')}
        </span>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <Avatar size="sm">
        <AvatarFallback className="bg-zinc-700 text-white">
          <Bot className="size-3" />
        </AvatarFallback>
      </Avatar>
      <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1">
          <span className="size-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:0ms]" />
          <span className="size-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
          <span className="size-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  )
}