import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {

  showSessionDropdown = false;
  user = {
    firstName: 'Omar',
    lastName: 'Aguil',
    role: 'Trainer',
    avatarUrl: 'images/avatar.jpg',
  };
  

  constructor(private router: Router) {}

  isSessionRouteActive(): boolean {
    const url = this.router.url;
    return url.includes('/sessions') || 
           url.includes('/planning')  
           
  }

  handleAvatarError(event: any): void {
    event.target.style.display = 'none';
    // Le fallback se fera via CSS
  }
}
