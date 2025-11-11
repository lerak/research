import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { processQuery } from '@/lib/ai-service'
import { z } from 'zod'

const querySchema = z.object({
  query: z.string().min(1),
  conversationId: z.string().optional(),
  buyerName: z.string().optional(),
  buyerEmail: z.string().email().optional(),
  buyerCompany: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const body = await req.json()
    const { query, conversationId, buyerName, buyerEmail, buyerCompany } =
      querySchema.parse(body)

    // Generate or get session ID for anonymous users
    const sessionId = session?.user?.id || req.headers.get('x-session-id') || crypto.randomUUID()

    // Process the query with AI
    const result = await processQuery(
      query,
      session?.user?.id || null,
      sessionId,
      conversationId
    )

    // Update query with buyer info if provided
    if (buyerName || buyerEmail || buyerCompany) {
      await prisma.query.update({
        where: { id: result.queryId },
        data: {
          buyerName,
          buyerEmail,
          buyerCompany,
        },
      })
    }

    // Trigger webhooks for matched vendors (async, don't wait)
    if (result.matches.length > 0) {
      triggerVendorWebhooks(result.queryId, result.matches).catch(console.error)
    }

    return NextResponse.json({
      response: result.response,
      queryId: result.queryId,
      conversationId: result.conversationId,
      matches: result.matches.map((m) => ({
        companyName: m.companyName,
        programName: m.programName,
        score: m.score,
        reasoning: m.reasoning,
        description: m.program.description,
        pricing: m.program.pricing,
      })),
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Query processing error:', error)
    return NextResponse.json(
      { error: 'Failed to process query' },
      { status: 500 }
    )
  }
}

// Trigger webhooks for vendors whose programs matched
async function triggerVendorWebhooks(queryId: string, matches: any[]) {
  const { prisma } = await import('@/lib/prisma')

  const vendorIds = [...new Set(matches.map((m) => m.vendorId))]

  const webhooks = await prisma.webhook.findMany({
    where: {
      vendorId: { in: vendorIds },
      isActive: true,
      events: { has: 'query.matched' },
    },
  })

  for (const webhook of webhooks) {
    const vendorMatches = matches.filter((m) => m.vendorId === webhook.vendorId)
    const queryMatchIds = await prisma.queryMatch.findMany({
      where: {
        queryId,
        vendorId: webhook.vendorId,
      },
      select: { id: true },
    })

    for (const { id: queryMatchId } of queryMatchIds) {
      const payload = {
        event: 'query.matched',
        queryId,
        matches: vendorMatches,
        timestamp: new Date().toISOString(),
      }

      // Create webhook delivery record
      const delivery = await prisma.webhookDelivery.create({
        data: {
          webhookId: webhook.id,
          queryMatchId,
          payload: JSON.stringify(payload),
          status: 'pending',
        },
      })

      // Attempt to deliver webhook
      try {
        const response = await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Secret': webhook.secret || '',
          },
          body: JSON.stringify(payload),
        })

        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: response.ok ? 'success' : 'failed',
            statusCode: response.status,
            response: await response.text(),
            attempts: 1,
            lastAttemptAt: new Date(),
          },
        })
      } catch (error: any) {
        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: 'failed',
            response: error.message,
            attempts: 1,
            lastAttemptAt: new Date(),
          },
        })
      }
    }
  }
}
