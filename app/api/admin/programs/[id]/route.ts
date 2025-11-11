import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateEmbedding } from '@/lib/openai'
import { Prisma } from '@prisma/client'

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { id } = params

    // If description or requirements changed, regenerate embedding
    let embedding = undefined
    if (body.programName || body.description || body.requirements) {
      const program = await prisma.vendorProgram.findUnique({
        where: { id },
      })

      if (program) {
        const textForEmbedding = `${body.programName || program.programName}\n${
          body.description || program.description
        }\n${body.requirements || program.requirements}`
        const embeddingArray = await generateEmbedding(textForEmbedding)
        const embeddingString = `[${embeddingArray.join(',')}]`
        embedding = Prisma.sql`${embeddingString}::vector` as any
      }
    }

    const program = await prisma.vendorProgram.update({
      where: { id },
      data: {
        ...body,
        ...(embedding && { embedding }),
      },
    })

    return NextResponse.json({ program })
  } catch (error) {
    console.error('Error updating program:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await prisma.vendorProgram.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting program:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
