# Resend Email Setup

## Current Status
- API Key: Configured ✅
- Email Sending: Limited to testing mode ⚠️

## Limitation
Resend's free tier requires domain verification to send emails to external recipients. Currently, emails can only be sent to verified addresses.

## To Enable Email Notifications

### Option 1: Verify Your Domain (Recommended for Production)
1. Go to https://resend.com/domains
2. Add your domain (e.g., `yourcompany.com`)
3. Add DNS records as instructed
4. Once verified, update `SENDER_EMAIL` in `/app/backend/.env`:
   ```
   SENDER_EMAIL=noreply@yourcompany.com
   ```
5. Restart backend: `sudo supervisorctl restart backend`

### Option 2: Use Alternative Email Service
Replace Resend with:
- SendGrid (free tier: 100 emails/day)
- Mailgun (free tier: 5,000 emails/month)
- AWS SES (pay-as-you-go)

## Current Behavior
- Entry creation: Works perfectly ✅
- Photo upload: Works perfectly ✅
- UID generation: Works perfectly ✅
- Daily/Monthly tracking: Works perfectly ✅
- Email notification: Fails silently (entry still created) ⚠️

## What Works Without Email Verification
- All core functionality (camera, photo storage, UID generation, tracking)
- Admin can view all entries in Daily Registry and Monthly View
- Photos are stored and accessible via the web interface

The system is fully functional for entry tracking and management. Email notifications are an optional enhancement that requires domain verification.
