import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'VENDOR') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get vendor
    const vendor = await prisma.vendor.findUnique({
      where: { userId: session.user.id },
    })

    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Get query matches for this vendor
    const matches = await prisma.queryMatch.findMany({
      where: { vendorId: vendor.id },
      include: {
        query: {
          select: {
            id: true,
            queryText: true,
            buyerName: true,
            buyerEmail: true,
            buyerCompany: true,
            createdAt: true,
            isAnonymous: true,
          },
        },
        program: {
          select: {
            programName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return NextResponse.json({
      matches: matches.map((m) => ({
        id: m.id,
        queryId: m.query.id,
        queryText: m.query.queryText,
        programName: m.program.programName,
        score: m.score,
        reasoning: m.reasoning,
        buyerInfo: m.query.isAnonymous
          ? { anonymous: true }
          : {
              name: m.query.buyerName,
              email: m.query.buyerEmail,
              company: m.query.buyerCompany,
            },
        createdAt: m.createdAt,
      })),
    })
  } catch (error) {
    console.error('Error fetching vendor queries:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
