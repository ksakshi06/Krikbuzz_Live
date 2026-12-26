import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';
import { parseSinceParam } from '../src/services/matchService.js';
import {
  broadcastBall,
  closeWebSocketServer,
  deliverBallOnce,
  initWebSocketServer,
} from '../src/services/websocketService.js';

describe('parseSinceParam', () => {
  it('defaults to 0 when omitted or empty', () => {
    assert.equal(parseSinceParam(undefined), 0);
    assert.equal(parseSinceParam(null), 0);
    assert.equal(parseSinceParam(''), 0);
  });

  it('parses valid non-negative integers', () => {
    assert.equal(parseSinceParam('0'), 0);
    assert.equal(parseSinceParam('42'), 42);
    assert.equal(parseSinceParam(7), 7);
  });

  it('rejects negative or non-integer values', () => {
    assert.throws(() => parseSinceParam('-1'));
    assert.throws(() => parseSinceParam('abc'));
    assert.throws(() => parseSinceParam('1.5'));
  });
});

describe('deliverBallOnce', () => {
  it('prevents duplicate delivery for the same or older sequenceId', () => {
    const sent = [];
    const mockWs = {
      readyState: WebSocket.OPEN,
      lastSentSequence: 2,
      send: (msg) => sent.push(JSON.parse(msg)),
    };

    assert.equal(deliverBallOnce(mockWs, 'demo', { sequenceId: 1 }), false);
    assert.equal(deliverBallOnce(mockWs, 'demo', { sequenceId: 2 }), false);
    assert.equal(deliverBallOnce(mockWs, 'demo', { sequenceId: 3 }), true);
    assert.equal(deliverBallOnce(mockWs, 'demo', { sequenceId: 3 }), false);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].sequenceId, 3);
    assert.equal(mockWs.lastSentSequence, 3);
  });
});

describe('WebSocket replay and live broadcast', () => {
  it('replays missed balls since=1 and broadcasts seq=4 exactly once', async () => {
    const sampleBalls = [
      { sequenceId: 1, runs: 0 },
      { sequenceId: 2, runs: 4 },
      { sequenceId: 3, runs: 1 },
    ];

    const server = http.createServer();
    initWebSocketServer(server, {
      getBallsSince: async (_matchId, since) =>
        sampleBalls.filter((b) => b.sequenceId > since),
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    const received = [];
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo&since=1`);

    await new Promise((resolve, reject) => {
      ws.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        received.push(msg);
        if (msg.type === 'replay_complete') {
          resolve();
        }
      });
      ws.on('error', reject);
    });

    const replayedSeqs = received
      .filter((m) => m.type === 'ball_event')
      .map((m) => m.sequenceId);
    assert.deepEqual(replayedSeqs, [2, 3]);

    // Broadcast a new delivery (seq 4) twice and confirm client receives it once
    broadcastBall('demo', { sequenceId: 4, runs: 6 });
    broadcastBall('demo', { sequenceId: 4, runs: 6 });

    await new Promise((resolve) => setTimeout(resolve, 100));

    const allSeqs = received
      .filter((m) => m.type === 'ball_event')
      .map((m) => m.sequenceId);
    assert.deepEqual(allSeqs, [2, 3, 4]);

    ws.close();
    await closeWebSocketServer();
    await new Promise((resolve) => server.close(resolve));
  });
});
