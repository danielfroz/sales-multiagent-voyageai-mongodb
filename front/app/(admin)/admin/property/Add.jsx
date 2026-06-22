'use client'

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAlert, useApi } from "@/hooks"
import { X } from "lucide-react"
import { useState } from "react"
import { v7 } from "uuid"

const Add = ({ dismiss, onCreated }) => {
  const api = useApi()
  const alert = useAlert()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    ownerName: '',
    type: 'renting',
    city: '',
    country: '',
    rooms: '',
    size: '',
    price: '',
  })

  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function save() {
    if (!form.name.trim() || !form.ownerName.trim() || !form.city.trim() || !form.country.trim()) {
      alert.error('Name, owner, city, and country are required')
      return
    }

    setSaving(true)
    const id = v7()
    const ownerId = v7()
    const cmd = {
      id,
      sid: id,
      property: {
        id,
        active: true,
        name: form.name.trim(),
        description: form.description.trim(),
        owner: {
          id: ownerId,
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

    api.post('/property/create', cmd)
      .then(() => {
        alert.info({ msg: 'Property created' })
        onCreated?.()
      })
      .catch(error => {
        alert.error({ id, error })
      })
      .finally(() => {
        setSaving(false)
      })
  }

  return (
    <form onSubmit={e => { e.preventDefault(); save() }}>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>New Property</CardTitle>
          <Button variant="ghost" size="icon-sm" type="button" onClick={dismiss}>
            <X className="size-4" />
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name" className="text-xs font-medium">Name *</Label>
            <Input id="name" placeholder="Property name" value={form.name} onChange={e => update('name', e.target.value)} />
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description" className="text-xs font-medium">Description</Label>
            <Textarea id="description" placeholder="Brief description of the property" value={form.description} onChange={e => update('description', e.target.value)} rows={2} />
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
          <Button variant="outline" type="button" onClick={dismiss}>Cancel</Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}

export default Add
