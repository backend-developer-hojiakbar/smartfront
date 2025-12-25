import { UserSession, Organization } from '../types';

interface LoginCredentials {
  username: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  session?: UserSession;
  user?: {
    id: string;
    name: string;
    role: string;
    enabled_modules?: string[];
  };
  organization?: {
    id: string;
    name: string;
    regionId: string;
    districtId: string;
    type: string;
    enabled_modules?: string[];
    login: string;
    center: {
      id: number;
      lat: number;
      lng: number;
    };
    created_at: string;
    region: string;
    district: string;
  };
  error?: string;
  token?: string;
}

class AuthService {
  private baseUrl: string = 'http://127.0.0.1:8000/api';
  
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      // Map frontend field names to backend field names
      const loginData = {
        login: credentials.username,
        password: credentials.password,
      };
      
      const response = await fetch(`${this.baseUrl}/auth/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.token) {
          // Store the token in localStorage
          this.setToken(data.token);
        }
        
        // Store organization ID in localStorage if available
        if (data.organization && data.organization.id) {
          localStorage.setItem('organizationId', data.organization.id);
        } else if (data.user && data.user.organizationId) {
          localStorage.setItem('organizationId', data.user.organizationId);
        }
        
        return {
          success: true,
          session: data.session,
          user: data.user,
          organization: data.organization,
          token: data.token,
        };
      } else {
        const errorData = await response.json();
        return {
          success: false,
          error: errorData.message || 'Login failed',
        };
      }
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: 'Network error or server unavailable',
      };
    }
  }

  async validateToken(token: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/auth/validate/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        
        // If token is valid and organization ID is provided, store it
        if (data.valid === true && data.organization_id) {
          localStorage.setItem('organizationId', data.organization_id);
        }
        
        return data.valid === true;
      }
      return false;
    } catch (error) {
      console.error('Token validation error:', error);
      return false;
    }
  }

  // Store token in localStorage
  setToken(token: string): void {
    localStorage.setItem('authToken', token);
  }

  // Get token from localStorage
  getToken(): string | null {
    return localStorage.getItem('authToken');
  }

  // Remove token from localStorage
  removeToken(): void {
    localStorage.removeItem('authToken');
  }
}

export const authService = new AuthService();