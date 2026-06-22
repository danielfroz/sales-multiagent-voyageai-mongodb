'use client'

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useAlert, useApi } from "@/hooks"
import * as r from '@/lib/redux'
import { MessageCircle, Phone, Plus, Search, User } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { v7 } from "uuid"
import Add from "./Add"

const Page = () => {
  const api = useApi()
  const alert = useAlert()
  const router = useRouter()
  const dispatch = useDispatch()
  const customers = useSelector(state => state.customer.customers)
  const [loading, setLoading] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    list()
  }, [])

  function list() {
    setLoading(true)
    const id = v7()
    const query = { id, sid: id }
    api.post('/customer/list', query)
      .then(res => {
        dispatch(r.customerCustomers(res.customers))
      })
      .catch(error => {
        alert.error({ id, error })
      })
      .finally(() => {
        setLoading(false)
      })
  }

  function selectCustomer(customer) {
    dispatch(r.customerCustomer(customer))
    router.push('/chat')
  }

  const filtered = customers?.filter(c => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return c.name?.toLowerCase().includes(q) || c.mobile?.includes(q)
  })

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="flex flex-row items-center gap-2 bg-emerald-600 text-white px-4 py-5">
        <div className='w-20 text-xl font-bold cursor-pointer' onClick={() => router.push('/')}>
          RS
        </div>
        <div>
          <h1 className="text-xl font-semibold">Select Customer</h1>
          <p className="text-sm text-emerald-100 mt-1">Choose a customer to start chatting</p>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4 flex flex-col gap-4">
        {/* Search + Add */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              type="text"
              placeholder="Search by name or phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-10 rounded-xl"
            />
          </div>
          <Button
            onClick={() => setShowAdd(true)}
            className="h-10 rounded-xl gap-1.5"
          >
            <Plus className="size-4" />
            Add
          </Button>
        </div>

        {/* Add Customer Form */}
        {showAdd && (
          <Add
            dismiss={() => setShowAdd(false)}
            onCreated={() => {
              setShowAdd(false)
              list()
            }}
          />
        )}

        {/* Customer List */}
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : filtered && filtered.length > 0 ? (
          <div className="flex flex-col gap-2">
            {filtered.map(customer => (
              <Card
                key={customer.id}
                className="cursor-pointer hover:ring-2 hover:ring-emerald-500 transition-all"
                onClick={() => selectCustomer(customer)}
              >
                <CardContent className="flex items-center gap-3 py-3">
                  <div className="flex items-center justify-center size-10 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <User className="size-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{customer.name}</p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Phone className="size-3" />
                      <span>{customer.mobile}</span>
                    </div>
                  </div>
                  <MessageCircle className="size-5 text-emerald-500 shrink-0" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !loading && customers ? (
          <div className="text-center py-12 text-zinc-400">
            <User className="size-10 mx-auto mb-3 text-zinc-300" />
            <p className="text-sm">{search ? 'No customers match your search' : 'No customers yet'}</p>
            <p className="text-xs mt-1">Click "Add" to create one</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default Page
