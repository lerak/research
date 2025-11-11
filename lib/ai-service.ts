import { openai, generateEmbedding } from './openai'
import { prisma } from './prisma'
import { Prisma } from '@prisma/client'

export interface VendorMatch {
  vendorId: string
  programId: string
  programName: string
  companyName: string
  score: number
  reasoning: string
  program: any
}

export interface ConversationContext {
  conversationId?: string
  queryId?: string
  messages: Array<{ role: string; content: string }>
}

// System prompt for the AI assistant
const SYSTEM_PROMPT = `You are an expert B2B vendor matching assistant. Your role is to help buyers find the best vendor programs that match their specific needs.

When a buyer describes their requirements, you should:
1. Ask clarifying questions if important details are missing (budget, timeline, technical requirements, scale, etc.)
2. Extract key requirements from their query
3. Match them with the most suitable vendor programs
4. Explain WHY each vendor is a good match based on their specific needs

Be conversational, professional, and thorough. Always prioritize accuracy over quantity - it's better to recommend 3 perfect matches than 10 mediocre ones.

If the query is vague or missing critical information, ask specific follow-up questions before making recommendations.`

// Extract structured requirements from conversation
export async function extractRequirements(query: string): Promise<any> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `Extract structured requirements from the buyer's query. Return a JSON object with these fields:
- industry: string (if mentioned)
- budget: string (if mentioned)
- timeline: string (if mentioned)
- scale: string (e.g., "enterprise", "mid-market", "small business")
- requirements: string[] (list of specific needs)
- missingInfo: string[] (important details not provided)`,
      },
      { role: 'user', content: query },
    ],
    response_format: { type: 'json_object' },
  })

  return JSON.parse(response.choices[0].message.content || '{}')
}

// Check if we need more information before matching
export async function needsClarification(
  query: string,
  conversationHistory: Array<{ role: string; content: string }>
): Promise<{ needsClarification: boolean; question?: string }> {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...conversationHistory,
    { role: 'user', content: query },
  ]

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      ...messages,
      {
        role: 'system',
        content: `Based on this conversation, determine if you have enough information to recommend vendors.
        Respond with JSON: {"needsClarification": boolean, "question": "string if true"}
        Important information includes: industry, budget range, timeline, scale/size, specific technical requirements.`,
      },
    ],
    response_format: { type: 'json_object' },
  })

  return JSON.parse(response.choices[0].message.content || '{"needsClarification": false}')
}

// Find matching vendors using semantic search and AI reasoning
export async function findMatchingVendors(
  query: string,
  conversationContext: ConversationContext
): Promise<VendorMatch[]> {
  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query)

  // Convert embedding array to Prisma compatible format
  const embeddingString = `[${queryEmbedding.join(',')}]`

  // Find similar programs using pgvector cosine similarity
  // Note: This uses raw SQL because Prisma doesn't fully support pgvector yet
  const similarPrograms = await prisma.$queryRaw<any[]>`
    SELECT
      vp.id,
      vp."vendorId",
      vp."programName",
      vp.description,
      vp.requirements,
      vp.pricing,
      v."companyName",
      v.description as "vendorDescription",
      1 - (vp.embedding <=> ${embeddingString}::vector) as similarity
    FROM "vendor_programs" vp
    INNER JOIN "vendors" v ON v.id = vp."vendorId"
    WHERE vp."isActive" = true AND v."isActive" = true
    AND vp.embedding IS NOT NULL
    ORDER BY vp.embedding <=> ${embeddingString}::vector
    LIMIT 15
  `

  if (similarPrograms.length === 0) {
    return []
  }

  // Use AI to rank and explain matches
  const programsContext = similarPrograms.map((p) => ({
    id: p.id,
    vendorId: p.vendorId,
    companyName: p.companyName,
    programName: p.programName,
    description: p.description,
    requirements: p.requirements,
    pricing: p.pricing,
    similarity: p.similarity,
  }))

  const rankingResponse = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationContext.messages,
      {
        role: 'system',
        content: `Here are potential vendor programs that might match the buyer's needs:\n\n${JSON.stringify(
          programsContext,
          null,
          2
        )}\n\nRank the top 5-7 best matches and provide reasoning for each. Return JSON array with format:
        [{"programId": "id", "score": 0-100, "reasoning": "why this is a good match"}]`,
      },
    ],
    response_format: { type: 'json_object' },
  })

  const rankings = JSON.parse(rankingResponse.choices[0].message.content || '{"matches": []}')
  const matches = rankings.matches || rankings.rankings || []

  // Map rankings back to full program details
  const vendorMatches: VendorMatch[] = matches
    .map((match: any) => {
      const program = similarPrograms.find((p) => p.id === match.programId)
      if (!program) return null

      return {
        vendorId: program.vendorId,
        programId: program.id,
        programName: program.programName,
        companyName: program.companyName,
        score: match.score,
        reasoning: match.reasoning,
        program: {
          description: program.description,
          requirements: program.requirements,
          pricing: program.pricing,
          similarity: program.similarity,
        },
      }
    })
    .filter(Boolean) as VendorMatch[]

  return vendorMatches
}

