# Banglalink Applink চালু করা (Vercel + Supabase)

এখন Banglalink OTP, PRO subscription, SMS আর leaderboard সব Vercel থেকেই চলে, VPS ছাড়াই।

**একমাত্র শর্ত: Fixed IP।** Applink শুধু "Allowed Host Address"-এ দেওয়া IP থেকে আসা অনুরোধ মানে।
Vercel-এর নিজের কোনো fixed IP নেই। তাই Applink-এর অনুরোধগুলো একটা **static IP proxy** দিয়ে পাঠানো হয়।
এর জন্য শুধু একটা ঠিকানা বসাতে হয়: `APPLINK_PROXY_URL`। কোড আগে থেকেই তৈরি।

---

## ধাপ ১: নতুন টেবিল বানানো
Supabase → **SQL Editor → New query** → `supabase/applink.sql`-এর পুরোটা পেস্ট করুন → **Run**।
(`setup.sql` আগেই চালানো আছে। এটা তার পরের অংশ।)

## ধাপ ২: Static IP নেওয়া (একটা বেছে নিন)

**ক) Fixie (ফ্রি প্ল্যান, পরীক্ষা আর hackathon-এর জন্য যথেষ্ট)**
1. https://usefixie.com এ সাইন আপ করুন, অথবা Vercel → **Marketplace → Fixie** থেকে যোগ করুন।
2. ফ্রি প্ল্যান বেছে নিন।
3. Dashboard-এ দুটো জিনিস পাবেন:
   - **Proxy URL**: দেখতে এমন: `http://fixie:xxxx@xxxx.usefixie.com:80`
   - **২টা Static IP**
4. প্রতিবার নম্বর যুক্ত করতে প্রায় ৩টা অনুরোধ লাগে: কোড পাঠানো, কোড যাচাই আর স্বাগত SMS।

**খ) নিজের ছোট VPS** (পরে, ব্যবহারকারী অনেক বেড়ে গেলে)
VPS-এ একটা proxy (যেমন tinyproxy, password-সহ) চালিয়ে তার URL `APPLINK_PROXY_URL`-এ দিন।

**শুধু ডেমো দেখাতে চাইলে:** `APPLINK_MODE=mock` দিন। তখন proxy লাগবে না, আর OTP সবসময় `123456`।

## ধাপ ৩: Applink পোর্টালে বসানো
- **Allowed Host Address**: Fixie-র **দুটো IP-ই** দিন।
- **Subscription notification URL**: `https://আপনার-সাইট.vercel.app/applink/subscription`
- **SMS receive (MO) URL**: `https://আপনার-সাইট.vercel.app/applink/sms`
- **SMS delivery report URL**: `https://আপনার-সাইট.vercel.app/applink/sms/report`

## ধাপ ৪: Vercel Environment Variables
Vercel → Settings → Environment Variables:

| Key | Value |
|---|---|
| `APPLINK_MODE` | `live` (আসল) অথবা `mock` (ডেমো, OTP 123456) |
| `APPLINK_APP_ID` | আপনার `server/.env`-এর APPLINK_APP_ID |
| `APPLINK_PASSWORD` | আপনার `server/.env`-এর APPLINK_PASSWORD |
| `APPLINK_PROXY_URL` | Fixie-র Proxy URL। SOCKS হলে এভাবে লিখুন: `socks5://fixie:PASSWORD@century.usefixie.com:1080` (HTTP proxy হলে `http://...`)। mock মোডে লাগবে না। |
| `PUBLIC_URL` | `https://আপনার-সাইট.vercel.app` |
| `SUB_PRICE_TEXT` | `BDT 2 per day (+VAT)` |
| `SMS_SHORTCODE` / `SMS_KEYWORD` | `server/.env` থেকে (থাকলে) |
| `ADMIN_KEY` | নিজের বানানো লম্বা একটা গোপন শব্দ |
| `COACH_AI_PER_DAY_PHONE` | `5` |
| `COACH_AI_PER_DAY_PRO` | `50` |

সেভ করে **Deployments → Redeploy** করুন, অথবা নতুন কোড push করুন।

## ধাপ ৫: পরীক্ষা
1. `https://আপনার-সাইট.vercel.app/api/coach/status` খুললে `"applink":true` দেখাবে।
2. সাইটে লগইন করুন → ডানদিকে কমলা **📱** বাটন চাপুন → নম্বর দিন → SMS-এর কোড দিন → "AI Coach Unlocked"।
3. Aria-র উপরে লেখা আসবে **AI 50/50 left today** (PRO) অথবা **5/5** (trial)।
4. হিসাব দেখতে: `https://আপনার-সাইট.vercel.app/api/admin/stats?key=আপনার-ADMIN_KEY`

**কোনো সমস্যা হলে, কোড অনুযায়ী:**
- `E1303` → Applink আমাদের IP আটকে দিয়েছে। Fixie-র দুটো IP পোর্টালে আছে কিনা আর `APPLINK_PROXY_URL` ঠিক আছে কিনা দেখুন।
- `E1313` → APP_ID বা PASSWORD ভুল।
- `E1343` → test মোডে এই নম্বর whitelist করা নেই। পোর্টালে যোগ করুন।

---

## কে কত AI উত্তর পায়
| অবস্থা | AI উত্তর/দিন |
|---|---|
| শুধু নাম+ইমেইল | `COACH_AI_PER_DAY_EMAIL` (এখন ৩) |
| Banglalink নম্বর যুক্ত (TRIAL বা unsubscribed) | ৫ |
| PRO (REGISTERED) | ৫০ |
| গেম/টপিকের প্রশ্ন (knowledge base) | সবার জন্য সীমাহীন, ফ্রি |

## নিরাপত্তা
- Applink-এর পাসওয়ার্ড, Fixie URL আর সব key শুধু Vercel-এ থাকে। GitHub-এ কিছু নেই।
- OTP-র referenceNo কখনো ব্রাউজারে যায় না। একই নম্বরে ১০ মিনিটে সর্বোচ্চ ৩ বার কোড পাঠানো যায়, আর ৫ বার ভুল কোড দিলে সেই কোড বাতিল হয়ে যায়।
- Applink-এর callback-এ পাসওয়ার্ড মিলিয়ে দেখা হয়, আর একই callback দুবার এলে দ্বিতীয়টা উপেক্ষা করা হয়।
