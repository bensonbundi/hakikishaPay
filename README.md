# Expo React Native Template

This is a React Native template using Expo Router and configured for web, iOS, and Android development.

## Quick Start

```bash
# Fast installation with Bun (recommended)
bun install

# Or use npm (slower but more stable)
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`

## Available Commands

### Development
- `npm run dev` - Start development server for web on port 3000
- `npm start` - Start development server (shows QR code for mobile)
- `npm run start:web` - Start web development server
- `npm run start:ios` - Start iOS development server
- `npm run start:android` - Start Android development server

### Building
- `npm run build:web` - Build for web production
- `npm run build:ios` - Build for iOS
- `npm run build:android` - Build for Android

### Package Management (Bun - Fast)
- `bun install` - Install dependencies (fastest)
- `npm run install:fast` - Install with Bun, skip postinstall (very fast)
- `npm run add <package>` - Add package with Bun
- `npm run setup` - Run Expo install for native linking

### Package Management (npm - Stable)
- `npm install` - Install dependencies (slower but stable)
- `npm run setup` - Run Expo install for native linking

### Utilities
- `npm run doctor` - Check project setup and dependencies
- `npm run upgrade` - Upgrade Expo SDK and dependencies
- `npm run lint` - Run linting
- `npm run eject` - Eject from Expo (use with caution)

## Project Structure

```
├── app/                 # Expo Router pages
├── components/          # Reusable components
├── assets/             # Images, fonts, etc.
├── hooks/              # Custom hooks
└── package.json        # Dependencies and scripts
```

## Performance Tips

### For fastest installation:
1. Use `bun install` (2-10x faster than npm)
2. Use `npm run install:fast` to skip postinstall steps
3. Only run `npm run setup` when you need native linking

### For most stable installation:
1. Use `npm install` (slower but more compatible)
2. Run `npm run setup` after installing new native dependencies

## Notes for AI Agents

- **Fast setup**: Use `bun install` then `npm run dev`
- **Stable setup**: Use `npm install` then `npm run dev`
- Use `npm run doctor` to diagnose issues
- Use `npm run setup` instead of `npm run install` for Expo packages
- The project uses Expo Router for navigation
- Web version runs on port 3000 by default
- Bun is 2-10x faster than npm for package installation 

# Blink AI agent 
## Prompt
 build an android  react native app using kinde for oauth that verifies mpesa payments and notifies preconfigured numbers.
The app acts as a server or as a client.
As server it reads incoming payment sms using regex and stores this info then broadcasts to the client using push and/or sms notification.
As client it reads sms payment notification from server or from the push notification.
Both allow for searching by payer name or transaction id and offers reporting of sales for a given period of time

# What's Built
Authentication
Kinde OAuth — Full PKCE flow for Android native. On web preview, a demo user is auto-created so you can test immediately without Kinde setup.
5 Tabs
Tab	Description
Payments	Real-time list of all received payments. Today vs all-time totals. Tap any payment for full details including raw SMS.
Server	Toggle Server/Client mode. Start/stop SMS monitor. Manual SMS paste & parse with live preview. Scan mock inbox. Shows recipient list.
Search	Search by payer name, transaction ID, or phone. Shows result count + total amount.
Reports	Today/Week/Month/Custom ranges. Revenue total, avg, largest, unique payers. Daily bar chart. Top 10 payers ranked by total.
Settings	Add/remove/toggle notification recipients (name + phone). Notification preferences (SMS/push toggles). Mode switch. Sign out.
M-Pesa SMS Parser
Handles all 4 real M-Pesa formats using regex — extracts transaction ID, amount, payer name, phone, account reference, and timestamp.

Database
Three tables: payments, notification_recipients, app_settings — all in Blink DB, no setup needed.

To configure Kinde on Android:
Create an app at kinde.com
Add EXPO_PUBLIC_KINDE_DOMAIN and EXPO_PUBLIC_KINDE_CLIENT_ID to your secrets
Set redirect URI to mpesanotifier://auth in your Kinde app settings

------------------
• Login screen with Kinde OAuth (demo mode for web preview, native OAuth for Android)
• 5-tab navigation: Payments, Server, Search, Reports, Settings
• Server mode: manual SMS parser with M-Pesa regex, inbox scanner, toggle active/inactive, parse log
• M-Pesa regex parser handles all formats (C2B, paybill, buy goods) extracting txn ID, amount, payer, phone, date
• Payments tab: live list with today/all-time summary stats, tap-to-expand detail modal, pull-to-refresh
• Search tab: search by payer name, transaction ID, or phone number with result total aggregation
• Reports tab: period selector (today/week/month/custom), revenue stats, daily bar chart, top payers list
• Settings: server/client mode toggle, add/remove/toggle notification recipients, notification prefs, sign out
• Database: payments, notification_recipients, app_settings tables in Blink DB
• Demo data seeded on first login (10 realistic M-Pesa transactions)