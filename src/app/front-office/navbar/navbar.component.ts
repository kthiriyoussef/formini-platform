import { Component } from '@angular/core';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  user = {
    firstName: 'Omar',
    lastName: 'Aguil',
    role: 'Trainer',
    avatarUrl: 'images/avatar.jpg',
  };
}
