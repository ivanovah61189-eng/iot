import { Request } from 'express';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  secret_code: string;
  created_at: string;
}

export interface JwtPayload {
  id: number;
  username: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface MqttClientInfo {
  id: string;
  username: string;
  connected_at: Date;
}
