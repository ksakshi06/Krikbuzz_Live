import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  handleGetChatHistory,
  handleSendChatMessage,
} from '../controllers/chatController.js';

const router = Router();

router.get('/:matchId', handleGetChatHistory);
router.post('/:matchId', authenticate, handleSendChatMessage);

export default router;
