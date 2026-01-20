import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());               // allow your local site to call this
app.use(express.json());

const PORT = process.env.PORT || 5050;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

app.post("/track", async (req, res) => {
  try {
    const data = req.body;

    if (!BOT_TOKEN || !CHAT_ID) {
      return res.status(500).json({ success: false, error: "Missing TELEGRAM env vars" });
    }

    const msg =
`🌐 New Portfolio Visitor
📍 ${data.city}, ${data.region}, ${data.country}
🌍 IP: ${data.ip}
📱 ${data.deviceType} | ${data.browser}
🔗 ${data.referrer}
⏰ ${new Date(data.timestamp).toLocaleString()}
📐 ${data.screenResolution}
🔗 ${data.pageUrl}`;

    const tgUrl = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

    const r = await fetch(tgUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text: msg }),
    });

    const out = await r.json();
    if (!out.ok) {
      return res.status(500).json({ success: false, error: out.description || "Telegram failed" });
    }

    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.listen(PORT, () => console.log(`✅ Tracker server: http://localhost:${PORT}`));
