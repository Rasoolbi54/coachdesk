// Centre details: name, city, phone.
import { useEffect, useState } from 'react'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import { Button, Card, ErrorBox, Field, Input, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../utils/format'

export default function Settings() {
  const { updateUser } = useAuth()
  const toast = useToast()
  const { data, loading, error } = useFetch('/centre')
  const [form, setForm] = useState(null)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)

  // Fill the form once the centre has loaded.
  useEffect(() => {
    if (data) setForm({ name: data.centre.name, city: data.centre.city ?? '', phone: data.centre.phone ?? '' })
  }, [data])

  if (loading || (!form && !error)) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaveError('')
    try {
      const res = await api.put('/centre', form)
      updateUser({ centreName: res.data.centre.name, centreCity: res.data.centre.city }) // update the top bar too
      toast('Centre details saved')
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Your centre's details." />
      <Card className="max-w-lg p-6">
        <form onSubmit={save} className="space-y-4">
          <ErrorBox>{saveError}</ErrorBox>
          <Field label="Centre name">
            <Input name="name" required value={form.name} onChange={set} />
          </Field>
          <Field label="City">
            <Input name="city" value={form.city} onChange={set} />
          </Field>
          <Field label="Phone">
            <Input name="phone" type="tel" value={form.phone} onChange={set} />
          </Field>
          <Button type="submit" loading={saving}>Save</Button>
        </form>
      </Card>
    </>
  )
}
