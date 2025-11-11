# Quick Start Guide

Get the B2B Vendor Matching Platform running in 10 minutes!

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 15+ installed
- OpenAI API key (get from https://platform.openai.com)
- Stripe account (get from https://stripe.com)

## Step-by-Step Setup

### 1. Install Dependencies (2 minutes)

```bash
npm install
```

### 2. Set Up Database (3 minutes)

```bash
# Start PostgreSQL (macOS)
brew services start postgresql@15

# Or on Linux
sudo systemctl start postgresql

# Create database
createdb b2b_vendor_matching

# Enable pgvector extension
psql b2b_vendor_matching -c "CREATE EXTENSION vector;"
```

### 3. Configure Environment (2 minutes)

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your values
nano .env
```

**Minimum required variables:**
```env
DATABASE_URL="postgresql://localhost:5432/b2b_vendor_matching"
NEXTAUTH_SECRET="run: openssl rand -base64 32"
OPENAI_API_KEY="sk-your-key-here"
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

**Stripe (required for vendor billing features):**
```env
STRIPE_SECRET_KEY="sk_test_your_test_key"
STRIPE_PUBLISHABLE_KEY="pk_test_your_test_key"
STRIPE_WEBHOOK_SECRET="whsec_your_secret"
```

### 4. Initialize Database (1 minute)

```bash
# Generate Prisma client and push schema
npm run db:generate
npm run db:push
```

### 5. Create Admin User (1 minute)

```bash
# Generate password hash
node -e "console.log(require('bcryptjs').hashSync('admin123', 12))"

# Copy the output hash, then connect to database
psql b2b_vendor_matching

# Insert admin user (replace EMAIL and HASH)
INSERT INTO users (id, email, password, name, role, "createdAt", "updatedAt")
VALUES (
  'admin-' || gen_random_uuid(),
  'admin@example.com',
  'PASTE_HASH_HERE',
  'Admin User',
  'ADMIN',
  NOW(),
  NOW()
);

# Exit psql
\q
```

### 6. Start Development Server (1 minute)

```bash
npm run dev
```

Visit http://localhost:3000 🎉

---

## First Steps After Setup

### 1. Login as Admin
- Go to http://localhost:3000/login
- Email: `admin@example.com`
- Password: `admin123` (or whatever you set)

### 2. Create a Test Vendor

**Register as Vendor:**
- Logout from admin
- Click "Register" → Select "Vendor"
- Fill in company details
- Submit registration

**Add Vendor Program (as Admin):**
- Login as admin
- Navigate to Admin → AI Training
- Click "Add New Program"
- Get Vendor ID from database:
  ```bash
  psql b2b_vendor_matching -c "SELECT id, \"companyName\" FROM vendors;"
  ```
- Fill in program details:
  - **Program Name**: "Enterprise Cloud Hosting"
  - **Description**: "Scalable cloud infrastructure with 99.99% uptime, managed Kubernetes, automated backups, and 24/7 support. Perfect for growing businesses."
  - **Requirements**: "Minimum 50 monthly active users, credit card required, 30-day contract minimum"
  - **Pricing**: "$500/month"
- Submit → AI automatically generates embeddings

### 3. Test Buyer Search

- Logout
- Go to homepage
- Enter query:
  ```
  I need a cloud hosting provider for my SaaS application.
  We have about 100 active users and need 99.9% uptime.
  Budget is around $500-700/month.
  ```
- Click "Find Vendors"
- See AI-powered recommendations!

### 4. Test Conversational AI

- After initial results, ask follow-up:
  ```
  Do any of these support Kubernetes?
  ```
- AI continues conversation with context

### 5. Test Vendor Dashboard

- Login as the vendor you created
- Navigate to Vendor Dashboard
- See the query match with buyer details

### 6. Configure Webhook (Optional)

- Use a webhook testing service like https://webhook.site
- Copy the unique URL
- In Vendor Dashboard → Webhooks
- Add webhook with the test URL
- Make a new buyer query
- Check webhook.site for received payload

---

## Common Issues & Solutions

### Issue: Database connection error

```bash
# Check PostgreSQL is running
pg_isready

# If not, start it
brew services start postgresql@15  # macOS
sudo systemctl start postgresql     # Linux
```

### Issue: "pgvector extension not found"

```bash
# Install pgvector
# macOS
brew install pgvector

# Then enable in database
psql b2b_vendor_matching -c "CREATE EXTENSION vector;"
```

### Issue: OpenAI API error "insufficient_quota"

- Go to https://platform.openai.com/account/billing
- Add payment method
- Minimum $5 credit needed

### Issue: "NEXTAUTH_SECRET not set"

```bash
# Generate a secret
openssl rand -base64 32

# Add to .env
NEXTAUTH_SECRET="generated_secret_here"
```

### Issue: Can't create admin user

```bash
# Verify table exists
psql b2b_vendor_matching -c "\dt"

# If tables don't exist, run migrations again
npm run db:push
```

---

## Testing Checklist

Once running, verify these features work:

**Buyer Features:**
- [ ] Anonymous search (no login required)
- [ ] Register as buyer
- [ ] Search while logged in
- [ ] AI asks clarifying questions
- [ ] View vendor recommendations
- [ ] Continue conversation

**Vendor Features:**
- [ ] Register as vendor
- [ ] View matched queries on dashboard
- [ ] See buyer contact info
- [ ] Create webhook
- [ ] Receive webhook POST (test with webhook.site)

**Admin Features:**
- [ ] Login as admin
- [ ] Create vendor program
- [ ] View all programs
- [ ] Program appears in search results immediately
- [ ] Access user management
- [ ] View support tickets

---

## Next Steps

1. **Customize Branding**
   - Update colors in `tailwind.config.ts`
   - Change app name in `app/layout.tsx`
   - Add your logo

2. **Add More Vendors**
   - Create multiple vendor accounts
   - Add diverse programs
   - Test search quality

3. **Configure Stripe**
   - Set up subscription products
   - Test checkout flow
   - Configure webhook endpoint

4. **Deploy to Production**
   - See `DEPLOYMENT.md` for detailed instructions
   - Recommended: Vercel + Neon (free to start)

---

## Development Tips

### View Database

```bash
# Visual database editor
npm run db:studio
```

### Check Logs

```bash
# Server logs (watch for errors)
# They appear in terminal where you ran 'npm run dev'
```

### Reset Database (WARNING: Deletes all data)

```bash
npx prisma migrate reset
# Then recreate admin user
```

### Generate New Embeddings

```bash
# If you update program descriptions, embeddings are auto-generated
# No manual action needed!
```

---

## Getting Help

1. **Check documentation:**
   - `README.md` - Full documentation
   - `ARCHITECTURE.md` - System design
   - `DEPLOYMENT.md` - Production deployment

2. **Common errors:**
   - Database connection → Check PostgreSQL is running
   - OpenAI errors → Verify API key and billing
   - Build errors → Delete `node_modules`, run `npm install` again

3. **Still stuck?**
   - Check GitHub issues
   - Contact developer for support

---

## Quick Reference

### Useful Commands

```bash
# Development
npm run dev              # Start dev server
npm run build           # Build for production
npm run start           # Run production build

# Database
npm run db:generate     # Generate Prisma client
npm run db:push         # Push schema to database
npm run db:studio       # Open visual editor
npm run db:migrate      # Create migration

# Other
npm run lint            # Run linter
```

### Important URLs (Development)

- Homepage: http://localhost:3000
- Login: http://localhost:3000/login
- Register: http://localhost:3000/register
- Admin Dashboard: http://localhost:3000/admin/dashboard
- Vendor Dashboard: http://localhost:3000/vendor/dashboard
- Prisma Studio: http://localhost:5555 (after running `npm run db:studio`)

### Database Quick Queries

```sql
-- View all users
SELECT email, name, role FROM users;

-- View all vendors
SELECT v."companyName", u.email
FROM vendors v
JOIN users u ON v."userId" = u.id;

-- View all programs
SELECT vp."programName", v."companyName"
FROM "vendor_programs" vp
JOIN vendors v ON vp."vendorId" = v.id;

-- View recent queries
SELECT "queryText", "createdAt"
FROM queries
ORDER BY "createdAt" DESC
LIMIT 10;
```

---

**You're all set! Start building your B2B vendor matching platform!** 🚀
