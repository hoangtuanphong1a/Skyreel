import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { PlaceResult } from '../api/geo'
import { createProject } from '../api/projects'
import { LimitError, type Template } from '../api/types'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field } from '../ui/Field'
import { AddressSearch } from './AddressSearch'

export function LimitNotice({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-card border border-line bg-accent-soft px-3 py-2.5 text-sm text-fg">
      {message}. <Link to="/bang-gia" className="font-medium text-accent underline underline-offset-2">Xem bảng giá</Link> hoặc xoá bớt dự án cũ.
    </div>
  )
}

export function CreateProjectDialog({ template, onClose }: { template: Template | null; onClose: () => void }) {
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [place, setPlace] = useState<PlaceResult | null>(null)
  const [limit, setLimit] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!template || !place) return
    setBusy(true)
    try {
      const p = await createProject({ name: name || place.name, address: place.address, center: place.center, templateId: template.id })
      nav(`/du-an/${p.id}/sua`)
    } catch (e) {
      if (e instanceof LimitError) setLimit(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={!!template}
      onClose={onClose}
      title={template ? `Dùng mẫu: ${template.name}` : ''}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Huỷ</Button>
        <Button onClick={submit} disabled={!place || busy}>Tạo dự án</Button>
      </>}
    >
      <div className="flex flex-col gap-4 text-fg">
        {limit && <LimitNotice message={limit} />}
        <AddressSearch onPick={setPlace} />
        <Field label="Tên dự án" hint="Bỏ trống thì lấy theo địa chỉ" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
    </Dialog>
  )
}
