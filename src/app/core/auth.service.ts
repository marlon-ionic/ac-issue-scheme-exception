import { computed, Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { ProviderOptions, AuthConnect, AuthResult, Auth0Provider, TokenType } from '@ionic-enterprise/auth';
import { SessionService } from './session.service';
import { Auth0User } from '../models/auth0-user.interface';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private authOptions: ProviderOptions;
  private provider: Auth0Provider;

  // Private writable signal to hold the decoded user information
  private currentUserSignal = signal<Auth0User | null>(null);

  // Public read-only signal exposing the user profile to components/templates
  public currentUser = this.currentUserSignal.asReadonly();

  // Derived computed signal tracking your authentication status synchronously
  public isAuthenticated = computed(() => this.currentUser() !== null);

  constructor(private session: SessionService) {
    const isNative = Capacitor.isNativePlatform();
    this.provider = new Auth0Provider();
    this.authOptions = {
      audience: 'https://io.ionic.demo.ac',
      clientId: 'yLasZNUGkZ19DGEjTmAITBfGXzqbvd00',
      discoveryUrl: 'https://dev-2uspt-sz.us.auth0.com/.well-known/openid-configuration',
      logoutUrl: isNative ? 'io.ionic.acdemo://auth-action-complete' : 'http://localhost:8100/auth-action-complete',
      redirectUri: isNative ? 'io.ionic.acdemo://auth-action-complete' : 'http://localhost:8100/auth-action-complete',
      scope: 'openid profile email offline_access',
    };
  }

  async initialize(): Promise<void> {
    const isNative = Capacitor.isNativePlatform();
    await AuthConnect.setup({
      platform: isNative ? 'capacitor' : 'web',
      logLevel: 'DEBUG',
      ios: {
        webView: 'private',
      },
      web: {
        uiMode: 'popup',
        authFlow: 'PKCE',
      },
    });

    // Automatically check storage and populate your signals upon initialization completion
    await this.loadAuthState();
  }

  // Reads from persistent storage, validates the token, and updates the Signal state
  private async loadAuthState(): Promise<void> {
    try {
      const authResult = await this.getAuthResult();
      console.log('loadAuthState', authResult);
      if (authResult && await AuthConnect.isAccessTokenAvailable(authResult)) {
        // Use the proper decodeToken method to safely populate the signal state
        const user = await AuthConnect.decodeToken<Auth0User>(TokenType.id, authResult);
        console.log('user', user);
        this.currentUserSignal.set(user);
      } else {
        this.currentUserSignal.set(null);
      }
    } catch (error) {
      console.error('Error recovering auth state:', error);
      this.currentUserSignal.set(null);
    }
  }

  async login(): Promise<void> {
    const authResult = await AuthConnect.login(this.provider, this.authOptions);
    console.log('authResult', authResult);

    await this.saveAuthResult(authResult);

    // Decode and set the signal immediately upon successful login
    const user = await AuthConnect.decodeToken<Auth0User>(TokenType.id, authResult);
    this.currentUserSignal.set(user);
  }

  async logout(): Promise<void> {
    const authResult = await this.getAuthResult();
    if (authResult) {
      await AuthConnect.logout(this.provider, authResult);
    }
    await this.saveAuthResult(null);

    // Reset signals to unauthenticated state
    this.currentUserSignal.set(null);
  }

  private async getAuthResult(): Promise<AuthResult | null> {
    return this.session.getSession();
  }

  private async saveAuthResult(authResult: AuthResult | null): Promise<void> {
    if (authResult) {
      await this.session.setSession(authResult);
    } else {
      await this.session.clear();
    }
  }
}
