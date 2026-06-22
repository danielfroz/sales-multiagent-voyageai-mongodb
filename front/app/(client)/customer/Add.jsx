'use client'

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAlert, useApi } from "@/hooks"
import { Phone, User, X } from "lucide-react"
import { useState } from "react"
import { v7 } from "uuid"

const Add = ({ dismiss, onCreated }) => {
  const api = useApi()
  const alert = useAlert()
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [saving, setSaving] = useState(false)

  function save() {
    if (!name.trim() || !mobile.trim()) {
      alert.error('Name and phone are required')
      return
    }

    setSaving(true)
    const id = v7()
    const cmd = {
      id,
      sid: id,
      customer: {
        id,
        name: name.trim(),
        mobile: mobile.trim(),
      }
    }
    api.post('/customer/create', cmd)
      .then(() => {
        alert.info({ msg: 'Customer created' })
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
          <CardTitle>New Customer</CardTitle>
          <Button variant="ghost" size="icon-sm" type="button" onClick={dismiss}>
            <X className="size-4" />
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name" className="text-xs font-medium">Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <Input
                id="name"
                type="text"
                placeholder="Customer name"
                value={name}
                onChange={e => setName(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mobile" className="text-xs font-medium">Phone</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <Input
                id="mobile"
                type="tel"
                placeholder="5511999999999"
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                className="pl-9"
              />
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
