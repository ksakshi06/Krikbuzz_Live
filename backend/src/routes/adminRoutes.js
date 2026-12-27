import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { isDemoSimulatorRunning } from '../services/demoSimulatorService.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/status', (req, res) => {
  res.status(200).json({
    status: 'ok',
    role: req.user.role,
    simulatorRunning: isDemoSimulatorRunning(),
  });
});

export default router;
