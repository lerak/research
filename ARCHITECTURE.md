# System Architecture Documentation

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│              Next.js 14 (App Router + React)                 │
│                  Tailwind CSS + Shadcn/ui                    │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ HTTP/API Routes
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                      Backend (API)                           │
│              Next.js API Routes + Server Actions            │
│                     NextAuth.js (Auth)                       │
└──────────┬────────────┬────────────┬─────────────────────────┘
           │            │            │
           │            │            │
     ┌─────▼────┐  ┌───▼────┐  ┌───▼────────┐
     │ OpenAI   │  │ Stripe │  │ PostgreSQL  │
     │  API     │  │  API   │  │  + pgvector │
     └──────────┘  └────────┘  └────────────┘
```

## Components Breakdown

### 1. Frontend Layer (Next.js Client Components)

**Key Pages:**
- `/` - Main search interface (anonymous + authenticated)
- `/login` - Authentication
- `/register` - User registration
- `/buyer/dashboard` - Buyer query history
- `/vendor/dashboard` - Vendor query matches
- `/vendor/webhooks` - CRM integration
- `/admin/*` - Admin management panels

**Routing Strategy:**
- App Router (Next.js 14)
- Server-side rendering for SEO
- Client components for interactivity
- Role-based route protection

### 2. Backend Layer (Next.js API Routes)

**API Structure:**
```
/api
├── /auth
│   ├── [...nextauth]      # Authentication handler
│   └── /register          # User registration
├── /query                 # Main search endpoint
├── /vendor
│   ├── /queries           # Vendor matched queries
│   └── /webhooks          # Webhook CRUD
├── /admin
│   ├── /programs          # AI training / program management
│   ├── /users             # User management
│   └── /billing           # Subscription management
├── /tickets               # Support system
└── /billing
    ├── /create-checkout   # Stripe checkout
    └── /webhook           # Stripe webhook handler
```

### 3. Authentication System

**Implementation:** NextAuth.js with JWT strategy

```typescript
User Roles:
- BUYER: Can search, view history
- VENDOR: Can view matches, manage webhooks
- ADMIN: Full system access

Session Management:
- JWT tokens (stateless)
- Server-side session validation
- Role-based access control (RBAC)
```

**Security Features:**
- bcrypt password hashing (12 rounds)
- CSRF protection (built-in Next.js)
- Secure HTTP-only cookies
- Role verification on every protected route

### 4. AI Matching System

**Core Service:** `/lib/ai-service.ts`

**Workflow:**
```
1. User submits query
   ↓
2. Extract requirements (GPT-4o-mini)
   ↓
3. Check if clarification needed
   ↓
4. Generate embedding (text-embedding-3-small)
   ↓
5. Vector similarity search (pgvector)
   ↓
6. AI ranks and explains matches (GPT-4o-mini)
   ↓
7. Return conversational response + matches
```

**AI Functions:**

```typescript
processQuery()
├── extractRequirements()      // Parse user intent
├── needsClarification()       // Determine if more info needed
├── generateEmbedding()        // Create vector for search
├── findMatchingVendors()      // Semantic search in DB
│   └── Vector similarity (cosine distance)
└── generateResponse()         // Conversational reply
```

**Embedding Strategy:**
- Model: `text-embedding-3-small` (1536 dimensions)
- Input: Program name + description + requirements
- Storage: PostgreSQL with pgvector extension
- Search: Cosine similarity (1 - distance)

### 5. Database Schema

**Core Entities:**

```sql
User (multi-role: BUYER/VENDOR/ADMIN)
  ├── Vendor (1:1 for VENDOR users)
  │   ├── VendorProgram (1:many)
  │   │   └── embedding: vector(1536)
  │   ├── Webhook (1:many)
  │   └── Subscription (1:1)
  │
  ├── Query (1:many for BUYER)
  │   ├── embedding: vector(1536)
  │   ├── Conversation (1:1)
  │   │   └── Message (1:many)
  │   └── QueryMatch (1:many)
  │       └── WebhookDelivery (1:many)
  │
  └── SupportTicket (1:many)
      └── TicketMessage (1:many)
```

**Key Indexes:**
- User email (unique)
- Query userId, sessionId, createdAt
- QueryMatch vendorId, queryId, createdAt
- VendorProgram vendorId, isActive
- Vector indexes on embeddings (pgvector HNSW)

### 6. Webhook System

**Flow:**
```
Query matches vendor program
   ↓
Trigger webhook delivery
   ↓
Create WebhookDelivery record (pending)
   ↓
POST to vendor URL with payload
   ↓
Update delivery status (success/failed)
   ↓
Retry logic (if configured)
```

**Payload Format:**
```json
{
  "event": "query.matched",
  "queryId": "...",
  "timestamp": "2024-01-01T00:00:00Z",
  "buyer": {
    "name": "John Doe",
    "email": "john@example.com",
    "company": "Acme Corp"
  },
  "query": "Looking for cloud hosting...",
  "match": {
    "programId": "...",
    "programName": "Enterprise Hosting",
    "score": 95,
    "reasoning": "Perfect match because..."
  }
}
```

**Security:**
- Optional webhook secret in `X-Webhook-Secret` header
- Delivery tracking and retry logic
- Async processing (doesn't block API response)

### 7. Billing System (Stripe)

**Integration Points:**

1. **Checkout Flow:**
   ```
   Vendor selects plan → Create Stripe Checkout Session →
   Redirect to Stripe → Payment → Webhook confirms →
   Create Subscription record
   ```

2. **Webhook Events:**
   - `checkout.session.completed` → Create subscription
   - `invoice.paid` → Record payment
   - `customer.subscription.updated` → Update status
   - `customer.subscription.deleted` → Cancel subscription

3. **Database Sync:**
   - Subscription status always reflects Stripe
   - Invoice records for accounting
   - Automatic billing cycle handling

### 8. Support Ticket System

**Features:**
- In-app ticket creation
- Admin dashboard for responses
- Message threading
- Priority levels (LOW/MEDIUM/HIGH/URGENT)
- Status tracking (OPEN/IN_PROGRESS/RESOLVED/CLOSED)

**Implementation:**
- REST API for CRUD operations
- Real-time message appending
- Email notifications (can be added)

## Data Flow Examples

### Example 1: Buyer Search (Registered User)

```
1. User enters query: "Need AWS alternative under $200/mo"

2. POST /api/query
   {
     query: "Need AWS alternative under $200/mo",
     conversationId: null
   }

3. Backend:
   - Authenticate user (get userId from session)
   - Create Query record with embedding
   - Create Conversation record
   - Add user Message

4. AI Service:
   - Extract requirements (budget: <$200, type: cloud hosting)
   - Check clarification (has enough info)
   - Generate embedding from query
   - Vector search similar programs
   - Rank top matches with AI reasoning

5. Response:
   {
     response: "Based on your budget...",
     matches: [
       {
         companyName: "DigitalOcean",
         programName: "Droplets",
         score: 92,
         reasoning: "Matches budget and AWS features..."
       }
     ],
     conversationId: "conv_123"
   }

6. Frontend displays results
7. Trigger vendor webhooks asynchronously
```

### Example 2: Vendor Views Match

```
1. Vendor logs in → Redirect to /vendor/dashboard

2. GET /api/vendor/queries
   - Authenticate (check role === VENDOR)
   - Find vendor record by userId
   - Query QueryMatch where vendorId = vendor.id
   - Include related query and buyer data

3. Response:
   [
     {
       queryText: "Need AWS alternative...",
       score: 92,
       reasoning: "Matches budget...",
       buyerInfo: {
         name: "John Doe",
         email: "john@example.com",
         company: "Acme"
       }
     }
   ]

4. Frontend displays matches table
```

### Example 3: Admin Trains AI

```
1. Admin creates new vendor program

2. POST /api/admin/programs
   {
     vendorId: "vendor_123",
     programName: "Enterprise Cloud",
     description: "Scalable cloud infrastructure...",
     requirements: "Min 100 users, dedicated support...",
     pricing: "$500/month"
   }

3. Backend:
   - Verify admin role
   - Concatenate name + description + requirements
   - Generate embedding via OpenAI
   - Store program with embedding in DB

4. Program immediately searchable via vector similarity
```

## Performance Considerations

### Current MVP Optimizations
- Server-side rendering for initial load
- Vector indexes on embeddings (fast search)
- Connection pooling (Prisma default)
- Async webhook delivery (non-blocking)
- JWT sessions (stateless, no DB lookup)

### Bottlenecks to Watch
1. **OpenAI API latency** (~1-3 seconds per request)
2. **Vector search** (scales to ~100k vectors easily)
3. **Database connections** (pool size limits)

### Future Optimizations
1. **Caching:**
   - Redis for session storage
   - Cache similar queries
   - Cache vendor program data

2. **Database:**
   - Read replicas for vendor dashboards
   - Separate OLAP database for analytics
   - Horizontal sharding if > 1M queries

3. **AI:**
   - Batch embedding generation
   - Self-hosted models for cost reduction
   - Response streaming for better UX

4. **Infrastructure:**
   - CDN for static assets
   - Edge functions for auth
   - Message queue for webhooks (SQS/RabbitMQ)

## Security Architecture

### Defense Layers

1. **Application Layer:**
   - Input validation (Zod schemas)
   - Output sanitization
   - CSRF tokens
   - Rate limiting (can add)

2. **API Layer:**
   - JWT verification on protected routes
   - Role-based access control
   - Webhook signature verification

3. **Database Layer:**
   - Parameterized queries (Prisma ORM)
   - Row-level security (can add)
   - Connection encryption (SSL)

4. **Infrastructure:**
   - Environment variable secrets
   - HTTPS only in production
   - Secure headers (Next.js defaults)

## Technology Choices Rationale

### Why Next.js 14?
- ✅ Full-stack framework (frontend + API)
- ✅ Excellent developer experience
- ✅ Built-in optimizations (image, font, etc.)
- ✅ Easy Vercel deployment
- ✅ Server components reduce bundle size

### Why PostgreSQL + pgvector?
- ✅ Single database for relational + vector data
- ✅ Cost-efficient (no separate vector DB needed)
- ✅ ACID compliance
- ✅ Excellent Prisma support
- ✅ Free hosting options (Neon, Supabase)

### Why OpenAI API?
- ✅ Best-in-class conversational AI
- ✅ Cost-efficient with gpt-4o-mini
- ✅ Reliable embeddings
- ✅ Fast iteration for MVP
- ⚠️ Future: Can switch to self-hosted models

### Why Prisma?
- ✅ Type-safe database access
- ✅ Auto-generated types
- ✅ Migration management
- ✅ Excellent PostgreSQL support
- ✅ Connection pooling built-in

## Limitations & Trade-offs

### Current MVP Limitations
1. **No real-time updates** (webhooks are async, not instant)
2. **English only** (AI prompts are in English)
3. **No file uploads** (vendor programs via form only)
4. **Basic analytics** (no advanced metrics yet)

### Scalability Trade-offs
1. **Monolithic architecture**: Simple for MVP, need to separate at scale
2. **Serverless functions**: Great for variable traffic, cold starts possible
3. **Single database**: Cost-effective now, may need sharding later
4. **AI API dependency**: Easy now, expensive at huge scale

---

**This architecture is designed for:**
- Fast MVP development ✅
- Low initial costs ✅
- Easy maintenance ✅
- Clear upgrade path ✅
- Production-ready security ✅
