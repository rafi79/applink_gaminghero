# Applink integration: GamingHero PRO

GamingHero uses **three Applink APIs**:

| Applink API | What it does in GamingHero |
|---|---|
| **OTP API** (`/otp/request`, `/otp/verify`) | A player types their Banglalink number on the website and gets a code by SMS. Entering the code proves the number is theirs and activates the subscription. |
| **Subscription API** (`/subscription/send`, `/subscription/query-base`, subscriber notifications) | PRO plan (for example BDT 2 per day). It unlocks all tracks and certificates. Players can unsubscribe in the app or by SMS. Applink tells our server whenever a subscription changes. |
| **SMS API** (`/sms/send`, MO receive, delivery reports) | Welcome SMS, "you earned a certificate" SMS, and keyword replies: `JOIN`, `STOP`, `STATUS`, `HELP`. |

## User flow

```
Website: player taps a PRO mission or "GO PRO"
   │
   ├─ sees the price and ticks "I agree"   (consent is recorded)
   ├─ enters Banglalink number  ──►  backend  ──►  Applink /otp/request  ──►  SMS with code
   ├─ enters the code           ──►  backend  ──►  Applink /otp/verify   ──►  subscription REGISTERED
   │                                   └──►  Applink /sms/send: welcome SMS
   ├─ all PRO missions unlock
   ├─ earns a certificate       ──►  backend  ──►  Applink /sms/send: certificate SMS
   └─ unsubscribes: in the app (/subscription/send action 0) or by texting STOP

Applink ──► /applink/subscription   status changes (renewal failed, STOP, and so on)
Applink ──► /applink/sms            SMS from players: JOIN / STOP / STATUS / HELP
Applink ──► /applink/sms/report     delivery reports
```

## Files

| File | Purpose |
|---|---|
| `server/server.js` | The backend. No npm packages needed, just Node.js 18 or newer. It also serves the website. |
| `server/.env.example` | Settings template. Copy it to `server/.env`. |
| `config.js` | Only used if the website is hosted somewhere else (like Vercel). |
| `index.html` | The game website, including the PRO sign-up screens. |

## Run it on Windows

### 1. Test mode (no Applink needed, the OTP is always 123456)

```powershell
cd C:\Users\Rafi\gamingheros
copy server\.env.example server\.env
node server\server.js
```
Open http://localhost:8080 and tap a PRO mission. Use any number like `01912345678` and code `123456`.

### 2. Make it public with ngrok

Applink needs a public HTTPS address to send callbacks to.

1. Sign up at https://ngrok.com, install it, then run `ngrok config add-authtoken <your token>`.
2. In the ngrok dashboard, open **Domains** and claim your free static domain, e.g. `lunchroom-decode-lethargic.ngrok-free.dev`.
3. Run:
   ```powershell
   ngrok http --url=lunchroom-decode-lethargic.ngrok-free.dev 8080
   ```

### 3. Fill in the Applink portal

| Portal field | Value |
|---|---|
| Allowed Host Address(es) | Your PC's public IP. Get it with: `Invoke-RestMethod https://api.ipify.org` |
| Whitelisted Numbers | Your team's Banglalink numbers, e.g. `8801912345678` |
| Services | Subscription, OTP, SMS |
| Subscription notification URL | `https://lunchroom-decode-lethargic.ngrok-free.dev/applink/subscription` |
| SMS receive (MO) URL | `https://lunchroom-decode-lethargic.ngrok-free.dev/applink/sms` |
| SMS delivery report URL | `https://lunchroom-decode-lethargic.ngrok-free.dev/applink/sms/report` |
| Charging | Same price you put in `SUB_PRICE_TEXT`, e.g. BDT 2 per day |

Then send the two approval emails to support@applink.com.bd.

### 4. Go live (after approval)

Edit `server\.env`:
```
APPLINK_MODE=live
APPLINK_APP_ID=APP_xxxxxx          (shown in the portal)
APPLINK_PASSWORD=xxxxxxxx          (API key from the approval email)
PUBLIC_URL=https://lunchroom-decode-lethargic.ngrok-free.dev
SMS_SHORTCODE=xxxx                 (from the portal)
SMS_KEYWORD=xxxx                   (from the portal)
ADMIN_KEY=pick-a-secret
```
Restart `node server\server.js`. Then open `https://lunchroom-decode-lethargic.ngrok-free.dev` and subscribe with a whitelisted number.

**Demo stats page:** `https://lunchroom-decode-lethargic.ngrok-free.dev/api/admin/stats?key=YOUR_ADMIN_KEY` shows the live Applink subscriber count (`query-base`), local subscribers and the last SMS sent.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| `E1303` | Applink doesn't recognise the IP calling it | Add your current public IP to Allowed Host Addresses. A home IP can change after a router restart. |
| `E1313` | Wrong App ID or API key | Check `server\.env` |
| `E1343` | Number not whitelisted | Add the number in the portal (test mode only allows whitelisted numbers) |
| `E1309` | That API isn't enabled for the app | Enable it in the portal |
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE` | Applink's certificate chain is incomplete | Save the intermediate certificate as `applink-chain.pem` and start with `$env:NODE_EXTRA_CA_CERTS="applink-chain.pem"; node server\server.js`. Never turn TLS checking off. |

## Security notes

- The API key lives only in `server\.env`, which is in `.gitignore` so it never reaches GitHub.
- The OTP `referenceNo` never leaves the server. Code requests are rate-limited per number and per IP, and verify attempts are capped at 5.
- Callbacks always answer `S1000`, ignore duplicates, check the `applicationId`, and compare the password in constant time.
- Logs show only the last 3 digits of phone numbers.
- Consent is stored: what price was shown, when, and through which channel (web OTP or SMS JOIN).
