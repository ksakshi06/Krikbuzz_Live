import ChatMessage from '../models/ChatMessage.js';
import User from '../models/User.js';
import Match from '../models/Match.js';
import { moderateMessage, sanitizeMessage } from '../services/moderationService.js';
import { checkChatRateLimit } from '../services/rateLimitService.js';
import { broadcastMatchEvent } from '../services/websocketService.js';

const MAX_MESSAGE_LENGTH = 500;
const HISTORY_LIMIT = 50;

export async function handleGetChatHistory(req, res, next) {
  try {
    const { matchId } = req.params;
    const rawLimit = Number(req.query.limit || HISTORY_LIMIT);
    const limit = Number.isInteger(rawLimit)
      ? Math.min(100, Math.max(1, rawLimit))
      : HISTORY_LIMIT;

    const docs = await ChatMessage.find({
      matchId,
      moderationStatus: 'approved',
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const messages = docs.reverse().map((m) => ({
      messageId: m.messageId,
      userId: m.userId.toString(),
      displayName: m.displayName,
      matchId: m.matchId,
      text: m.text,
      moderationStatus: m.moderationStatus,
      createdAt: m.createdAt,
    }));

    return res.status(200).json({ matchId, count: messages.length, messages });
  } catch (err) {
    return next(err);
  }
}

export async function handleSendChatMessage(req, res, next) {
  try {
    const { matchId } = req.params;
    // Derive user identity strictly from JWT, never from req.body
    const userId = req.user.id;

    const match = await Match.exists({ matchId });
    if (!match) {
      return res.status(404).json({ error: `Match not found: ${matchId}` });
    }

    // Rate limit check (5 messages per 10 seconds per user, survives reconnects)
    const rate = checkChatRateLimit(userId);
    if (!rate.allowed) {
      res.set('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
      return res.status(429).json({
        error: `Rate limit exceeded. Please wait ${Math.ceil(rate.retryAfterMs / 1000)}s before sending another message.`,
        retryAfterMs: rate.retryAfterMs,
      });
    }

    const cleanedText = sanitizeMessage(req.body?.text);
    if (!cleanedText) {
      return res.status(400).json({ error: 'Message text cannot be empty' });
    }
    if (cleanedText.length > MAX_MESSAGE_LENGTH) {
      return res
        .status(400)
        .json({ error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer` });
    }

    const moderation = await moderateMessage(cleanedText);
    if (!moderation.allowed) {
      // Never store rejected content as an accepted message and never broadcast it to the chat feed
      return res.status(422).json({
        error: moderation.reason || 'Message rejected by moderation',
        moderationStatus: 'rejected',
      });
    }

    const user = await User.findById(userId).select('name').lean();
    const displayName = user?.name || 'Fan';

    const doc = await ChatMessage.create({
      userId,
      displayName,
      matchId,
      text: cleanedText,
      moderationStatus: 'approved',
    });

    const message = {
      messageId: doc.messageId,
      userId: doc.userId.toString(),
      displayName: doc.displayName,
      matchId: doc.matchId,
      text: doc.text,
      moderationStatus: doc.moderationStatus,
      createdAt: doc.createdAt,
    };

    // Broadcast non-blockingly to clients subscribed to this matchId only
    broadcastMatchEvent(matchId, 'chat_message', message);

    return res.status(201).json({ message });
  } catch (err) {
    return next(err);
  }
}
