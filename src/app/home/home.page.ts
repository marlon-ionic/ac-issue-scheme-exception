import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonAvatar } from '@ionic/angular/standalone';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonAvatar],
})
export class HomePage {
  // Expose authService publicly so the template can bind directly to its signals
  protected readonly authService = inject(AuthService);

  async login(): Promise<void> {
    try {
      console.log('login: attempting to call');
      await this.authService.login();
      console.log('login: completed'); // The service signal updates automatically now!
    } catch (e) {
      console.log('login (error):', e);
    }
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
    } catch (e) {
      console.log('logout (error):', e);
    }
  }
}
