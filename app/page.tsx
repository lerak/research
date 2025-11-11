'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Link from 'next/link'

export default function Home() {
  const { data: session } = useSession()
  const [query, setQuery] = useState('')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Array<{ role: string; content: string; matches?: any[] }>>([])
  const [loading, setLoading] = useState(false)
  const [showContactForm, setShowContactForm] = useState(false)
  const [contactInfo, setContactInfo] = useState({ name: '', email: '', company: '' })

  const handleSubmitQuery = async () => {
    if (!query.trim()) return

    setLoading(true)
    setMessages((prev) => [...prev, { role: 'user', content: query }])

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          conversationId,
          ...(showContactForm && contactInfo),
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setConversationId(data.conversationId)
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.response, matches: data.matches },
        ])
        setQuery('')
      } else {
        alert('Error: ' + data.error)
      }
    } catch (error) {
      console.error('Error submitting query:', error)
      alert('Failed to submit query')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <header className="border-b bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary">VendorMatch AI</h1>
          <div className="flex gap-2">
            {session ? (
              <>
                <span className="text-sm text-muted-foreground py-2 px-3">
                  {session.user.email}
                </span>
                <Button variant="outline" asChild>
                  <Link href={`/${session.user.role.toLowerCase()}/dashboard`}>
                    Dashboard
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" asChild>
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Register</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Find Your Perfect B2B Vendor</h2>
          <p className="text-lg text-muted-foreground">
            Describe your needs and let AI match you with the best vendors
          </p>
        </div>

        {messages.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Start Your Search</CardTitle>
              <CardDescription>
                Describe what you're looking for in a vendor. Be as specific as possible about your
                requirements, budget, timeline, and any technical needs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Example: I'm looking for a cloud hosting provider that can handle 10k monthly active users, with 99.9% uptime SLA, under $500/month..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rows={6}
              />
              {!session && (
                <div className="space-y-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="showContact"
                      checked={showContactForm}
                      onChange={(e) => setShowContactForm(e.target.checked)}
                      className="mr-2"
                    />
                    <Label htmlFor="showContact" className="text-sm">
                      I want vendors to contact me (optional)
                    </Label>
                  </div>
                  {showContactForm && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      <div>
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={contactInfo.name}
                          onChange={(e) =>
                            setContactInfo({ ...contactInfo, name: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={contactInfo.email}
                          onChange={(e) =>
                            setContactInfo({ ...contactInfo, email: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="company">Company</Label>
                        <Input
                          id="company"
                          value={contactInfo.company}
                          onChange={(e) =>
                            setContactInfo({ ...contactInfo, company: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
              <Button onClick={handleSubmitQuery} disabled={loading} className="w-full">
                {loading ? 'Searching...' : 'Find Vendors'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {messages.map((msg, idx) => (
              <Card key={idx} className={msg.role === 'user' ? 'bg-blue-50' : ''}>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold uppercase">
                    {msg.role === 'user' ? 'Your Query' : 'AI Response'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap mb-4">{msg.content}</p>
                  {msg.matches && msg.matches.length > 0 && (
                    <div className="space-y-4 mt-6">
                      <h3 className="font-semibold text-lg">Matching Vendors:</h3>
                      {msg.matches.map((match, i) => (
                        <Card key={i} className="bg-white">
                          <CardHeader>
                            <CardTitle className="text-lg">
                              {match.companyName} - {match.programName}
                            </CardTitle>
                            <CardDescription>Match Score: {match.score}%</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-2">
                            <p className="text-sm font-medium">Why this match:</p>
                            <p className="text-sm text-muted-foreground">{match.reasoning}</p>
                            {match.pricing && (
                              <p className="text-sm">
                                <strong>Pricing:</strong> {match.pricing}
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            <Card>
              <CardContent className="pt-6">
                <Textarea
                  placeholder="Ask a follow-up question or provide more details..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  rows={4}
                />
                <Button onClick={handleSubmitQuery} disabled={loading} className="w-full mt-4">
                  {loading ? 'Sending...' : 'Continue Conversation'}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {!session && messages.length > 0 && (
          <Card className="mt-6 bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle>Want to save your search history?</CardTitle>
              <CardDescription>
                Register for free to access your queries anytime
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href="/register">Create Free Account</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
