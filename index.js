// Z.ai API Relay Proxy
// Deploy on Render.com free tier to relay requests from Vercel to internal-api.z.ai
const express = require('express');
const cors = require('cors');
const app = express();

const INTERNAL_API = 'https://internal-api.z.ai/v1';
const PROXY_SECRET = 'osint-scanner-proxy-2026'; // Simple auth to prevent abuse

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'zai-relay-proxy', version: '1.0' });
});

// Relay any request to internal-api.z.ai
app.all('/relay/*', async (req, res) => {
  // Verify proxy secret
  const secret = req.headers['x-proxy-secret'];
  if (secret !== PROXY_SECRET) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const path = req.params[0]; // Everything after /relay/
  const url = `${INTERNAL_API}/${path}`;

  try {
    const headers = { ...req.headers };
    delete headers['host'];
    delete headers['x-proxy-secret'];
    delete headers['connection'];
    delete headers['content-length'];

    const response = await fetch(url, {
      method: req.method,
      headers,
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined,
    });

    const data = await response.text();
    res.status(response.status).setHeader('Content-Type', response.headers.get('content-type') || 'application/json').send(data);
  } catch (error) {
    console.error('Relay error:', error.message);
    res.status(502).json({ error: 'Relay failed', details: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Z.ai Relay Proxy running on port ${PORT}`));
