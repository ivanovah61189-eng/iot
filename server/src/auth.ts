import { Router, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  createUser,
  findUserByUsername,
  findUserById,
  getAllUsers,
  deleteUser,
  regenerateSecretCode,
} from './db';
import type { AuthRequest, JwtPayload } from './types';

export const JWT_SECRET = process.env.JWT_SECRET || 'mqtt-control-center-secret-key-change-in-production';
const SALT_ROUNDS = 10;

export const authRouter = Router();

// POST /register
authRouter.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || typeof username !== 'string' || username.trim().length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters long' });
      return;
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long' });
      return;
    }

    const existingUser = findUserByUsername(username.trim());
    if (existingUser) {
      res.status(409).json({ error: 'Username already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = createUser(username.trim(), passwordHash);

    const token = jwt.sign(
      { id: user.id, username: user.username } satisfies JwtPayload,
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        secret_code: user.secret_code,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /login
authRouter.post('/login', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required' });
      return;
    }

    const user = findUserByUsername(username);
    if (!user) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, username: user.username } satisfies JwtPayload,
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        secret_code: user.secret_code,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Middleware to verify JWT and attach user to request
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Access denied. No token provided.' });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// GET /me (protected)
authRouter.get('/me', authMiddleware, (req: AuthRequest, res: Response): void => {
  const user = findUserById(req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({
    user: {
      id: user.id,
      username: user.username,
      secret_code: user.secret_code,
      created_at: user.created_at,
    },
  });
});

// GET /users (protected) - List all users
authRouter.get('/users', authMiddleware, (req: AuthRequest, res: Response): void => {
  const users = getAllUsers();
  const safeUsers = users.map((u) => ({
    id: u.id,
    username: u.username,
    secret_code: u.secret_code,
    created_at: u.created_at,
  }));
  res.json(safeUsers);
});

// POST /users (protected) - Create a user directly from dashboard
authRouter.post('/users', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || typeof username !== 'string' || username.trim().length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters long' });
      return;
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long' });
      return;
    }

    const existingUser = findUserByUsername(username.trim());
    if (existingUser) {
      res.status(409).json({ error: 'Username already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = createUser(username.trim(), passwordHash);

    res.status(201).json({
      user: {
        id: user.id,
        username: user.username,
        secret_code: user.secret_code,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /users/:id (protected) - Delete a user
authRouter.delete('/users/:id', authMiddleware, (req: AuthRequest, res: Response): void => {
  const idToDelete = parseInt(req.params.id as string, 10);
  if (isNaN(idToDelete)) {
    res.status(400).json({ error: 'Invalid user ID' });
    return;
  }

  if (req.user && req.user.id === idToDelete) {
    res.status(400).json({ error: 'You cannot delete your own account' });
    return;
  }

  const deleted = deleteUser(idToDelete);
  if (deleted) {
    res.json({ message: 'User deleted successfully' });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// POST /users/:id/regenerate (protected) - Regenerate secret code
authRouter.post('/users/:id/regenerate', authMiddleware, (req: AuthRequest, res: Response): void => {
  const idToRegen = parseInt(req.params.id as string, 10);
  if (isNaN(idToRegen)) {
    res.status(400).json({ error: 'Invalid user ID' });
    return;
  }

  const newSecret = regenerateSecretCode(idToRegen);
  if (newSecret) {
    res.json({ secret_code: newSecret });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Verify credentials for MQTT broker authentication using Secret Code
export function verifyMqttCredentials(username: string, secretCode: string): boolean {
  const user = findUserByUsername(username);
  if (!user) {
    return false;
  }
  return user.secret_code === secretCode;
}
