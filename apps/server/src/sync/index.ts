import * as Y from 'yjs';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { MessageType } from '@presence/shared';

export interface SyncMessage {
  type: MessageType;
  roomId: string;
  data?: Uint8Array;
}

/**
 * Encodes a sync step 1 message (state vector request)
 */
export function encodeSyncStep1(roomId: string, stateVector: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeUint8(encoder, MessageType.SYNC_STEP_1);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, stateVector);
  return encoding.toUint8Array(encoder);
}

/**
 * Encodes a sync step 2 message (state diff)
 */
export function encodeSyncStep2(roomId: string, diff: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeUint8(encoder, MessageType.SYNC_STEP_2);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, diff);
  return encoding.toUint8Array(encoder);
}

/**
 * Encodes a sync update message
 */
export function encodeSyncUpdate(roomId: string, update: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeUint8(encoder, MessageType.SYNC_UPDATE);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, update);
  return encoding.toUint8Array(encoder);
}

/**
 * Encodes an awareness update message
 */
export function encodeAwarenessUpdate(roomId: string, update: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeUint8(encoder, MessageType.AWARENESS_UPDATE);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, update);
  return encoding.toUint8Array(encoder);
}

/**
 * Decodes a sync message
 */
export function decodeSyncMessage(data: Uint8Array): SyncMessage | null {
  try {
    const decoder = decoding.createDecoder(data);
    const type = decoding.readUint8(decoder) as MessageType;
    const roomId = decoding.readVarString(decoder);

    let messageData: Uint8Array | undefined;
    if (decoder.pos < data.length) {
      messageData = decoding.readVarUint8Array(decoder);
    }

    return { type, roomId, data: messageData };
  } catch {
    return null;
  }
}

/**
 * Handles Yjs document synchronization
 */
export class YjsSyncHandler {
  /**
   * Generates sync step 1 response (state diff based on received state vector)
   */
  static generateSyncStep1Response(doc: Y.Doc, stateVector: Uint8Array): Uint8Array {
    return Y.encodeStateAsUpdate(doc, stateVector);
  }

  /**
   * Applies a sync step 2 update to the document
   */
  static applySyncStep2(doc: Y.Doc, update: Uint8Array, origin?: unknown): void {
    Y.applyUpdate(doc, update, origin ?? 'remote');
  }

  /**
   * Applies a sync update to the document
   */
  static applySyncUpdate(doc: Y.Doc, update: Uint8Array, origin?: unknown): void {
    Y.applyUpdate(doc, update, origin ?? 'remote');
  }

  /**
   * Gets the current state vector for the document
   */
  static getStateVector(doc: Y.Doc): Uint8Array {
    return Y.encodeStateVector(doc);
  }

  /**
   * Encodes the full document state as an update
   */
  static encodeState(doc: Y.Doc): Uint8Array {
    return Y.encodeStateAsUpdate(doc);
  }

  /**
   * Merges updates from multiple sources
   */
  static mergeUpdates(updates: Uint8Array[]): Uint8Array {
    return Y.mergeUpdates(updates);
  }
}

/**
 * Handles Yjs awareness synchronization
 */
export class AwarenessSyncHandler {
  /**
   * Applies an awareness update
   */
  static applyUpdate(
    awareness: awarenessProtocol.Awareness,
    update: Uint8Array,
    origin?: unknown
  ): void {
    awarenessProtocol.applyAwarenessUpdate(awareness, update, origin ?? 'remote');
  }

  /**
   * Encodes awareness update for specific clients
   */
  static encodeUpdate(
    awareness: awarenessProtocol.Awareness,
    clients?: number[]
  ): Uint8Array {
    const targetClients = clients ?? Array.from(awareness.getStates().keys());
    return awarenessProtocol.encodeAwarenessUpdate(awareness, targetClients);
  }

  /**
   * Removes awareness states for specified clients
   */
  static removeStates(
    awareness: awarenessProtocol.Awareness,
    clients: number[],
    origin?: string
  ): void {
    awarenessProtocol.removeAwarenessStates(awareness, clients, origin ?? 'disconnect');
  }

  /**
   * Gets all current awareness states
   */
  static getStates(awareness: awarenessProtocol.Awareness): Map<number, Record<string, unknown>> {
    return awareness.getStates() as Map<number, Record<string, unknown>>;
  }
}
