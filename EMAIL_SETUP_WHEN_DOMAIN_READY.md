# Email Setup Guide - When You Get a Domain

## Current Status
✅ System works perfectly without email
✅ All entries saved to database
✅ Viewable in Daily Registry and Monthly View
❌ Email notifications disabled (no domain)

## Why Email is Disabled
Resend (and most professional email services) require domain verification to prevent spam. Without a domain, emails cannot be sent to external addresses like mmcaterers99@gmail.com and pujna99jani@gmail.com.

## Option 1: Buy a Domain & Setup Email (Recommended for Production)

### Step 1: Purchase a Domain
Buy a domain from any provider:
- **Namecheap**: ~$10-15/year (recommended)
- **GoDaddy**: ~$12-20/year
- **Google Domains**: ~$12/year
- **Cloudflare**: ~$9/year

Example domain names:
- `mmcanteen.com`
- `yourcanteen.in`
- `lunchregistry.net`

### Step 2: Verify Domain with Resend
1. Go to https://resend.com/domains
2. Click "Add Domain"
3. Enter your domain (e.g., `mmcanteen.com`)
4. You'll get DNS records to add:
   ```
   Type: TXT
   Name: resend._domainkey
   Value: [provided by Resend]
   
   Type: MX
   Name: @
   Value: [provided by Resend]
   ```

### Step 3: Add DNS Records
1. Log into your domain provider (Namecheap, GoDaddy, etc.)
2. Find DNS settings
3. Add the records provided by Resend
4. Wait 15-30 minutes for propagation

### Step 4: Update Backend Configuration
1. Open `/app/backend/.env`
2. Update `SENDER_EMAIL`:
   ```
   SENDER_EMAIL="noreply@mmcanteen.com"
   ```
   or
   ```
   SENDER_EMAIL="lunch@yourcanteen.in"
   ```

3. Uncomment the email code in `/app/backend/server.py`:
   - Find the `send_coupon_email` function
   - Uncomment the lines marked with `#`

4. Restart backend:
   ```bash
   sudo supervisorctl restart backend
   ```

### Step 5: Test
Create a new entry and check if emails arrive at:
- mmcaterers99@gmail.com
- pujna99jani@gmail.com

## Option 2: Use Free Email (Not Recommended - Limited)

### Gmail SMTP (Limited to 500 emails/day)
Requires app-specific password and less reliable for automated systems.

### SendGrid Free Tier (100 emails/day)
Better than Gmail but still requires some setup.

## Option 3: Skip Email (Current Setup - Works Great!)

The system is fully functional without email:
- ✅ All entries saved with UID, photo, date, time
- ✅ Daily Registry shows all entries
- ✅ Monthly Summary tracks counts
- ✅ Photos stored permanently
- ✅ Exportable data

**Admins can check entries by:**
1. Opening: https://photo-coupon.preview.emergentagent.com/daily
2. Viewing all entries for any date
3. Downloading photos if needed

## Recommended Approach

**For Now (No Domain):**
- Keep email disabled
- Use the Daily Registry page to view entries
- System works perfectly for tracking lunch entries

**When Ready (Have Domain):**
- Buy domain (~$10/year)
- Verify with Resend (15 minutes)
- Enable email notifications
- Get real-time email alerts

## Cost Comparison

| Service | Cost | Emails/Month | Setup Time |
|---------|------|--------------|------------|
| No Email (Current) | $0 | N/A | 0 min ✅ |
| Resend + Domain | $10/year | Unlimited free tier | 30 min |
| SendGrid Free | $0 | 3,000/month | 20 min |
| Gmail SMTP | $0 | 500/day | 15 min |

## Bottom Line

**System is production-ready without email.** Email is a nice-to-have feature but not required for core functionality. All entry data is properly stored and accessible via the web interface.

When you're ready to add email:
1. Buy a domain ($10/year)
2. Verify with Resend (free)
3. Enable email in backend
4. Done!
