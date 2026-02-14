import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CourseService } from '../../services/course.service';
import { Course } from '../../course/modules/course.model';
import { Level } from '../../course/modules/level.enum';

@Component({
  selector: 'app-learner-course-list',
  templateUrl: './learner-course-list.component.html',
  styleUrls: ['./learner-course-list.component.scss']
})
export class LearnerCourseListComponent implements OnInit {
    user = {
    firstName: 'Omar',
    lastName: 'Aguil',
    role: 'Trainer',
    avatarUrl: 'images/avatar.jpg',
  };
  // Data
  allCourses: Course[] = [];
  displayedCourses: Course[] = [];
  featuredCourses: Course[] = [];
  recommendedCourses: Course[] = [];
  newArrivals: Course[] = [];

  // UI State
  loading: boolean = true;
  error: string | null = null;
  viewMode: 'grid' | 'list' = 'grid';
  
  // Filters
  searchQuery: string = '';
  selectedLevel: Level | 'all' = 'all';
  selectedCategory: string = 'all';
  priceRange: [number, number] = [0, 1000];
  maxPrice: number = 1000;
  sortBy: 'popular' | 'newest' | 'price-low' | 'price-high' | 'rating' = 'popular';
  
  // Categories (mock - replace with actual categories from backend)
  categories: string[] = ['Development', 'Business', 'Design', 'Marketing', 'IT & Software', 'Personal Development'];
  
  // Levels
  levels = Object.values(Level);

  // Animation states
  hoveredCourseId: number | null = null;
  
  // Pagination
  currentPage: number = 1;
  itemsPerPage: number = 9;
  totalPages: number = 1;

  constructor(
    private router: Router,
    private courseService: CourseService
  ) {}

  ngOnInit(): void {
    this.loadCourses();
    this.loadFeaturedCourses();
    this.loadRecommendedCourses();
  }

  loadCourses(): void {
    this.loading = true;
    this.error = null;
    
    this.courseService.getAllCourses().subscribe({
      next: (courses) => {
        this.allCourses = courses;
        this.applyFilters();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load courses. Please try again.';
        this.loading = false;
        console.error('Error loading courses:', err);
      }
    });
  }

  loadFeaturedCourses(): void {
    this.courseService.getFeaturedCourses(3).subscribe({
      next: (courses) => {
        this.featuredCourses = courses;
      },
      error: (err) => console.error('Error loading featured courses:', err)
    });
  }

  loadRecommendedCourses(): void {
    // For demo, get random courses
    this.courseService.getRecommendedCourses('user123', 4).subscribe({
      next: (courses) => {
        this.recommendedCourses = courses;
      },
      error: (err) => console.error('Error loading recommended courses:', err)
    });

    this.courseService.getNewArrivals(4).subscribe({
      next: (courses) => {
        this.newArrivals = courses;
      },
      error: (err) => console.error('Error loading new arrivals:', err)
    });
  }

  applyFilters(): void {
    let filtered = [...this.allCourses];

    // Apply search
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(course => 
        course.title.toLowerCase().includes(query) ||
        course.description.toLowerCase().includes(query)
      );
    }

    // Apply level filter
    if (this.selectedLevel !== 'all') {
      filtered = filtered.filter(course => course.level === this.selectedLevel);
    }

    // Apply category filter (if implemented)
    if (this.selectedCategory !== 'all') {
      // filtered = filtered.filter(course => course.category === this.selectedCategory);
    }

    // Apply price filter
    filtered = filtered.filter(course => 
      course.price >= this.priceRange[0] && course.price <= this.priceRange[1]
    );

    // Apply sorting
    filtered.sort((a, b) => {
      switch (this.sortBy) {
        case 'popular':
          return (b.enrolledStudents || 0) - (a.enrolledStudents || 0);
        case 'newest':
          return b.id - a.id;
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        default:
          return 0;
      }
    });

    // Update pagination
    this.totalPages = Math.ceil(filtered.length / this.itemsPerPage);
    this.currentPage = 1;
    
    // Apply pagination
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    this.displayedCourses = filtered.slice(startIndex, startIndex + this.itemsPerPage);
  }

  onSearch(): void {
    this.applyFilters();
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  onSortChange(): void {
    this.applyFilters();
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedLevel = 'all';
    this.selectedCategory = 'all';
    this.priceRange = [0, this.maxPrice];
    this.sortBy = 'popular';
    this.applyFilters();
  }

  changePage(page: number): void {
    this.currentPage = page;
    const startIndex = (page - 1) * this.itemsPerPage;
    let filtered = this.getFilteredCourses();
    this.displayedCourses = filtered.slice(startIndex, startIndex + this.itemsPerPage);
    
    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  getFilteredCourses(): Course[] {
    let filtered = [...this.allCourses];

    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(course => 
        course.title.toLowerCase().includes(query) ||
        course.description.toLowerCase().includes(query)
      );
    }

    if (this.selectedLevel !== 'all') {
      filtered = filtered.filter(course => course.level === this.selectedLevel);
    }

    filtered = filtered.filter(course => 
      course.price >= this.priceRange[0] && course.price <= this.priceRange[1]
    );

    return filtered;
  }

  viewCourseDetails(courseId: number): void {
    // Navigate to the detail page with the course ID
    this.router.navigate(['/learner_course/detail', courseId]);
  }

  enrollInCourse(courseId: number, event: Event): void {
  event.stopPropagation();
  this.courseService.enrollInCourse(courseId, 'user123').subscribe({
    next: (success) => {
      if (success) {
        // Silently enroll and navigate to the course detail
        this.router.navigate(['/learner_enrollment/list', courseId]);
      }
    },
    error: (err) => {
      // You might want to show an error message here, or just log it
      console.error('Enrollment failed:', err);
      // Optionally show a user-friendly error
      // this.errorMessage = 'Failed to enroll. Please try again.';
    }
  });
}

  getLevelColor(level: Level): string {
    switch (level) {
      case Level.BEGINNER: return 'beginner';
      case Level.INTERMEDIATE: return 'intermediate';
      case Level.ADVANCED: return 'advanced';
      case Level.EXPERT: return 'expert';
      default: return '';
    }
  }

  formatPrice(price: number): string {
    if (price === 0) return 'Free';
    return `$${price.toFixed(2)}`;
  }

  getStarRating(rating: number = 0): number[] {
    return [1, 2, 3, 4, 5].map(star => star <= Math.round(rating) ? 1 : 0);
  }

  getPlaceholderImage(index: number): string {
    const images = [
      'https://picsum.photos/300/200?random=1',
      'https://picsum.photos/300/200?random=2',
      'https://picsum.photos/300/200?random=3'
    ];
    return images[index % images.length];
  }

  onPriceRangeChange(): void {
    this.applyFilters();
  }

  toggleViewMode(mode: 'grid' | 'list'): void {
    this.viewMode = mode;
  }
}