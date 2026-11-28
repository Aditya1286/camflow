import { NextFunction, Response, Router } from 'express';
import { z } from 'zod';
import { authenticate, type AuthenticatedRequest } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { sendSuccess } from '../../utils/response.js';
import { generateCopilotResponse } from './service.js';

const assistSchema = z.object({
  prompt: z.string().min(2).max(1000),
  projectId: z.string().optional(),
});

const router = Router();
router.use(authenticate);

router.post(
  '/assist',
  validate({ body: assistSchema }),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await generateCopilotResponse({
        userId: req.user!.id,
        prompt: req.body.prompt,
        projectId: req.body.projectId,
      });
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
