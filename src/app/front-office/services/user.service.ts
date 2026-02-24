import { Injectable } from '@angular/core';
import { KeycloakService } from './keycloak.service';
import { jwtDecode } from 'jwt-decode';
import { User } from '../../user';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private readonly STORAGE_KEY = 'currentUser';

  constructor(private keycloakService: KeycloakService) {}

  /**
   * Load user info from Keycloak token and save in sessionStorage
   */
  async loadUser(): Promise<User | undefined> {
    const token = this.keycloakService.getToken();
    if (!token) return undefined;

    // Decode JWT payload
    const decoded: any = jwtDecode(token);

    // Extract custom roles only
    const roles: string[] = decoded.roles?.filter((r: string) =>
      !r.startsWith('default-') && r !== 'offline_access' && r !== 'uma_authorization'
    ) || [];

    const user: User = {
      id: decoded.sub,
      username: decoded.preferred_username || decoded.username || '',
      email: decoded.email || '',
      fullName: decoded.name || `${decoded.given_name || ''} ${decoded.family_name || ''}`.trim(),
      roles: roles
    };

    // Save to sessionStorage
    sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));

    return user;
  }

  /**
   * Get user from sessionStorage
   */
  getUser(): User | null {
    const data = sessionStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) as User : null;
  }

  /**
   * Clear user data from sessionStorage
   */
  clearUser(): void {
    sessionStorage.removeItem(this.STORAGE_KEY);
  }

  /**
   * Check if current user has a specific role
   */
  hasRole(role: string): boolean {
    const user = this.getUser();
    return user ? user.roles.includes(role) : false;
  }
}