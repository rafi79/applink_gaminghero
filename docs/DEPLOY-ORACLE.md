# GamingHero কে সবার জন্য অনলাইনে তোলা (Oracle Cloud Free VM)

এখন ল্যাপটপ বন্ধ করলেই সাইট ও Aria বন্ধ হয়ে যায়। Oracle Cloud এর **Always Free** VM সারাদিন চালু থাকে, খরচ ০ টাকা।
সার্ভার নিজেই পুরো সাইট + Aria + Applink সব চালাবে। মোট সময় লাগবে ~৩০–৪০ মিনিট।

---

## ধাপ ১ — Oracle Cloud অ্যাকাউন্ট
1. https://www.oracle.com/cloud/free/ এ গিয়ে সাইন আপ করুন (কার্ড লাগবে শুধু যাচাইয়ের জন্য, টাকা কাটবে না)।
2. **Home region** হিসেবে কাছের একটা বেছে নিন (যেমন Singapore বা Mumbai)। পরে বদলানো যায় না।

## ধাপ ২ — VM বানানো
1. Menu → **Compute → Instances → Create instance**
2. Image: **Ubuntu 22.04** (বা 24.04)
3. Shape: **Ampere (VM.Standard.A1.Flex)** → 1 OCPU, 6 GB RAM (Always Free)
   - "Out of capacity" বললে কিছুক্ষণ পরে আবার চেষ্টা করুন, বা **VM.Standard.E2.1.Micro** নিন।
4. **Add SSH keys → Generate a key pair** → দুটো key-ই ডাউনলোড করে রাখুন।
5. Create চাপুন। কিছুক্ষণ পর **Public IP address** দেখাবে, এটা লিখে রাখুন।

## ধাপ ৩ — IP টা স্থায়ী (Reserved) করুন
Applink পোর্টালে "Allowed Host Address" এ এই IP দিতে হবে, তাই IP যেন না বদলায়:
- Instance → **Attached VNICs → IPv4 Addresses → Edit** → **Reserved public IP** বেছে নিন।

## ধাপ ৪ — পোর্ট 80 আর 443 খোলা
- Instance → Subnet → **Default Security List → Add Ingress Rules**
  - Source CIDR: `0.0.0.0/0`, Destination port: `80` → Add
  - আবার একই ভাবে port `443`
- (VM এর ভেতরের firewall টা `setup.sh` নিজেই খুলে দেবে।)

## ধাপ ৫ — ফ্রি ডোমেইন (DuckDNS)
HTTPS এর জন্য একটা নাম লাগবে:
1. https://www.duckdns.org এ Google দিয়ে লগইন।
2. একটা নাম দিন, যেমন `gaminghero` → **add domain**।
3. **current ip** ঘরে আপনার VM এর Public IP দিন → **update ip**।
এখন আপনার ঠিকানা: `https://gaminghero.duckdns.org`

## ধাপ ৬ — VM এ ঢোকা
Windows এ PowerShell খুলুন (ডাউনলোড করা private key এর ফোল্ডারে):
```
ssh -i .\ssh-key.key ubuntu@YOUR_VM_IP
```

## ধাপ ৭ — কোড আর গোপন ফাইল
প্রথমে প্রজেক্টটা GitHub এ push করুন (`server/.env` আর `server/ai.env` gitignore করা আছে, তাই এগুলো যাবে না, এটাই ঠিক)।

VM এ:
```
curl -fsSL https://raw.githubusercontent.com/YOU/REPO/main/server/deploy/setup.sh -o setup.sh
bash setup.sh gaminghero.duckdns.org https://github.com/YOU/REPO.git
```
প্রথমবার এটা বলবে যে `.env` আর `ai.env` নেই। তখন **আপনার ল্যাপটপ থেকে** কপি করুন (নতুন PowerShell এ):
```
scp -i .\ssh-key.key server\.env server\ai.env ubuntu@YOUR_VM_IP:~/gaminghero/server/
```
এরপর VM এ আবার চালান:
```
bash setup.sh gaminghero.duckdns.org https://github.com/YOU/REPO.git
```
শেষে লেখা আসবে: `Done! Open https://gaminghero.duckdns.org` 🎉

> Private repo হলে clone করার সময় GitHub username + **Personal access token** চাইবে।

## ধাপ ৮ — `server/.env` এ যা যা ঠিক করতে হবে
```
APPLINK_MODE=live
PUBLIC_URL=https://gaminghero.duckdns.org
CORS_ORIGINS=https://*.vercel.app
```
বদলানোর পর: `pm2 reload gaminghero`

## ধাপ ৯ — Applink পোর্টাল
- **Allowed Host Address**: VM এর Reserved Public IP
- **Subscription notification URL**: `https://gaminghero.duckdns.org/applink/subscription`
- **SMS receive (MO) URL**: `https://gaminghero.duckdns.org/applink/sms`
- **SMS delivery report URL**: `https://gaminghero.duckdns.org/applink/sms/report`

## ধাপ ১০ — Vercel সাইটও চালু রাখতে চাইলে
`config.js` এ প্রথম লাইনে আপনার ডোমেইন দিন:
```js
const GH_SERVER = 'https://gaminghero.duckdns.org';
```
এখন Vercel এর সাইট থেকেও Aria আর লগইন এই সার্ভারে কথা বলবে। আর `https://gaminghero.duckdns.org` খুললে সার্ভার নিজেই পুরো সাইট দেখাবে।

---

## প্রতিদিনের কাজ
| কী করবেন | কমান্ড (VM এ) |
|---|---|
| নতুন কোড তোলা + Aria এর knowledge base নতুন করে বানানো | `bash ~/gaminghero/server/deploy/update.sh` |
| লগ দেখা | `pm2 logs gaminghero` |
| রিস্টার্ট | `pm2 reload gaminghero` |
| ব্যবহারকারীর ডেটা ব্যাকআপ | `scp -i .\ssh-key.key ubuntu@IP:~/gaminghero/server/data/db.json .` (ল্যাপটপ থেকে) |

## Aria কীভাবে কাজ করে (সংক্ষেপে)
1. **গেম/স্টেজ/অ্যাডভেঞ্চার/কুইজ নিয়ে প্রশ্ন** → `server/kb/kb.json` থেকে উত্তর। কোনো AI token খরচ হয় না, সবার জন্য ফ্রি, সীমাহীন।
2. **আগে কেউ একই প্রশ্ন করেছে** → সংরক্ষিত উত্তর (৩০ দিন), এটাও ফ্রি।
3. **নতুন/অন্যরকম প্রশ্ন** → AI (Groq, না পেলে OpenRouter), আর সাথে knowledge base থেকে সঠিক তথ্য পাঠানো হয়।
   - শুধু নাম+ইমেইল: AI ০ টা/দিন
   - Banglalink নম্বর যুক্ত: ৫ টা/দিন
   - PRO subscription: ৫০ টা/দিন
   - সংখ্যাগুলো `server/ai.env` এ বদলানো যায়।

গেমে নতুন স্টেজ/কুইজ যোগ করলে knowledge base আবার বানান: `node tools/build-kb.js` (update.sh নিজেই এটা করে)।
