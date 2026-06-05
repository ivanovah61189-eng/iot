import Aedes from 'aedes';
import net from 'net';
import http from 'http';
import { WebSocketServer, createWebSocketStream } from 'ws';
import { verifyMqttCredentials } from './auth';
import type { MqttClientInfo } from './types';

const connectedClients = new Map<string, MqttClientInfo>();

export function getConnectedClients(): MqttClientInfo[] {
  return Array.from(connectedClients.values());
}

export function createBroker() {
  const broker = new Aedes();

  // Authenticate MQTT clients using the same user database
  broker.authenticate = (_client, username, password, callback) => {
    if (!username || !password) {
      console.warn(`[MQTT] Connection rejected: missing credentials for client ${_client.id}`);
      const error = Object.assign(new Error('Username and password required'), {
        returnCode: 4 as const,
      });
      callback(error, false);
      return;
    }

    const passwordStr = password.toString();
    const isValid = verifyMqttCredentials(username, passwordStr);

    if (isValid) {
      (_client as any).username = username;
      callback(null, true);
    } else {
      console.warn(`[MQTT] Connection rejected: invalid credentials for client ${_client.id} (user: ${username})`);
      const error = Object.assign(new Error('Invalid credentials'), {
        returnCode: 4 as const,
      });
      callback(error, false);
    }
  };

  // Track client connections
  broker.on('client', (client) => {
    const clientId = client.id;
    const username = (client as any).username || 'unknown';
    connectedClients.set(clientId, {
      id: clientId,
      username,
      connected_at: new Date(),
    });
    console.log(`[MQTT] Client connected: ${clientId} (user: ${username})`);
  });

  // Track client disconnections
  broker.on('clientDisconnect', (client) => {
    const clientId = client.id;
    connectedClients.delete(clientId);
    console.log(`[MQTT] Client disconnected: ${clientId}`);
  });

  // Log published messages (skip $SYS topics)
  broker.on('publish', (_packet, client) => {
    if (client && _packet.topic && !_packet.topic.startsWith('$SYS')) {
      console.log(
        `[MQTT] Message published by ${client.id} to topic: ${_packet.topic}`
      );
    }
  });

  // TCP server for native MQTT connections
  const tcpServer = net.createServer(broker.handle);
  tcpServer.listen(1883, () => {
    console.log('[MQTT] TCP broker listening on port 1883');
  });

  // HTTP + WebSocket server for MQTT over WebSocket
  const httpServer = http.createServer();
  const wsServer = new WebSocketServer({ server: httpServer });

  wsServer.on('connection', (socket) => {
    const stream = createWebSocketStream(socket);
    broker.handle(stream as any);
  });

  httpServer.listen(8080, () => {
    console.log('[MQTT] WebSocket broker listening on port 8080');
  });

  return {
    broker,
    tcpServer,
    httpServer,
    getConnectedClients,
  };
}
