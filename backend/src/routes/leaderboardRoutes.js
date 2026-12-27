import { Router } from 'express';
import { handleGetLeaderboard } from '../controllers/predictionController.js';

const router = Router();

router.get('/:matchId', handleGetLeaderboard);

export default router;
