# GamingHero: Vercel + Supabase দিয়ে সবার জন্য চালু করা

এখন আর ল্যাপটপ বা VPS লাগবে না। Vercel-এ পুরো সাইট আর `api/` ফোল্ডারের ছোট সার্ভার-কোড একসাথে চলবে। লগইন আর Aria-র হিসাব থাকবে Supabase ডেটাবেসে। দুটোই ফ্রি।

কী কী চলবে:
- ✅ নাম+ইমেইল দিয়ে লগইন
- ✅ Aria: গেম আর টপিকের প্রশ্ন knowledge base থেকে, ফ্রি আর সীমাহীন
- ✅ Aria AI: প্রতিজনের দিনে ৩টা (সংখ্যা বদলানো যায়)
- ⏳ Banglalink/Applink: পরে VPS নিলে চালু হবে। ততদিন Banglalink বাটন লুকানো থাকবে।

---

## ধাপ ১: Supabase-এ টেবিল বানানো (২ মিনিট)
1. Supabase-এ আপনার প্রজেক্ট খুলুন → বাঁদিকের মেনু থেকে **SQL Editor** → **New query**।
2. `supabase/setup.sql` ফাইলটা Notepad-এ খুলে **পুরোটা কপি** করুন, এখানে পেস্ট করুন।
3. **Run** চাপুন। নিচে "Success. No rows returned" লেখা এলেই কাজ শেষ। ✅

## ধাপ ২: দুটো জিনিস কপি করা
Supabase → **Project Settings** (⚙️) → **API Keys** (বা **Data API**):
- **Project URL**: দেখতে এমন: `https://abcdxyz.supabase.co`
- **Secret key**: `sb_secret_...` দিয়ে শুরু। পুরনো প্রজেক্টে এর নাম **service_role**।

⚠️ Secret key কাউকে দেবেন না, চ্যাটে পাঠাবেন না, কোডে লিখবেন না। এটা শুধু Vercel-এ বসবে।
(**publishable / anon** key লাগবে না।)

## ধাপ ৩: Vercel-এ key বসানো
Vercel → আপনার প্রজেক্ট → **Settings → Environment Variables**। একটা একটা করে যোগ করুন:

| Key | Value |
|---|---|
| `SUPABASE_URL` | ধাপ ২-এর Project URL |
| `SUPABASE_SECRET_KEY` | ধাপ ২-এর Secret key |
| `GROQ_API_KEY` | আপনার **নতুন** Groq key |
| `OPENROUTER_API_KEY` | আপনার **নতুন** OpenRouter key |
| `COACH_AI_PER_DAY_EMAIL` | `3` (প্রতিজনের দিনে কয়টা AI উত্তর) |

Environments-এ **Production, Preview, Development** তিনটাই টিক দেওয়া রাখুন → **Save**।

## ধাপ ৪: কোড GitHub-এ push করা
PC-তে PowerShell:
```
cd C:\Users\Rafi\Downloads\cyberhero-academy-vercel
git add -A
git commit -m "Aria on Vercel + Supabase"
git push
```
Vercel নিজেই ১–২ মিনিটে নতুন সংস্করণ চালু করে দেবে।

⚠️ Key বসানোর **আগে** push করে থাকলে: Vercel → **Deployments** → সবচেয়ে উপরেরটার **⋯ → Redeploy**। নইলে key কাজ করবে না।

## ধাপ ৫: পরীক্ষা
1. ব্রাউজারে খুলুন: `https://আপনার-সাইট.vercel.app/api/coach/status`
   দেখা উচিত: `"enabled":true,"ai":true,"kb":354,...,"db":true`
   - `"db":false` হলে → ধাপ ৩-এর SUPABASE key দুটো আর Redeploy দেখুন।
   - `"ai":false` হলে → Groq/OpenRouter key দেখুন।
2. সাইট খুলুন → নাম+ইমেইল দিন → Aria-কে জিজ্ঞেস করুন "What is phishing?" (📚 free) আর "Explain how volcanoes work" (🧠 AI)।
3. Supabase → **Table Editor → gh_accounts**-এ নতুন ব্যবহারকারী দেখা যাবে।

---

## পরে যা যা করা যাবে
- **AI সীমা বদলানো:** Vercel-এ `COACH_AI_PER_DAY_EMAIL` বদলে Redeploy।
- **গেমে নতুন স্টেজ/কুইজ যোগ করলে:** `node tools/build-kb.js` চালিয়ে push করুন (Aria-র knowledge base আপডেট হবে)।
- **কতজন ব্যবহার করছে:** Supabase → Table Editor → `gh_accounts`।
- **Banglalink/PRO চালু করতে:** ছোট একটা VPS-এ `server/` চালিয়ে `config.js`-এর `GH_SERVER`-এ তার ঠিকানা দিন (`DEPLOY-ORACLE.md` দেখুন)।

## নিরাপত্তা
- সব টেবিলে Row Level Security চালু, আর কোনো public permission নেই। তাই সাইটের ভেতর থেকে কেউ ডেটা পড়তে পারবে না। শুধু Vercel-এর সার্ভার-কোড (secret key দিয়ে) পারে।
- সব key শুধু Vercel Environment Variables-এ। GitHub-এ কোনো key নেই।
