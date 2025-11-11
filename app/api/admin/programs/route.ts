import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateEmbedding } from '@/lib/openai'
import { z } from 'zod'
import { Prisma } from '@prisma/client'

const programSchema = z.object({
  vendorId: z.string(),
  programName: z.string().min(1),
  description: z.string().min(1),
  requirements: z.string(),
  pricing: z.string().optional(),
  terms: z.string().optional(),
  isActive: z.boolean().default(true),
})

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const programs = await prisma.vendorProgram.findMany({
      include: {
        vendor: {
          select: {
            companyName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ programs })
  } catch (error) {
    console.error('Error fetching programs:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const data = programSchema.parse(body)

    // Generate embedding for semantic search
    const textForEmbedding = `${data.programName}\n${data.description}\n${data.requirements}`
    const embedding = await generateEmbedding(textForEmbedding)
    const embeddingString = `[${embedding.join(',')}]`

    // Create program with embedding
    const program = await prisma.vendorProgram.create({
      data: {
        ...data,
        embedding: Prisma.sql`${embeddingString}::vector` as any,
      },
    })

    return NextResponse.json({ program }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating program:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
