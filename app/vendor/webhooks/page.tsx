'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Link from 'next/link'

export default function WebhooksPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [webhooks, setWebhooks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    url: '',
    secret: '',
    events: ['query.matched'],
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user.role !== 'VENDOR') {
      router.push('/')
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user.role === 'VENDOR') {
      fetchWebhooks()
    }
  }, [session])

  const fetchWebhooks = async () => {
    try {
      const response = await fetch('/api/vendor/webhooks')
      const data = await response.json()
      if (response.ok) {
        setWebhooks(data.webhooks)
      }
    } catch (error) {
      console.error('Error fetching webhooks:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/vendor/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        setFormData({ url: '', secret: '', events: ['query.matched'] })
        setShowForm(false)
        fetchWebhooks()
      } else {
        const data = await response.json()
        alert('Error: ' + data.error)
      }
    } catch (error) {
      console.error('Error creating webhook:', error)
      alert('Failed to create webhook')
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary">Webhook Management</h1>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/vendor/dashboard">Dashboard</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Home</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">CRM Integration</h2>
          <p className="text-muted-foreground">
            Configure webhooks to automatically send buyer data to your CRM
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>About Webhooks</CardTitle>
            <CardDescription>
              When a buyer query matches your programs, we'll send the buyer's information to
              your webhook URL in real-time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-2">
              The webhook payload includes:
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Buyer contact information (if provided)</li>
              <li>Query text and requirements</li>
              <li>Match score and reasoning</li>
              <li>Timestamp</li>
            </ul>
          </CardContent>
        </Card>

        {!showForm && (
          <Button onClick={() => setShowForm(true)} className="mb-6">
            Add New Webhook
          </Button>
        )}

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Create Webhook</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateWebhook} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="url">Webhook URL</Label>
                  <Input
                    id="url"
                    type="url"
                    placeholder="https://your-crm.com/api/webhooks"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    We'll send POST requests to this URL
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secret">Secret Key (Optional)</Label>
                  <Input
                    id="secret"
                    placeholder="Optional secret for webhook verification"
                    value={formData.secret}
                    onChange={(e) => setFormData({ ...formData, secret: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    This will be included in the X-Webhook-Secret header
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Create Webhook</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Active Webhooks</h3>
          {webhooks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No webhooks configured yet</p>
              </CardContent>
            </Card>
          ) : (
            webhooks.map((webhook) => (
              <Card key={webhook.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg font-mono">{webhook.url}</CardTitle>
                      <CardDescription>
                        Events: {webhook.events.join(', ')}
                      </CardDescription>
                    </div>
                    <div className="text-sm">
                      <span
                        className={`px-2 py-1 rounded-full ${
                          webhook.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {webhook.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  )
}
