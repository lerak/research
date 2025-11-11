import OpenAI from 'openai'

if (!process.env.OPENAI_API_KEY) {
  throw new Error('Missing OPENAI_API_KEY environment variable')
}

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

// Generate embeddings for vector search
export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  })
  return response.data[0].embedding
}

// Function to find similar vendor programs using vector similarity
export async function findSimilarPrograms(
  queryEmbedding: number[],
  limit: number = 10
): Promise<any[]> {
  // Note: This requires pgvector extension and raw SQL
  // We'll implement this in the API route
  return []
}
