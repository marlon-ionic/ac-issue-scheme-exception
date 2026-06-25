import { Component, inject, OnInit } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton } from '@ionic/angular/standalone';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton],
})
export class HomePage implements OnInit {
  private readonly authService = inject(AuthService);
  constructor() {}

    authenticated = false;

  async ngOnInit() {
    await this.checkAuthentication();
  }

  async login(): Promise<void> {
    try {
      console.log('login: attempting to call');
      await this.authService.login();
      await this.checkAuthentication();
      console.log('login: completed');
    } catch (e) {
      console.log('login (error):', e);
    }
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.checkAuthentication();
  }

  private async checkAuthentication(): Promise<void> {
    this.authenticated = await this.authService.isAuthenticated();
  }
}
