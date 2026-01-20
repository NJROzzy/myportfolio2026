// config.js (single source of truth)
window.CONFIG = {
    useNetlifyFunction: true,
    netlifyFunctionUrl: "/.netlify/functions/send-notification",
  
    // keep these disabled on the frontend (secrets are in Netlify env vars)
    telegram: { enabled: false },
    discord: { enabled: false },
    email: { enabled: false },
  };