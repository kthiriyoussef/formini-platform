import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-side-bar',
  templateUrl: './side-bar.component.html',
  styleUrl: './side-bar.component.scss',
})
export class SideBarComponent {
  isCollapsed = false;
  activeItem = 'dashboard';

  admin = {
    name: 'aguil omar',
    role: 'Admin',
    email: 'omar@formini.com',
    initials: 'OE',
  };

  menuItems = [
    {
      id: 'statistique',
      icon: '📊',
      label: 'Statistiques',
      route: '#',
    },
    {
      id: 'evaluations',
      icon: '📝',
      label: 'Évaluations',
      route: '#',
      badge: '12',
    },
    {
      id: 'certifications',
      icon: '🎓',
      label: 'Certifications',
      route: '#',
    },
    {
      id: 'courses',
      icon: '📚',
      label: 'Cours',
      route: '#',
      badge: '4',
    },
    {
      id: 'session-planning',
      icon: '🗓️',
      label: 'Session Planning',
      route: '#',
    },
    {
      id: 'paiments',
      icon: '💰',
      label: 'Paiements',
      route: '#',
      badge: '3',
    },
    {
      id: 'forum',
      icon: '💬',
      label: 'Forum',
      route: '#',
      badge: '8',
    },
  ];

  constructor(private router: Router) {}

  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }

  navigateTo(route: string, itemId: string) {
    this.activeItem = itemId;
    this.router.navigate([route]);
  }

  logout() {
    this.router.navigate(['/login']);
  }
}
