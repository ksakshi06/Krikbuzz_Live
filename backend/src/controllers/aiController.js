import { answerMatchQuestion } from '../services/matchAssistantService.js';
import { checkChatRateLimit } from '../services/rateLimitService.js';

export async function handleAskMatch(req, res, next) {
  try {
    const { matchId } = req.params;
    const rate = checkChatRateLimit(`ask:${req.user.id}`);
    if (!rate.allowed) {
      res.set('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
      return res.status(429).json({
        error: `Please wait ${Math.ceil(rate.retryAfterMs / 1000)}s before asking another question.`,
      });
    }

    const result = await answerMatchQuestion(matchId, req.body?.question);
    return res.status(200).json({
      matchId,
      answer: result.answer,
      provider: result.provider,
    });
  } catch (err) {
    return next(err);
  }
}
