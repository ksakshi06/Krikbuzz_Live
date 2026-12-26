import { Router } from 'express';
import {
  handleGetMatch,
  handleGetMatchBalls,
  handleListMatches,
} from '../controllers/matchController.js';

const router = Router();

router.get('/', handleListMatches);
router.get('/:matchId', handleGetMatch);
router.get('/:matchId/balls', handleGetMatchBalls);

export default router;
