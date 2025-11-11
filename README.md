# B2B Vendor Matching Platform - MVP

An AI-powered platform that intelligently matches B2B buyers with vendors based on their specific requirements using conversational AI and semantic search.

## 🎯 Overview

This platform enables:
- **Buyers**: Search for vendors using natural language, get AI-powered recommendations, and save search history
- **Vendors**: View buyer queries matching their programs and integrate with CRM via webhooks
- **Admins**: Manage vendor programs, train the AI, handle billing, and support tickets

## 🏗️ Architecture & Tech Stack

### Frontend & Backend
- **Next.js 14** (App Router) - Full-stack React framework with TypeScript
- **Tailwind CSS** + **Shadcn/ui** - Modern, responsive UI components
- **NextAuth.js** - Authentication with role-based access control

### Database
- **PostgreSQL** with **pgvector** extension - Relational data + vector embeddings
- **Prisma ORM** - Type-safe database access

### AI System
- **OpenAI API** (GPT-4o-mini) - Conversational AI and vendor matching
- **Text-embedding-3-small** - Vector embeddings for semantic search
- **pgvector** - Efficient similarity search in PostgreSQL

### Payment Processing
- **Stripe** - Subscription billing and payment processing

### Key Features
✅ Conversational AI that asks clarifying questions
✅ Semantic search using vector embeddings
✅ Multi-role authentication (Buyer/Vendor/Admin)
✅ Webhook integration for CRM
✅ Support ticket system
✅ Stripe billing integration
✅ Query history for registered users
✅ Anonymous searching allowed

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL 15+ with pgvector extension
- OpenAI API key
- Stripe account (for billing features)

## 🚀 Installation & Setup

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Database Setup

Install PostgreSQL with pgvector extension:

```bash
# On macOS with Homebrew
brew install postgresql@15

# Start PostgreSQL
brew services start postgresql@15

# Connect to PostgreSQL
psql postgres

# Create database and enable pgvector
CREATE DATABASE b2b_vendor_matching;
\c b2b_vendor_matching
CREATE EXTENSION vector;
```

### 3. Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Required environment variables:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/b2b_vendor_matching?schema=public"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"

# OpenAI
OPENAI_API_KEY="sk-your-openai-api-key"

# Stripe
STRIPE_SECRET_KEY="sk_test_your_stripe_secret_key"
STRIPE_PUBLISHABLE_KEY="pk_test_your_stripe_publishable_key"
STRIPE_WEBHOOK_SECRET="whsec_your_webhook_secret"

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Generate NEXTAUTH_SECRET:
```bash
openssl rand -base64 32
```

### 4. Database Migration

```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push
```

### 5. Create Admin User

After running the migrations, create an admin user manually:

```bash
# Connect to your database
psql postgresql://user:password@localhost:5432/b2b_vendor_matching

# Insert admin user (replace with your details)
INSERT INTO users (id, email, password, name, role, "createdAt", "updatedAt")
VALUES (
  'admin-' || gen_random_uuid(),
  'admin@example.com',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lBjXs0Z.Wvnu', -- "password123"
  'Admin User',
  'ADMIN',
  NOW(),
  NOW()
);
```

Or use bcrypt to hash your own password:
```javascript
// In Node.js console
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('your-password', 12);
console.log(hash);
```

### 6. Run Development Server

```bash
npm run dev
```

Visit http://localhost:3000

## 📖 Usage Guide

### For Buyers

1. **Anonymous Search**
   - Visit homepage
   - Enter your requirements in natural language
   - AI will ask clarifying questions if needed
   - Get matched with relevant vendors

2. **Registered User Benefits**
   - Register as a "Buyer"
   - Access query history
   - Save conversations
   - Better personalized results

### For Vendors

1. **Registration**
   - Register as "Vendor"
   - Account created with vendor profile

2. **View Matches**
   - Dashboard shows queries matching your programs
   - See buyer contact info (if provided)
   - View match reasoning and scores

3. **CRM Integration**
   - Configure webhooks in Webhook Management
   - Receive real-time buyer data in your CRM
   - Webhook payload includes buyer info and query details

### For Admins

1. **AI Training**
   - Navigate to Admin → AI Training
   - Add vendor programs with detailed descriptions
   - AI automatically generates embeddings for semantic search
   - Programs become searchable immediately

2. **User Management**
   - Create and manage users
   - Update contact details
   - Manual user creation

3. **Billing**
   - View subscriptions
   - Manage Stripe billing
   - Automated and manual billing options

4. **Support Tickets**
   - View and respond to user tickets
   - In-app support system

## 🔧 Configuration

### Stripe Setup

1. Create a Stripe account at https://stripe.com
2. Get API keys from Dashboard → Developers → API keys
3. Create webhook endpoint: Dashboard → Developers → Webhooks
   - URL: `https://your-domain.com/api/billing/webhook`
   - Events to listen: `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`
4. Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET`

### OpenAI Setup

1. Create account at https://platform.openai.com
2. Generate API key
3. Add payment method (pay-as-you-go)
4. Copy API key to `OPENAI_API_KEY`

**Cost Estimates (MVP scale)**:
- GPT-4o-mini: ~$0.15 per 1M input tokens, ~$0.60 per 1M output tokens
- text-embedding-3-small: ~$0.02 per 1M tokens
- Estimated cost: $10-50/month for first 100 users

## 🚢 Deployment

### Recommended Hosting (MVP Cost-Efficient)

1. **Vercel** (Frontend + API)
   - Free tier available
   - Automatic deployments from Git
   - Built-in serverless functions

2. **Neon or Supabase** (PostgreSQL)
   - Free tier: 1 GB storage, pgvector supported
   - Automatic backups

3. **Vercel KV or Upstash** (Optional caching)

### Deployment Steps

#### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add environment variables in Vercel dashboard
# Set production environment variables
```

#### Database Migration on Production

```bash
# After deploying, run migrations
DATABASE_URL="your-production-db-url" npm run db:push
```

### Environment Variables on Vercel

Add all variables from `.env` to Vercel dashboard:
- Settings → Environment Variables
- Add all required variables for Production

## 📊 Database Schema

Key models:
- **User**: Buyer, Vendor, or Admin accounts
- **Vendor**: Vendor company profiles
- **VendorProgram**: Vendor offerings with AI embeddings
- **Query**: Buyer searches with embeddings
- **QueryMatch**: Matched vendors for queries
- **Conversation**: Chat history
- **Message**: Individual messages
- **Webhook**: Vendor CRM integrations
- **SupportTicket**: Customer support
- **Subscription**: Stripe billing

## 🔐 Security

- Passwords hashed with bcrypt (12 rounds)
- JWT-based sessions with NextAuth
- Role-based access control (RBAC)
- Webhook signature verification
- Environment variables for secrets
- Input validation with Zod
- SQL injection prevention via Prisma

## 📈 Scalability Considerations

### Current MVP Architecture
- Serverless functions (auto-scaling)
- PostgreSQL with connection pooling
- Vector search in database

### Future Scaling Options
1. **Separate Backend Service**
   - Move to dedicated Node.js server
   - Better control over resources

2. **Dedicated Vector Database**
   - Migrate to Pinecone or Weaviate
   - Better vector search performance at scale

3. **Caching Layer**
   - Redis for session storage
   - Cache frequent queries

4. **CDN Integration**
   - CloudFlare or Vercel Edge
   - Global content delivery

5. **Self-Hosted AI Models**
   - Deploy open-source models
   - Reduce API costs at scale

## 🛠️ Development

### Database Management

```bash
# Open Prisma Studio (visual database editor)
npm run db:studio

# Create new migration
npm run db:migrate

# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

### Code Structure

```
/app
  /api          - API routes
  /admin        - Admin dashboard pages
  /vendor       - Vendor portal pages
  /buyer        - Buyer pages
  page.tsx      - Main search interface
/components
  /ui           - Reusable UI components
/lib
  prisma.ts     - Database client
  auth.ts       - Authentication config
  openai.ts     - OpenAI client
  ai-service.ts - AI matching logic
  stripe.ts     - Payment processing
/prisma
  schema.prisma - Database schema
```

## 🧪 Testing

### Manual Testing Checklist

**Buyer Flow:**
- [ ] Search without registration
- [ ] Register as buyer
- [ ] Search with registration
- [ ] View query history
- [ ] Receive vendor recommendations

**Vendor Flow:**
- [ ] Register as vendor
- [ ] View matched queries
- [ ] Set up webhook
- [ ] Receive webhook data

**Admin Flow:**
- [ ] Create vendor program
- [ ] AI generates embeddings
- [ ] Program appears in search results
- [ ] Manage users
- [ ] View support tickets

## 🐛 Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL is running
pg_isready

# Verify connection string
psql "your-database-url"
```

### pgvector Extension Not Found
```sql
-- Connect to database and run:
CREATE EXTENSION vector;
```

### OpenAI API Errors
- Verify API key is correct
- Check billing is set up
- Ensure sufficient credits

### Stripe Webhook Issues
- Verify webhook secret matches
- Check webhook endpoint is publicly accessible
- Test webhooks in Stripe dashboard

## 📝 License

Proprietary - All rights reserved. Code ownership transfers to client upon delivery.

## 🤝 Support

After launch, support available for:
- Bug fixes
- Feature enhancements
- Scaling guidance
- Technical consultation

## 📦 Deliverables Checklist

✅ Full-functioning MVP
✅ Complete source code
✅ Database schema and migrations
✅ Prisma ORM configuration
✅ All required libraries (package.json)
✅ Environment setup documentation
✅ Deployment instructions
✅ Admin user creation guide
✅ Architecture documentation
✅ Security best practices
✅ Scalability recommendations

---

**Built with ❤️ using Next.js, TypeScript, OpenAI, and PostgreSQL**
