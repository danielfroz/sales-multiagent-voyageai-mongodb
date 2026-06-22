'use client'

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAlert, useApi } from "@/hooks"
import * as r from '@/lib/redux'
import { ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { use, useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { v7 } from "uuid"
import { RSLogo } from "@/components/RSLogo"

const Page = ({ params }) => {
  const { id } = use(params)
  const api = useApi()
  const alert = useAlert()
  const router = useRouter()
  const dispatch = useDispatch()
  const properties = useSelector(state => state.property.properties)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(null)

  useEffect(() => {
    const property = properties?.find(p => p.id === id)
    if (property) {
      setForm({
        active: property.active ?? true,
        name: property.name ?? '',
        description: property.description ?? '',
        ownerId: property.owner?.id ?? '',
        ownerName: property.owner?.name ?? '',
        type: property.type ?? 'renting',
        city: property.city ?? '',
        country: property.country ?? '',
        rooms: property.rooms?.toString() ?? '',
        size: property.size?.toString() ?? '',
        price: property.price?.toString() ?? '',
      })
    }
  }, [id, properties])

  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function save() {
    if (!form.name.trim() || !form.ownerName.trim() || !form.city.trim() || !form.country.trim()) {
      alert.error('Name, owner, city, and country are required')
      return
    }

    setSaving(true)
    const sid = v7()
    const cmd = {
      id: sid,
      sid,
      property: {
        id,
        active: form.active,
        name: form.name.trim(),
        description: form.description.trim(),
        owner: {
          id: form.ownerId || v7(),
          name: form.ownerName.trim(),
        },
        type: form.type,
        city: form.city.trim(),
        country: form.country.trim(),
        rooms: parseInt(form.rooms) || 0,
        size: parseFloat(form.size) || 0,
        price: parseFloat(form.price) || 0,
      }
    }

    api.post('/property/save', cmd)
      .then(() => {
        alert.info({ msg: 'Property updated' })
        // Update the property in the redux list
        const updated = properties.map(p => p.id === id ? cmd.property : p)
        dispatch(r.propertyProperties(updated))
      })
      .catch(error => {
        alert.error({ id: sid, error })
      })
      .finally(() => {
        setSaving(false)
      })
  }

  if (!form) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center text-muted-foreground text-sm">
        Property not found
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="bg-zinc-900 text-white px-4 py-5 flex items-center gap-3">
        <RSLogo size="sm" />
        <button onClick={() => router.push('/admin/property')} className="p-1 rounded hover:bg-zinc-800 transition-colors">
          <ArrowLeft className="size-5" />
        </button>
        <div>
          <h1 className="text-xl font-semibold">Edit Property</h1>
          <p className="text-xs text-zinc-400 mt-0.5">{id}</p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4">
        <form onSubmit={e => { e.preventDefault(); save() }}>
          <Card>
            <CardHeader>
              <CardTitle>Property Details</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {/* Active + Name */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Switch id="active" checked={form.active} onCheckedChange={v => update('active', v)} />
                  <Label htmlFor="active" className="text-xs font-medium">Active</Label>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name" className="text-xs font-medium">Name *</Label>
                <Input id="name" placeholder="Property name" value={form.name} onChange={e => update('name', e.target.value)} />
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="description" className="text-xs font-medium">Description</Label>
                <Textarea id="description" placeholder="Brief description" value={form.description} onChange={e => update('description', e.target.value)} rows={2} />
              </div>

              {/* Owner + Type */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ownerName" className="text-xs font-medium">Owner *</Label>
                  <Input id="ownerName" placeholder="Owner name" value={form.ownerName} onChange={e => update('ownerName', e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-medium">Type</Label>
                  <Select value={form.type} onValueChange={v => update('type', v)}>
                    <SelectTrigger className="w-full h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="renting">Renting</SelectItem>
                      <SelectItem value="selling">Selling</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* City + Country */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="city" className="text-xs font-medium">City *</Label>
                  <Input id="city" placeholder="City" value={form.city} onChange={e => update('city', e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="country" className="text-xs font-medium">Country *</Label>
                  <Input id="country" placeholder="Country" value={form.country} onChange={e => update('country', e.target.value)} />
                </div>
              </div>

              {/* Rooms + Size + Price */}
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="rooms" className="text-xs font-medium">Rooms</Label>
                  <Input id="rooms" type="number" min="0" placeholder="3" value={form.rooms} onChange={e => update('rooms', e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="size" className="text-xs font-medium">Size (m²)</Label>
                  <Input id="size" type="number" min="0" step="any" placeholder="120" value={form.size} onChange={e => update('size', e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="price" className="text-xs font-medium">Price</Label>
                  <Input id="price" type="number" min="0" step="any" placeholder="250000" value={form.price} onChange={e => update('price', e.target.value)} />
                </div>
              </div>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => router.push('/admin/property')}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>
    </div>
  )
}

export default Page
