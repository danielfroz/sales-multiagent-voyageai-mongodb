'use client'

import { RSLogo } from "@/components/RSLogo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useAlert, useApi } from "@/hooks"
import * as r from '@/lib/redux'
import { Building, DollarSign, Home, MapPin, Plus, Ruler, Search, User } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { v7 } from "uuid"
import Add from "./Add"

const Page = () => {
  const api = useApi()
  const alert = useAlert()
  const dispatch = useDispatch()
  const router = useRouter()
  const properties = useSelector(state => state.property.properties)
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
    api.post('/property/list', query)
      .then(res => {
        dispatch(r.propertyProperties(res.properties))
      })
      .catch(error => {
        alert.error({ id, error })
      })
      .finally(() => {
        setLoading(false)
      })
  }

  const filtered = properties?.filter(p => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return p.name?.toLowerCase().includes(q)
      || p.city?.toLowerCase().includes(q)
      || p.owner?.name?.toLowerCase().includes(q)
  })

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="bg-zinc-900 text-white px-4 py-5 flex items-center gap-3">
        <RSLogo/>
        <div>
          <h1 className="text-xl font-semibold">Properties</h1>
          <p className="text-sm text-zinc-400 mt-1">Manage property listings</p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4 flex flex-col gap-4">
        {/* Search + Add */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              type="text"
              placeholder="Search by name, city, or owner..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-10 rounded-xl"
            />
          </div>
          <Button onClick={() => setShowAdd(true)} className="h-10 rounded-xl gap-1.5">
            <Plus className="size-4" />
            Add
          </Button>
        </div>

        {/* Add Property Form */}
        {showAdd && (
          <Add
            dismiss={() => setShowAdd(false)}
            onCreated={() => {
              setShowAdd(false)
              list()
            }}
          />
        )}

        {/* Property List */}
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : filtered && filtered.length > 0 ? (
          <div className="flex flex-col gap-3">
            {filtered.map(property => (
              <Card key={property.id} className="cursor-pointer hover:ring-2 hover:ring-zinc-300 dark:hover:ring-zinc-600 transition-all" onClick={() => router.push(`/admin/property/${property.id}`)}>
                <CardContent className="flex gap-4 py-3">
                  <div className="flex items-center justify-center size-12 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">
                    <Home className="size-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm truncate">{property.name}</p>
                      <Badge variant={property.type === 'selling' ? 'default' : 'secondary'}>
                        {property.type}
                      </Badge>
                      {!property.active && <Badge variant="outline">inactive</Badge>}
                    </div>
                    {property.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{property.description}</p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" />
                        {property.city}, {property.country}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="size-3" />
                        {property.owner?.name}
                      </span>
                      <span className="flex items-center gap-1">
                        <Building className="size-3" />
                        {property.rooms} rooms
                      </span>
                      <span className="flex items-center gap-1">
                        <Ruler className="size-3" />
                        {property.size} m²
                      </span>
                      <span className="flex items-center gap-1">
                        <DollarSign className="size-3" />
                        {property.price?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !loading && properties ? (
          <div className="text-center py-12 text-zinc-400">
            <Home className="size-10 mx-auto mb-3 text-zinc-300" />
            <p className="text-sm">{search ? 'No properties match your search' : 'No properties yet'}</p>
            <p className="text-xs mt-1">Click "Add" to create one</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default Page
