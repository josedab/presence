#!/usr/bin/env node

import { createServer } from './server';
import { loadConfig } from './config';

const config = loadConfig();
const server = createServer({ config });

// Graceful shutdown handlers
const shutdown = async (signal: string) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  try {
    await server.stop();
    console.log('Server stopped successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
  shutdown('unhandledRejection');
});

// Start server
console.log('Starting Presence server...');
console.log(`  Port: ${config.port}`);
console.log(`  Host: ${config.host}`);
console.log(`  Log Level: ${config.logLevel}`);
console.log(`  Storage: ${config.storageType}`);
console.log(`  Auth Required: ${config.jwtSecret || config.apiKeys.length > 0}`);

server.start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
