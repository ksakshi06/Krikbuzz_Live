import { Router } from 'express';
import {
  handleGetMatch,
  handleGetMatchBalls,
  handleListMatches,
} from '../controllers/matchController.js';
import { handleAskMatch } from '../controllers/aiController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', handleListMatches);
router.get('/:matchId', handleGetMatch);
router.get('/:matchId/balls', handleGetMatchBalls);
router.post('/:matchId/ask', authenticate, handleAskMatch);

export default router;
