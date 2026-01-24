# @presence/server

[![npm version](https://img.shields.io/npm/v/@presence/server.svg)](https://www.npmjs.com/package/@presence/server)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

WebSocket backend server for Presence - the real-time collaboration engine.

## Features

- **WebSocket-based communication** - Efficient binary protocol for real-time sync
- **Room management** - Isolated collaboration spaces with access control
- **Yjs document sync** - CRDT-based conflict-free collaborative editing
- **Presence & awareness** - Real-time user presence and cursor tracking
- **Redis integration** - Horizontal scaling with Redis pub/sub
- **JWT authentication** - Secure API key and token-based auth

## Installation

```bash
npm install @presence/server
# or
pnpm add @presence/server
# or
yarn add @presence/server
```

## Quick Start

### Programmatic Usage

```typescript
import { createServer } from '@presence/server';

const server = createServer({
  port: 3000,
  jwtSecret: process.env.JWT_SECRET,
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
});

await server.start();
console.log('Presence server running on port 3000');
```

### CLI Usage

```bash
# Start with default settings
npx presence-server

# With custom port
npx presence-server --port 8080

# With Redis
npx presence-server --redis-url redis://localhost:6379
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PRESENCE_PORT` | Server port | `3000` |
| `PRESENCE_HOST` | Server host | `0.0.0.0` |
| `PRESENCE_JWT_SECRET` | JWT signing secret | Required |
| `PRESENCE_REDIS_URL` | Redis connection URL | Optional |
| `PRESENCE_LOG_LEVEL` | Logging level (debug, info, warn, error) | `info` |
| `PRESENCE_CORS_ORIGIN` | CORS allowed origins | `*` |
| `PRESENCE_MAX_CONNECTIONS` | Max concurrent connections | `10000` |
| `PRESENCE_HEARTBEAT_INTERVAL` | Heartbeat interval (ms) | `30000` |

### Server Options

```typescript
interface ServerOptions {
  port?: number;
  host?: string;
  jwtSecret: string;
  redis?: {
    host: string;
    port: number;
    password?: string;
    tls?: boolean;
  };
  cors?: {
    origin: string | string[];
    credentials?: boolean;
  };
  maxConnections?: number;
  heartbeatInterval?: number;
  logger?: Logger;
}
```

## Authentication

### API Key Authentication

Clients authenticate using an API key in the connection URL:

```typescript
// Client-side
const client = createPresenceClient({
  serverUrl: 'wss://your-server.com',
  apiKey: 'your-api-key',
});
```

### JWT Token Authentication

For more granular control, use JWT tokens:

```typescript
// Server-side: Generate token
import jwt from 'jsonwebtoken';

const token = jwt.sign(
  {
    userId: 'user-123',
    roomAccess: ['room-a', 'room-b'],
    permissions: ['read', 'write'],
  },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
);

// Client-side: Use token
const client = createPresenceClient({
  serverUrl: 'wss://your-server.com',
  authToken: token,
});
```

## Redis Integration

For horizontal scaling across multiple server instances:

```typescript
const server = createServer({
  port: 3000,
  jwtSecret: process.env.JWT_SECRET,
  redis: {
    host: 'redis.example.com',
    port: 6379,
    password: process.env.REDIS_PASSWORD,
  },
});
```

### Redis Cluster Support

```typescript
const server = createServer({
  port: 3000,
  jwtSecret: process.env.JWT_SECRET,
  redis: {
    cluster: [
      { host: 'redis-1.example.com', port: 6379 },
      { host: 'redis-2.example.com', port: 6379 },
      { host: 'redis-3.example.com', port: 6379 },
    ],
  },
});
```

## Deployment

### Docker

```bash
# Using Docker
docker run -p 3000:3000 \
  -e PRESENCE_JWT_SECRET=your-secret \
  -e PRESENCE_REDIS_URL=redis://redis:6379 \
  presence/server
```

### Docker Compose

```yaml
version: '3.8'
services:
  presence:
    image: presence/server
    ports:
      - '3000:3000'
    environment:
      - PRESENCE_JWT_SECRET=${JWT_SECRET}
      - PRESENCE_REDIS_URL=redis://redis:6379
    depends_on:
      - redis

  redis:
    image: redis:7-alpine
    volumes:
      - redis-data:/data

volumes:
  redis-data:
```

### Kubernetes

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: presence-server
spec:
  replicas: 3
  selector:
    matchLabels:
      app: presence-server
  template:
    metadata:
      labels:
        app: presence-server
    spec:
      containers:
        - name: presence
          image: presence/server:latest
          ports:
            - containerPort: 3000
          env:
            - name: PRESENCE_JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: presence-secrets
                  key: jwt-secret
            - name: PRESENCE_REDIS_URL
              value: redis://redis-service:6379
```

## Monitoring

### Health Checks

```bash
# Liveness probe
curl http://localhost:3000/health

# Readiness probe (includes Redis check)
curl http://localhost:3000/health/ready
```

### Metrics

The server exposes Prometheus-compatible metrics at `/metrics`:

- `presence_connections_total` - Total connections
- `presence_connections_active` - Current active connections
- `presence_rooms_active` - Current active rooms
- `presence_messages_total` - Total messages processed
- `presence_message_latency_seconds` - Message processing latency

## Performance Tuning

### Connection Limits

```typescript
const server = createServer({
  maxConnections: 50000,
  maxConnectionsPerRoom: 100,
  maxRoomsPerConnection: 10,
});
```

### Memory Management

```typescript
const server = createServer({
  // Garbage collect inactive rooms after 5 minutes
  roomIdleTimeout: 5 * 60 * 1000,
  // Limit document size
  maxDocumentSize: 10 * 1024 * 1024, // 10MB
});
```

## API Reference

### Server Methods

| Method | Description |
|--------|-------------|
| `start()` | Start the server |
| `stop()` | Gracefully stop the server |
| `getRoom(roomId)` | Get room instance by ID |
| `getRooms()` | Get all active rooms |
| `getConnections()` | Get all active connections |
| `broadcast(roomId, message)` | Broadcast message to room |

### Events

```typescript
server.on('connection', (client) => {
  console.log('Client connected:', client.id);
});

server.on('disconnect', (client) => {
  console.log('Client disconnected:', client.id);
});

server.on('room:create', (room) => {
  console.log('Room created:', room.id);
});

server.on('room:destroy', (room) => {
  console.log('Room destroyed:', room.id);
});
```

## Troubleshooting

### Common Issues

**Connection refused**
- Ensure the server is running and the port is accessible
- Check firewall rules allow WebSocket connections
- Verify the `serverUrl` includes the correct protocol (`wss://` for HTTPS)

**Authentication failed**
- Verify JWT secret matches between client token generation and server
- Check token expiration time
- Ensure API key is valid and not revoked

**Redis connection failed**
- Verify Redis is running and accessible
- Check Redis URL format: `redis://[password@]host:port`
- Ensure network connectivity between server and Redis

**High memory usage**
- Reduce `maxDocumentSize` limit
- Enable `roomIdleTimeout` to clean up inactive rooms
- Consider horizontal scaling with Redis

## Related Packages

- [@presence/core](https://www.npmjs.com/package/@presence/core) - Framework-agnostic core SDK
- [@presence/react](https://www.npmjs.com/package/@presence/react) - React SDK
- [@presence/vue](https://www.npmjs.com/package/@presence/vue) - Vue SDK
- [@presence/svelte](https://www.npmjs.com/package/@presence/svelte) - Svelte SDK

## License

MIT
