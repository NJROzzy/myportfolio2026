// visitor-tracker.js
(function () {
    function safeJsonParse(str, fallback = null) {
      try {
        return JSON.parse(str);
      } catch {
        return fallback;
      }
    }
  
    async function getGeoData() {
      // Geo lookup should NOT block notifications if it fails
      try {
        const geoResponse = await fetch("https://ipapi.co/json/", { cache: "no-store" });
        if (!geoResponse.ok) throw new Error(`Geo lookup failed: ${geoResponse.status}`);
        return await geoResponse.json();
      } catch (e) {
        console.warn("⚠️ Geo lookup failed, continuing without geo:", e?.message || e);
        return {};
      }
    }
  
    function getBrowserInfo() {
      const ua = navigator.userAgent || "";
      if (ua.includes("Edg/") || ua.includes("Edge")) return "Edge";
      if (ua.includes("OPR") || ua.includes("Opera")) return "Opera";
      if (ua.includes("Firefox")) return "Firefox";
      // Chrome contains Safari, so check Chrome before Safari
      if (ua.includes("Chrome")) return "Chrome";
      if (ua.includes("Safari")) return "Safari";
      return "Unknown";
    }
  
    function getDeviceType() {
      const ua = (navigator.userAgent || "").toLowerCase();
      if (ua.includes("mobile")) return "Mobile";
      if (ua.includes("tablet") || ua.includes("ipad")) return "Tablet";
      return "Desktop";
    }
  
    function buildVisitorData(geoData) {
      return {
        timestamp: new Date().toISOString(),
        city: geoData.city || "Unknown",
        region: geoData.region || "Unknown",
        country: geoData.country_name || "Unknown",
        ip: geoData.ip || "Unknown",
        timezone: geoData.timezone || "Unknown",
        browser: getBrowserInfo(),
        referrer: document.referrer || "direct",
        userAgent: navigator.userAgent || "Unknown",
        language: navigator.language || "Unknown",
        screenResolution: `${window.innerWidth}x${window.innerHeight}`,
        deviceType: getDeviceType(),
        pageUrl: window.location.href,
        guestbook: window.guestbookData || null,
      };
    }
  
    function storeLocalVisitorData(data) {
      const existing = safeJsonParse(localStorage.getItem("visitors"), []) || [];
      existing.push(data);
      const trimmed = existing.slice(-10);
      localStorage.setItem("visitors", JSON.stringify(trimmed));
    }
  
    async function sendViaNetlifyFunction(data) {
      // CONFIG must exist (defined in config.js as window.CONFIG)
      if (!window.CONFIG || !window.CONFIG.netlifyFunctionUrl) {
        console.error("❌ CONFIG.netlifyFunctionUrl is missing. Check config.js load order.");
        return;
      }
  
      try {
        const response = await fetch(window.CONFIG.netlifyFunctionUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
  
        console.log("📡 Function response status:", response.status);
  
        // Some errors might return non-JSON; handle safely
        let result = null;
        const text = await response.text();
        try {
          result = JSON.parse(text);
        } catch {
          result = { raw: text };
        }
  
        console.log("📡 Function response:", result);
  
        if (response.ok && result && result.success) {
          console.log("✅ Visitor notification sent successfully");
        } else {
          console.warn("⚠️ Notification may not have been sent:", result?.error || result);
        }
      } catch (err) {
        console.error("❌ Error sending notification:", err);
      }
    }
  
    async function trackVisitor() {
      try {
        const geoData = await getGeoData();
        const visitorData = buildVisitorData(geoData);
  
        console.log("Visitor tracked:", visitorData);
  
        // Send notification (secure server-side)
        await sendViaNetlifyFunction(visitorData);
  
        // Store locally for your own analytics
        storeLocalVisitorData(visitorData);
      } catch (error) {
        console.error("Error tracking visitor:", error);
      }
    }
  
    // Run tracking on page load
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", trackVisitor);
    } else {
      trackVisitor();
    }
  
    // Guestbook follow-up: attach details to the most recent visitor + notify
    window.addEventListener("guestbookSigned", async (event) => {
      console.log("📋 Sending guestbook update notification...");
  
      const visitors = safeJsonParse(localStorage.getItem("visitors"), []) || [];
      if (visitors.length === 0) return;
  
      const lastVisitor = visitors[visitors.length - 1];
      lastVisitor.guestbook = event?.detail || null;
  
      // Send again with guestbook info
      await sendViaNetlifyFunction(lastVisitor);
  
      // Persist updated visitor record
      visitors[visitors.length - 1] = lastVisitor;
      localStorage.setItem("visitors", JSON.stringify(visitors.slice(-10)));
    });
  })();