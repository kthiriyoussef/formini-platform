import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss'
})
export class AboutComponent {
     // Statistiques de l'entreprise
  stats = [
    { number: '10+', label: 'Années d\'expertise', icon: '📅' },
    { number: '50,000+', label: 'Apprenants certifiés', icon: '🎓' },
    { number: '500+', label: 'Entreprises partenaires', icon: '🤝' },
    { number: '100+', label: 'Experts formateurs', icon: '👨‍🏫' }
  ];

  // Valeurs de l'entreprise
  values = [
    {
      icon: '🌟',
      title: 'Excellence',
      description: 'Nous visons l\'excellence dans chaque certification et programme de formation que nous proposons.'
    },
    {
      icon: '🤝',
      title: 'Intégrité',
      description: 'Nous agissons avec transparence et honnêteté dans toutes nos interactions avec nos apprenants et partenaires.'
    },
    {
      icon: '💡',
      title: 'Innovation',
      description: 'Nous innovons constamment pour offrir des programmes de certification adaptés aux besoins du marché.'
    },
    {
      icon: '🌍',
      title: 'Accessibilité',
      description: 'Nous rendons l\'éducation de qualité accessible à tous, partout dans le monde.'
    }
  ];

  // Timeline - Histoire de l'entreprise
  timeline = [
    {
      year: '2014',
      title: 'Fondation de Formini',
      description: 'Création de Formini avec la mission de démocratiser l\'accès aux certifications professionnelles.',
      icon: '🚀'
    },
    {
      year: '2016',
      title: 'Premier partenariat majeur',
      description: 'Signature du premier partenariat avec une grande entreprise technologique.',
      icon: '🤝'
    },
    {
      year: '2018',
      title: 'Lancement de la plateforme',
      description: 'Déploiement de notre plateforme d\'apprentissage en ligne innovante.',
      icon: '💻'
    },
    {
      year: '2020',
      title: '50,000 apprenants',
      description: 'Atteinte du cap des 50,000 apprenants certifiés à travers le monde.',
      icon: '🎯'
    },
    {
      year: '2022',
      title: 'Expansion internationale',
      description: 'Ouverture de bureaux en Europe et en Amérique du Nord.',
      icon: '🌍'
    },
    {
      year: '2024',
      title: 'Leader du marché',
      description: 'Reconnu comme leader des certifications professionnelles en Afrique.',
      icon: '🏆'
    }
  ];

  // Équipe - avec initiales pré-calculées
  team = [
    {
      name: 'Omar Aguil',
      role: 'Fondateur & CEO',
      bio: 'Ancien directeur technique avec 15 ans d\'expérience dans l\'éducation technologique.',
      image: 'assets/images/team/omar.jpg',
      initials: 'OA',
      linkedin: '#',
      twitter: '#'
    },
    {
      name: 'Sarra Ben Ali',
      role: 'Directrice Pédagogique',
      bio: 'Docteure en sciences de l\'éducation, passionnée par l\'innovation pédagogique.',
      image: 'assets/images/team/sarra.jpg',
      initials: 'SB',
      linkedin: '#',
      twitter: '#'
    },
    {
      name: 'Mehdi Trabelsi',
      role: 'CTO',
      bio: 'Expert en architecture cloud et intelligence artificielle.',
      image: 'assets/images/team/mehdi.jpg',
      initials: 'MT',
      linkedin: '#',
      twitter: '#'
    },
    {
      name: 'Nour Ben Mahmoud',
      role: 'Directrice des Partenariats',
      bio: 'Développe les relations avec les entreprises et institutions académiques.',
      image: 'assets/images/team/nour.jpg',
      initials: 'NB',
      linkedin: '#',
      twitter: '#'
    }
  ];

  // Témoignages
  testimonials = [
    {
      name: 'Ahmed Karim',
      role: 'CTO, Sofrecom Tunisie',
      content: 'Formini a transformé notre approche de la formation interne. Leurs certifications sont reconnues et appréciées par nos équipes.',
      avatar: 'assets/images/testimonials/ahmed.jpg',
      initial: 'A',
      rating: 5
    },
    {
      name: 'Leila Mansour',
      role: 'Directrice RH, Vermeg',
      content: 'La qualité des programmes et le professionnalisme des formateurs font de Formini un partenaire de confiance pour nos collaborateurs.',
      avatar: 'assets/images/testimonials/leila.jpg',
      initial: 'L',
      rating: 5
    },
    {
      name: 'Mohamed Ali Ben Salem',
      role: 'Développeur certifié',
      content: 'Grâce à Formini, j\'ai obtenu ma certification AWS et décroché un poste de Cloud Architect chez EY.',
      avatar: 'assets/images/testimonials/mohamed.jpg',
      initial: 'M',
      rating: 5
    }
  ];

  // Certifications et accréditations
  accreditations = [
    { name: 'ISO 9001', icon: '✅' },
    { name: 'Qualiopi', icon: '🎯' },
    { name: 'Datadock', icon: '📊' },
    { name: 'OPQF', icon: '📜' }
  ];

  getStars(rating: number): number[] {
    return Array(rating).fill(1);
  }
}
