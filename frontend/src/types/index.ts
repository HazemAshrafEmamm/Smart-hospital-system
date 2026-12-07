export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  role: string;
  fullName: string;
  email: string;
  userId: number;
}