// Generate conversational response with vendor matches
export async function generateResponse(
  query: string,
  conversationContext: ConversationContext,
  vendorMatches: VendorMatch[]
): Promise<string> {
  const matchesContext =
    vendorMatches.length > 0
      ? `\n\nBased on the requirements, here are the best matching vendor programs:\n${vendorMatches
          .map(
            (m, i) =>
              `${i + 1}. ${m.companyName} - ${m.programName} (Match score: ${m.score}%)\n   ${m.reasoning}`
          )
          .join('\n\n')}`
      : '\n\nI need more specific information to recommend suitable vendors.'

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationContext.messages,
      { role: 'user', content: query },
      {
        role: 'system',
        content: `${matchesContext}\n\nProvide a helpful, conversational response to the buyer. If there are matches, explain them clearly. If you need more information, ask specific questions.`,
      },
    ],
  })

  return response.choices[0].message.content || 'I apologize, but I encountered an error. Please try again.'
}

// Main function to process a query
export async function processQuery(
  query: string,
  userId: string | null,
  sessionId: string | null,
  conversationId?: string
): Promise<{
  response: string
  queryId: string
  conversationId: string
  matches: VendorMatch[]
}> {
  // Get or create conversation
  let conversation
  let conversationHistory: Array<{ role: string; content: string }> = []

  if (conversationId) {
    conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    })
    if (conversation) {
      conversationHistory = conversation.messages.map((m) => ({
        role: m.role,
        content: m.content,
      }))
    }
  }

  // Create query record
  const queryEmbedding = await generateEmbedding(query)
  const embeddingString = `[${queryEmbedding.join(',')}]`

  const queryRecord = await prisma.query.create({
    data: {
      userId,
      sessionId,
      queryText: query,
      isAnonymous: !userId,
      embedding: Prisma.sql`${embeddingString}::vector` as any,
    },
  })

  // Create or update conversation
  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        queryId: queryRecord.id,
        userId,
        sessionId,
      },
    })
  }

  // Add user message
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: 'user',
      content: query,
    },
  })

  // Check if we need clarification
  const clarification = await needsClarification(query, conversationHistory)

  let vendorMatches: VendorMatch[] = []
  let response: string

  if (clarification.needsClarification) {
    response = clarification.question || 'Could you provide more details?'
  } else {
    // Find matching vendors
    vendorMatches = await findMatchingVendors(query, {
      conversationId: conversation.id,
      queryId: queryRecord.id,
      messages: conversationHistory,
    })

    // Generate response
    response = await generateResponse(
      query,
      { conversationId: conversation.id, messages: conversationHistory },
      vendorMatches
    )

    // Save matches
    if (vendorMatches.length > 0) {
      await prisma.queryMatch.createMany({
        data: vendorMatches.map((match) => ({
          queryId: queryRecord.id,
          vendorId: match.vendorId,
          programId: match.programId,
          score: match.score,
          reasoning: match.reasoning,
        })),
      })
    }
  }

  // Save assistant response
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: 'assistant',
      content: response,
    },
  })

  return {
    response,
    queryId: queryRecord.id,
    conversationId: conversation.id,
    matches: vendorMatches,
  }
}
