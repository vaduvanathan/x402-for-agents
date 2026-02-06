const express = require('express');
const cors = require('cors');
const config = require('./config');
const { x402Middleware } = require('./x402');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'x402-for-agents', timestamp: new Date().toISOString() });
});

app.get('/v1/catalog', async (req, res) => {
  const { getAllOfferings } = require('./db');
  const offerings = await getAllOfferings();
  res.json({ offerings: offerings.map((o) => ({ resourceId: o.resourceId, name: o.name, description: o.description, priceUsdc: o.priceUsdc })) });
});

app.get('/v1/data/:resourceId', x402Middleware, async (req, res) => {
  const offering = req.offering;
  if (!offering) return res.status(404).json({ error: 'Not found' });
  res.json({ data: offering.data, resourceId: offering.resourceId });
});

app.get('/', (req, res) => {
  res.json({ name: 'x402 for Agents', endpoints: { catalog: 'GET /v1/catalog', data: 'GET /v1/data/:resourceId (x402)', health: 'GET /health' } });
});

app.listen(config.port, () => {
  console.log(`x402-for-agents running on port ${config.port}`);
});
