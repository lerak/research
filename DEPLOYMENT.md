# Deployment Guide

## Production Deployment Options

### Option 1: Vercel + Neon (Recommended for MVP)

**Cost: Free to start, ~$20-50/month at scale**

#### Step 1: Set up Database (Neon)

1. Go to https://neon.tech
2. Create account and new project
3. Create database named `b2b_vendor_matching`
4. Enable pgvector extension:
   ```sql
   CREATE EXTENSION vector;
   ```
5. Copy connection string

#### Step 2: Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

#### Step 3: Configure Environment Variables

In Vercel Dashboard:
1. Go to Project → Settings → Environment Variables
2. Add all variables from `.env.example`
3. Redeploy after adding variables

#### Step 4: Run Database Migrations

```bash
# Using Vercel CLI with production database
DATABASE_URL="your-neon-connection-string" npx prisma db push
```

#### Step 5: Create Admin User

```bash
# Connect to production database
psql "your-neon-connection-string"

# Insert admin user
INSERT INTO users (id, email, password, name, role, "createdAt", "updatedAt")
VALUES (
  'admin-' || gen_random_uuid(),
  'your-admin-email@example.com',
  'your-bcrypt-hashed-password',
  'Admin Name',
  'ADMIN',
  NOW(),
  NOW()
);
```

---

### Option 2: Railway (All-in-One)

**Cost: $5/month starter, ~$20/month with database**

1. Go to https://railway.app
2. Create new project
3. Add PostgreSQL service
4. Add Next.js service from GitHub repo
5. Set environment variables
6. Deploy automatically

---

### Option 3: Self-Hosted (VPS)

**Cost: $10-50/month depending on traffic**

#### Requirements
- Ubuntu 22.04 LTS
- 2GB RAM minimum
- 20GB storage

#### Setup Script

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL 15 with pgvector
sudo apt install -y postgresql postgresql-contrib
sudo -u postgres psql -c "CREATE DATABASE b2b_vendor_matching;"
sudo -u postgres psql b2b_vendor_matching -c "CREATE EXTENSION vector;"

# Install PM2 for process management
sudo npm install -g pm2

# Clone repository
git clone <your-repo-url>
cd b2b-vendor-matching

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
nano .env  # Edit with your values

# Build application
npm run build

# Run migrations
npm run db:push

# Start with PM2
pm2 start npm --name "vendor-matching" -- start
pm2 save
pm2 startup
```

#### Nginx Configuration

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

#### SSL with Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## Stripe Production Setup

### 1. Activate Stripe Account
- Complete business verification
- Switch from test mode to live mode

### 2. Create Products & Prices
```bash
# Example: Monthly subscription
stripe prices create \
  --product "Vendor Subscription" \
  --unit-amount 9900 \
  --currency usd \
  --recurring interval=month
```

### 3. Configure Webhook
- Dashboard → Developers → Webhooks
- Add endpoint: `https://yourdomain.com/api/billing/webhook`
- Select events: All subscription and invoice events
- Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET`

---

## Environment Variables Checklist

```env
# Production Database
DATABASE_URL="postgresql://user:pass@host:5432/db?sslmode=require"

# NextAuth (Generate new secret for production!)
NEXTAUTH_URL="https://yourdomain.com"
NEXTAUTH_SECRET="<generate-new-32-char-secret>"

# OpenAI (Use production API key)
OPENAI_API_KEY="sk-prod-..."

# Stripe (Use LIVE keys, not test keys!)
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# App URL
NEXT_PUBLIC_APP_URL="https://yourdomain.com"
```

---

## Post-Deployment Checklist

- [ ] Database migrations completed
- [ ] Admin user created
- [ ] All environment variables set
- [ ] Stripe webhook configured and tested
- [ ] SSL certificate installed
- [ ] Domain DNS configured
- [ ] Test buyer flow end-to-end
- [ ] Test vendor registration and webhook
- [ ] Test admin program creation
- [ ] Monitor error logs for first 24 hours

---

## Monitoring & Maintenance

### Logging
- Vercel: Built-in logs in dashboard
- Self-hosted: Use PM2 logs
  ```bash
  pm2 logs vendor-matching
  ```

### Database Backups
- Neon: Automatic backups included
- Railway: Automatic backups included
- Self-hosted: Set up pg_dump cron job
  ```bash
  0 2 * * * pg_dump b2b_vendor_matching > /backup/db_$(date +\%Y\%m\%d).sql
  ```

### Updates
```bash
git pull origin main
npm install
npm run build
pm2 restart vendor-matching  # if self-hosted
```

---

## Scaling Considerations

### When to Scale (Indicators)
- Response times > 2 seconds
- Database CPU > 80% consistently
- OpenAI API costs > $500/month
- More than 10,000 queries/day

### Scaling Options
1. **Upgrade database plan** (Neon/Railway)
2. **Add caching layer** (Redis/Upstash)
3. **Separate API backend** from Next.js
4. **Use dedicated vector database** (Pinecone)
5. **Implement CDN** (CloudFlare/Vercel Edge)

---

## Troubleshooting

### Database Connection Issues
```bash
# Test connection
psql "your-database-url"

# Check connection pool
# In Prisma schema, add:
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  pool_size = 10
}
```

### High OpenAI Costs
- Switch to gpt-4o-mini (already using most cost-effective model)
- Implement response caching for common queries
- Add rate limiting per user

### Webhook Failures
- Check Stripe dashboard for delivery status
- Verify webhook secret matches
- Ensure endpoint returns 200 status
- Implement retry logic

---

## Cost Optimization Tips

1. **Database**: Start with free tier (Neon/Supabase)
2. **OpenAI**: Use gpt-4o-mini (already implemented)
3. **Hosting**: Vercel free tier for MVP
4. **Monitoring**: Use free tier of Sentry or LogRocket
5. **Email**: Use Resend free tier (100 emails/day)

**Total MVP Cost: $0-20/month**

---

## Security Checklist

- [ ] All secrets in environment variables (not code)
- [ ] Database connection uses SSL
- [ ] NEXTAUTH_SECRET is strong and unique
- [ ] Stripe webhooks verify signatures
- [ ] Admin routes check role permissions
- [ ] Input validation on all API routes
- [ ] Rate limiting on public endpoints (optional but recommended)
- [ ] CORS configured properly

---

## Support & Maintenance

Contact developer for:
- Deployment assistance
- Production issues
- Feature additions
- Scaling consultation
- Security updates

**Note**: Keep all API keys and secrets secure. Never commit them to version control.
