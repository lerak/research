'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'

export default function VendorDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [matches, setMatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user.role !== 'VENDOR') {
      router.push('/')
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user.role === 'VENDOR') {
      fetchMatches()
    }
  }, [session])

  const fetchMatches = async () => {
    try {
      const response = await fetch('/api/vendor/queries')
      const data = await response.json()
      if (response.ok) {
        setMatches(data.matches)
      }
    } catch (error) {
      console.error('Error fetching matches:', error)
    } finally {
      setLoading(false)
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
          <h1 className="text-2xl font-bold text-primary">Vendor Dashboard</h1>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/vendor/webhooks">Webhooks</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Home</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Query Matches</h2>
          <p className="text-muted-foreground">
            Buyer queries where your programs were recommended
          </p>
        </div>

        {matches.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">No matches yet</p>
              <p className="text-sm text-muted-foreground">
                When buyers search for vendors matching your programs, they'll appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {matches.map((match) => (
              <Card key={match.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{match.programName}</CardTitle>
                      <CardDescription>
                        Match Score: {match.score}% • {formatDate(match.createdAt)}
                      </CardDescription>
                    </div>
                    {!match.buyerInfo.anonymous && (
                      <div className="text-sm text-right">
                        <p className="font-medium">{match.buyerInfo.name}</p>
                        <p className="text-muted-foreground">{match.buyerInfo.email}</p>
                        {match.buyerInfo.company && (
                          <p className="text-muted-foreground">{match.buyerInfo.company}</p>
                        )}
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm font-medium mb-1">Buyer Query:</p>
                    <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded-md">
                      {match.queryText}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-1">Why you matched:</p>
                    <p className="text-sm text-muted-foreground">{match.reasoning}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
