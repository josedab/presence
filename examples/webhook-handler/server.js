/**
 * Example Webhook Handler for Presence
 *
 * This is a simple Express server that receives and validates webhooks
 * from the Presence server. Use this as a reference for implementing
 * your own webhook handler.
 *
 * Environment Variables:
 * - PORT: Server port (default: 4000)
 * - WEBHOOK_SECRET: The secret used to sign webhooks (must match server config)
 *
 * Usage:
 * 1. Set WEBHOOK_SECRET to match your PRESENCE_WEBHOOK_SECRET
 * 2. Run: npm start
 * 3. Configure Presence server with:
 *    PRESENCE_WEBHOOK_URL=http://localhost:4000/webhooks
 *    PRESENCE_WEBHOOK_SECRET=your-secret-here
 */

import express from 'express';
import crypto from 'crypto';

const app = express();
const PORT = process.env.PORT || 4000;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

// Parse JSON bodies with raw body for signature verification
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));

/**
 * Verify webhook signature
 * @param {string} payload - Raw request body
 * @param {string} signature - Signature from X-Presence-Signature header
 * @returns {boolean} True if signature is valid
 */
function verifySignature(payload, signature) {
  if (!WEBHOOK_SECRET) {
    console.warn('⚠️  WEBHOOK_SECRET not set, skipping signature verification');
    return true;
  }

  if (!signature) {
    console.warn('⚠️  No signature provided in request');
    return false;
  }

  const expectedSignature = 'sha256=' + crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * Main webhook endpoint
 * Receives all Presence webhook events
 */
app.post('/webhooks', (req, res) => {
  const signature = req.headers['x-presence-signature'];
  const eventType = req.headers['x-presence-event'];
  const eventId = req.headers['x-presence-event-id'];

  // Verify signature
  if (!verifySignature(req.rawBody, signature)) {
    console.error('❌ Invalid webhook signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const event = req.body;

  console.log('');
  console.log('📨 Received webhook event:');
  console.log(`   ID: ${eventId}`);
  console.log(`   Type: ${eventType}`);
  console.log(`   Timestamp: ${event.timestamp}`);
  console.log(`   Data:`, JSON.stringify(event.data, null, 2));

  // Handle specific event types
  switch (eventType) {
    case 'room.created':
      handleRoomCreated(event.data);
      break;
    case 'room.deleted':
      handleRoomDeleted(event.data);
      break;
    case 'user.joined':
      handleUserJoined(event.data);
      break;
    case 'user.left':
      handleUserLeft(event.data);
      break;
    case 'document.updated':
      handleDocumentUpdated(event.data);
      break;
    case 'connection.established':
      handleConnectionEstablished(event.data);
      break;
    case 'connection.closed':
      handleConnectionClosed(event.data);
      break;
    default:
      console.log(`   ⚠️  Unknown event type: ${eventType}`);
  }

  // Always respond with 200 to acknowledge receipt
  res.status(200).json({ received: true });
});

// Event handlers - customize these for your application

function handleRoomCreated(data) {
  console.log(`   ✅ Room created: ${data.roomId}`);
  // Example: Create a record in your database
  // Example: Send notification to admins
}

function handleRoomDeleted(data) {
  console.log(`   🗑️  Room deleted: ${data.roomId}`);
  // Example: Clean up associated resources
  // Example: Archive room data
}

function handleUserJoined(data) {
  console.log(`   👋 User ${data.userId} joined room ${data.roomId}`);
  // Example: Update user's online status
  // Example: Send notification to other users
}

function handleUserLeft(data) {
  console.log(`   👋 User ${data.userId} left room ${data.roomId}`);
  // Example: Update user's online status
  // Example: Record session duration
}

function handleDocumentUpdated(data) {
  console.log(`   📝 Document updated in room ${data.roomId} (${data.updateSize} bytes)`);
  // Example: Trigger backup
  // Example: Update analytics
}

function handleConnectionEstablished(data) {
  console.log(`   🔌 Connection established: ${data.connectionId} (user: ${data.userId || 'anonymous'})`);
  // Example: Log connection for auditing
}

function handleConnectionClosed(data) {
  console.log(`   ⚡ Connection closed: ${data.connectionId}`);
  // Example: Clean up connection-specific resources
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log('');
  console.log('🎯 Presence Webhook Handler');
  console.log('===========================');
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('');
  console.log('Endpoints:');
  console.log(`  POST /webhooks - Receive webhook events`);
  console.log(`  GET  /health   - Health check`);
  console.log('');
  if (WEBHOOK_SECRET) {
    console.log('✅ Webhook signature verification enabled');
  } else {
    console.log('⚠️  WEBHOOK_SECRET not set - signature verification disabled');
  }
  console.log('');
  console.log('Waiting for events...');
  console.log('');
});
