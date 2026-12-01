// Teachers and parents of the centre: list, add, edit, remove.
// Each one gets a login (email + password) that the owner sets here.
import { useState } from 'react'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import Modal from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { Button, Card, EmptyState, ErrorBox, Field, Input, Loading, PageHeader, Table, Tabs, Td, Th } from '../../components/ui'
import { errorMessage } from '../../utils/format'

export default function Users() {
  const [role, setRole] = useState('TEACHER')
  const { data, loading, error, reload } = useFetch(`/users?role=${role}`)
  const [editing, setEditing] = useState(undefined)

  const users = data?.users ?? []
  const word = role === 'TEACHER' ? 'teacher' : 'parent'

  return (
    <>
      <PageHeader title="Teachers & parents" subtitle="Everyone here can log in to CoachDesk." actions={<Button onClick={() => setEditing(null)}>Add {word}</Button>} />

      <Tabs
        tabs={[
          { value: 'TEACHER', label: 'Teachers' },
          { value: 'PARENT', label: 'Parents' },
        ]}
        value={role}
        onChange={setRole}
      />

      <div className="mt-4">
        <ErrorBox>{error}</ErrorBox>
        <Card>
          {loading ? (
            <Loading />
          ) : users.length === 0 ? (
            <EmptyState
              title={`No ${word}s yet`}
              text={role === 'TEACHER' ? 'Teachers can mark attendance and enter marks for their batches.' : 'Parents can see their child’s attendance, fees and results.'}
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th className="hidden sm:table-cell">Email</Th>
                  <Th className="hidden md:table-cell">Phone</Th>
                  <Th className="hidden md:table-cell">{role === 'TEACHER' ? 'Batches' : 'Children'}</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const linked = role === 'TEACHER' ? u.batches : u.children
                  return (
                    <tr key={u.id} className="hover:bg-neutral-50">
                      <Td>
                        <p className="font-medium text-neutral-900">{u.name}</p>
                        <p className="text-xs text-neutral-500 sm:hidden">{u.email}</p>
                      </Td>
                      <Td className="hidden sm:table-cell">{u.email}</Td>
                      <Td className="hidden md:table-cell">{u.phone ?? '—'}</Td>
                      <Td className="hidden md:table-cell">{linked.length ? linked.map((l) => l.name).join(', ') : '—'}</Td>
                      <Td className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setEditing(u)}>Edit</Button>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      {editing !== undefined && (
        <UserForm
          user={editing}
          role={role}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            reload()
          }}
        />
      )}
    </>
  )
}

function UserForm({ user, role, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', password: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const word = role === 'TEACHER' ? 'teacher' : 'parent'

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (user) await api.put(`/users/${user.id}`, form)
      else await api.post('/users', { ...form, role })
      toast(user ? 'Saved' : `${word[0].toUpperCase() + word.slice(1)} added. Share their email and password with them.`)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Remove ${user.name}? They won't be able to log in any more.`)) return
    try {
      await api.delete(`/users/${user.id}`)
      toast('Removed')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Modal
      open
      title={user ? `Edit ${word}` : `Add ${word}`}
      onClose={onClose}
      footer={
        <>
          {user && <Button variant="danger" className="mr-auto" onClick={remove}>Remove</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="user-form" loading={saving}>Save</Button>
        </>
      }
    >
      <form id="user-form" onSubmit={save} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Name">
          <Input name="name" required value={form.name} onChange={set} />
        </Field>
        <Field label="Email" hint="They log in with this email.">
          <Input name="email" type="email" required value={form.email} onChange={set} />
        </Field>
        <Field label="Phone">
          <Input name="phone" type="tel" value={form.phone} onChange={set} />
        </Field>
        <Field label={user ? 'New password' : 'Password'} hint={user ? 'Leave empty to keep the current password.' : 'At least 6 characters.'}>
          <Input name="password" type="text" autoComplete="off" required={!user} minLength={6} value={form.password} onChange={set} />
        </Field>
      </form>
    </Modal>
  )
}
