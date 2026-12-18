# Forge | Neon + Clerk + Vercel

## Website online kaise karein (browser se)

1. ZIP extract karo. Forge folder mein package.json, proxy.ts, app, components aur db milenge. Is setup ke liye computer par Node.js install karna zaroori nahi hai.
2. https://console.neon.tech par naya dedicated Postgres project banao. SQL Editor mein db/setup.sql ka poora text paste karke project owner se ek baar Run karo. Fresh project use karo. Script forge_app naam ka restricted database role banati hai. Connect se isi database ka pooled connection string copy karo, SSL options ke saath. Yeh DATABASE_URL hai.
3. https://dashboard.clerk.com mein application banao. Email, password aur email verification enable karo. Google optional hai. Production ke liye Clerk production instance aur apna domain configure karo. Clerk ke DNS verification steps complete karo. Google login ke liye production OAuth credentials aur Clerk ka redirect URI configure karo. API Keys se publishable key aur secret key lo. Development keys sirf testing ke liye hain.
4. https://github.com/new par private repository banao. Add file → Upload files mein Forge folder ke andar ki files aur folders drag karo. Root par package.json aur proxy.ts dikhne chahiye. ZIP ya real keys upload mat karo.
5. https://vercel.com/new par repo import karo. Framework Next.js, Node 24, default build settings rakho. Environment Variables mein ye exact names add karo, bina quotes ke.

   | Name | Value |
   | --- | --- |
   | DATABASE_URL | Neon pooled connection string |
   | NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY | Clerk publishable key |
   | CLERK_SECRET_KEY | Clerk secret key |

   DATABASE_URL aur CLERK_SECRET_KEY private rakho. Production aur Preview ke liye alag credentials aur databases use karo. Settings change karne par redeploy karo.
6. Deploy dabao. Production domain ko Vercel Settings → Domains mein add karo aur Clerk mein wahi domain use karo. Public access ke liye deployment protection settings verify karo. Landing page public hai. Journal ke liye login required hai.
7. Public launch se pehle do browser profiles se alag accounts banao. Email verification, password reset, Google (agar enabled hai), login, logout aur deletion test karo. A ka workout B ko nahi dikhna chahiye. Saved aane ke baad A ke doosre device par refresh karke check karo.

## Data and limits

The server verifies Clerk sessions and sets a transaction-local user ID under the restricted forge_app role. The browser header is checked against that session. Never expose the Neon connection string. Delete accounts through Forge Settings. Deleting a user directly in Clerk requires separate Neon cleanup. If account deletion fails after the database step, retry deletion to remove the remaining Clerk identity.

Each save writes a versioned JSON journal and rebuilds its relational reporting rows in one transaction. Reporting timestamps reflect projection time. Use one editing device at a time. Reload for updates from another device. Copy unsaved edits before reloading after a conflict. Export CSV regularly. Large journals are limited by the API payload cap and hosting limits. Earlier journals are not automatically imported.

## Optional local tests

With Node 24, run npm ci, npm test, npm run build and npm start. Without environment variables outside Vercel, open http://localhost:3000 for browser-only storage on a private device. For cloud testing copy .env.example to .env.local and use development credentials before building. Never commit .env.local.
## Recording and interpretation

Use Start workout for a blank session or Templates for routines. Check Done for each completed set. Unchecked sets and warm-ups stay in history and are excluded from aggregates. Enter total external load for weighted sets. For Per side, enter one side's load and reps and both sides count. Bodyweight and assisted movements count reps, with assistance recorded separately. Timed movements use seconds. CSV uses kilograms. The dashboard aggregates by calendar day, Monday-based week or month. Individual charts use one point per workout. A volume change alone does not measure strength.

