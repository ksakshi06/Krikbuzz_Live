import { WebSocketServer, WebSocket } from 'ws';
import { getBallsSince, parseSinceParam } from './matchService.js';

let wss = null;
// Map<matchId, Set<WebSocket>>
const subscriptions = new Map();

function addSubscriber(matchId, ws) {
  if (!subscriptions.has(matchId)) {
    subscriptions.set(matchId, new Set());
  }
  subscriptions.get(matchId).add(ws);
}

function removeSubscriber(matchId, ws) {
  const clients = subscriptions.get(matchId);
  if (!clients) return;
  clients.delete(ws);
  if (clients.size === 0) {
    subscriptions.delete(matchId);
  }
}

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

/**
 * Send a ball event to a single client if it hasn't already received that sequenceId.
 * Guarantees each delivery is sent at most once per connection.
 */
export function deliverBallOnce(ws, matchId, ballEvent) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return false;
  const seq = ballEvent.sequenceId;
  if (typeof ws.lastSentSequence === 'number' && seq <= ws.lastSentSequence) {
    return false;
  }

  sendJson(ws, {
    type: 'ball_event',
    matchId,
    sequenceId: seq,
    data: ballEvent,
  });
  ws.lastSentSequence = seq;
  return true;
}

/**
 * Broadcast a persisted ball event to all clients subscribed to the match.
 * Non-blocking: does not await any AI commentary generation.
 */
export function broadcastBall(matchId, ballEvent) {
  const clients = subscriptions.get(matchId);
  if (!clients || clients.size === 0) return 0;

  let sentCount = 0;
  for (const ws of clients) {
    if (deliverBallOnce(ws, matchId, ballEvent)) {
      sentCount += 1;
    }
  }
  return sentCount;
}

/**
 * Broadcast non-ball match events (prediction_submitted, prediction_locked,
 * over_scored, leaderboard_updated) to all clients subscribed to the match.
 */
export function broadcastMatchEvent(matchId, type, data = {}) {
  const clients = subscriptions.get(matchId);
  if (!clients || clients.size === 0) return 0;

  const payload = JSON.stringify({
    type,
    matchId,
    timestamp: Date.now(),
    data,
  });

  let sentCount = 0;
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
      sentCount += 1;
    }
  }
  return sentCount;
}

export function initWebSocketServer(httpServer, options = {}) {
  if (wss) {
    return wss;
  }

  const fetchMissedBalls = options.getBallsSince || getBallsSince;

  wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
  });

  wss.on('connection', async (ws, req) => {
    let url;
    try {
      url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    } catch {
      ws.close(1008, 'Invalid request URL');
      return;
    }

    const matchId = (url.searchParams.get('matchId') || '').trim();
    if (!matchId) {
      sendJson(ws, {
        type: 'error',
        error: 'Query parameter "matchId" is required',
      });
      ws.close(1008, 'matchId is required');
      return;
    }

    let since = 0;
    try {
      since = parseSinceParam(url.searchParams.get('since'));
    } catch (err) {
      sendJson(ws, { type: 'error', error: err.message });
      ws.close(1008, 'Invalid since parameter');
      return;
    }

    ws.matchId = matchId;
    ws.lastSentSequence = since;
    addSubscriber(matchId, ws);

    console.log(`[WS] Client subscribed to match="${matchId}" since=${since}`);

    sendJson(ws, {
      type: 'connected',
      matchId,
      since,
    });

    // Replay missed deliveries after reconnection
    try {
      const missedBalls = await fetchMissedBalls(matchId, since);
      for (const ball of missedBalls) {
        deliverBallOnce(ws, matchId, ball);
      }
      sendJson(ws, {
        type: 'replay_complete',
        matchId,
        since,
        replayedCount: missedBalls.length,
        lastSequence: ws.lastSentSequence,
      });
    } catch (err) {
      console.error(`[WS] Failed to replay balls for match="${matchId}": ${err.message}`);
      sendJson(ws, {
        type: 'error',
        error: 'Failed to replay missed deliveries',
      });
    }

    ws.on('message', (raw) => {
      try {
        const message = JSON.parse(raw.toString());
        if (message?.type === 'ping') {
          sendJson(ws, { type: 'pong', timestamp: Date.now() });
        } else {
          sendJson(ws, {
            type: 'error',
            error: `Unsupported message type: ${String(message?.type || 'unknown')}`,
          });
        }
      } catch {
        sendJson(ws, {
          type: 'error',
          error: 'Malformed JSON message',
        });
      }
    });

    ws.on('close', () => {
      removeSubscriber(matchId, ws);
      console.log(`[WS] Client disconnected from match="${matchId}"`);
    });

    ws.on('error', (err) => {
      console.error(`[WS] Socket error on match="${matchId}": ${err.message}`);
      removeSubscriber(matchId, ws);
    });
  });

  console.log('[WS] Native WebSocket server initialized at path /ws');
  return wss;
}

export function closeWebSocketServer() {
  return new Promise((resolve) => {
    subscriptions.clear();
    if (!wss) {
      resolve();
      return;
    }
    const instance = wss;
    wss = null;
    instance.close(() => {
      console.log('[WS] WebSocket server closed');
      resolve();
    });
  });
}

export function getSubscriberCount(matchId) {
  return subscriptions.get(matchId)?.size || 0;
}
