import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  handleGetMatchPredictions,
  handleGetMyPredictions,
  handleSubmitPrediction,
} from '../controllers/predictionController.js';

const router = Router();

router.post('/', authenticate, handleSubmitPrediction);
router.get('/:matchId/me', authenticate, handleGetMyPredictions);
router.get('/:matchId', handleGetMatchPredictions);

export default router;
