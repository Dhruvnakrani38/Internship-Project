import express from 'express';
import { registerUser, authUser, getUserProfile, forgotPassword } from '../controllers/authController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/signup', registerUser);
router.post('/login', authUser);
router.post('/forgot-password', forgotPassword);
router.get('/profile', protect, getUserProfile);

export default router;
