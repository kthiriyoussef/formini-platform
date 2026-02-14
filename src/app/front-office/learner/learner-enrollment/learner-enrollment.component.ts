import { Component, OnInit, OnDestroy, ViewChild, ElementRef, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CourseService } from '../../services/course.service';
import { Course } from '../../course/modules/course.model';
import { Chapter, ContentBlock, ChapterVideo } from '../../course/modules/chapter.model';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-learner-enrollment',
  templateUrl: './learner-enrollment.component.html',
  styleUrls: ['./learner-enrollment.component.scss']
})
export class LearnerEnrollmentComponent implements OnInit, OnDestroy {
  @ViewChild('videoPlayer') videoPlayer!: ElementRef;
  @ViewChild('contentContainer') contentContainer!: ElementRef;

  // User data
  user = {
    id: 'user123',
    firstName: 'Omar',
    lastName: 'Aguil',
    avatarUrl: 'images/avatar.jpg'
  };
///////////////////test////////////////////////////////

isEnrolled: boolean = true;
relatedCourses: Course[] = [];
//////////////////////////////////////////////////
  // Course data
  course: Course | null = null;
  chapters: Chapter[] = [];
  currentChapter: Chapter | null = null;
  currentContent: ContentBlock | null = null;
  
  // UI State
  loading: boolean = true;
  error: string | null = null;
  enrollmentStatus: 'pending' | 'processing' | 'success' | 'failed' = 'pending';
  paymentMethod: 'card' | 'paypal' | null = null;
  sidebarCollapsed: boolean = false;
  
  // Progress tracking
  progress: number = 0;
  timeSpent: number = 0; // in seconds
  timeSpentFormatted: string = '0m';
  completedChapters: Set<number> = new Set();
  completedLessons: Set<number> = new Set();
  currentChapterIndex: number = 0;
  currentContentIndex: number = 0;
  expandedChapters: Set<number> = new Set();
  
  // Video player
  currentVideo: ChapterVideo | null = null;
  videoUrl: any = null;
  videoProgress: number = 0;
  videoDuration: number = 0;
  lastVideoPosition: number = 0;
  
  // Timer
  private timerInterval: any;
  private startTime: Date = new Date();
  private destroy$ = new Subject<void>();
  private isBrowser: boolean;

  // Payment form
  paymentForm = {
    cardNumber: '',
    cardName: '',
    expiryDate: '',
    cvv: ''
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseService: CourseService,
    private sanitizer: DomSanitizer,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    const courseId = this.route.snapshot.params['courseId'];
    if (courseId) {
      this.loadCourse(+courseId);
      if (this.isBrowser) {
        this.startTimer();
      }
    } else {
      this.error = 'No course ID provided';
      this.loading = false;
    }
  }

  ngOnDestroy(): void {
    if (this.isBrowser) {
      this.stopTimer();
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCourse(id: number): void {
    this.loading = true;
    this.error = null;
    
    this.courseService.getCourseById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (course) => {
          this.course = course;
          this.chapters = course.chapters;
          if (this.chapters.length > 0) {
            this.currentChapter = this.chapters[0];
            this.loadSavedProgress(id);
          }
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Failed to load course. Please try again.';
          this.loading = false;
        }
      });
  }

  loadRelatedCourses(courseId: number): void {
    this.courseService.getSimilarCourses(courseId, 3)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (courses) => {
          this.relatedCourses = courses;
        },
        error: (err) => console.error('Error loading related courses:', err)
      });
  }

  checkEnrollment(courseId: number): void {
    this.courseService.isUserEnrolled(courseId, this.user.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (enrolled) => {
          this.isEnrolled = enrolled;
        }
      });
  }

  loadSavedProgress(courseId: number): void {
    if (!this.isBrowser) return;
    
    // Load saved progress from localStorage or service
    const savedProgress = localStorage.getItem(`course_${courseId}_progress`);
    if (savedProgress) {
      try {
        const progress = JSON.parse(savedProgress);
        this.completedLessons = new Set(progress.completedLessons || []);
        this.completedChapters = new Set(progress.completedChapters || []);
        this.timeSpent = progress.timeSpent || 0;
        this.progress = Math.round((this.completedChapters.size / this.chapters.length) * 100);
        this.formatTimeSpent();
      } catch (e) {
        console.error('Error parsing saved progress', e);
      }
    }
  }

  saveProgress(): void {
    if (!this.isBrowser || !this.course) return;
    
    const progress = {
      completedLessons: Array.from(this.completedLessons),
      completedChapters: Array.from(this.completedChapters),
      timeSpent: this.timeSpent,
      lastAccess: new Date().toISOString()
    };
    localStorage.setItem(`course_${this.course.id}_progress`, JSON.stringify(progress));
  }

  // Timer methods
  startTimer(): void {
    if (!this.isBrowser) return;
    
    this.startTime = new Date();
    this.timerInterval = setInterval(() => {
      this.timeSpent++;
      this.formatTimeSpent();
      this.saveProgress();
    }, 1000);
  }

  stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  formatTimeSpent(): void {
    const hours = Math.floor(this.timeSpent / 3600);
    const minutes = Math.floor((this.timeSpent % 3600) / 60);
    
    if (hours > 0) {
      this.timeSpentFormatted = `${hours}h ${minutes}m`;
    } else {
      this.timeSpentFormatted = `${minutes}m`;
    }
  }

  // Payment methods
  selectPaymentMethod(method: 'card' | 'paypal'): void {
    this.paymentMethod = method;
  }

processPayment(): void {
  this.enrollmentStatus = 'processing';
  
  // Simuler un paiement (à remplacer par un vrai appel API)
  setTimeout(() => {
    this.enrollmentStatus = 'success';
    
    // Après paiement réussi, rediriger vers la page de formation
    if (this.course) {
      
      this.router.navigate(['/learner/formation', this.user.id, this.course.id]);
    }
  }, 2000);
}

  // Course access methods
  selectChapter(chapter: Chapter, index: number): void {
    this.currentChapter = chapter;
    this.currentChapterIndex = index;
    this.currentContent = null;
    this.currentVideo = null;
    this.videoUrl = null;
    
    this.expandedChapters.add(chapter.id);
    
    if (chapter.contentBlocks && chapter.contentBlocks.length > 0) {
      this.selectContent(chapter.contentBlocks[0]);
    }
    
    if (this.contentContainer) {
      this.contentContainer.nativeElement.scrollTop = 0;
    }
  }

  selectContent(block: ContentBlock): void {
    this.currentContent = block;
    
    if (this.currentChapter?.contentBlocks) {
      const index = this.currentChapter.contentBlocks.findIndex(b => b.id === block.id);
      this.currentContentIndex = index !== -1 ? index : 0;
    }
    
    if (block.type === 'video') {
      this.setupVideoPlayer(block.data);
    }
  }

  setupVideoPlayer(video: ChapterVideo): void {
    this.currentVideo = video;
    
    if (this.isBrowser) {
      // Load last watched position
      const savedPosition = localStorage.getItem(`video_${video.id}_position`);
      this.lastVideoPosition = savedPosition ? parseInt(savedPosition) : 0;
    }
    
    if (video.url.includes('youtube.com') || video.url.includes('youtu.be')) {
      const videoId = this.extractYouTubeId(video.url);
      this.videoUrl = `https://www.youtube.com/embed/${videoId}?enablejsapi=1&start=${this.lastVideoPosition}`;
    } else if (video.url.includes('vimeo.com')) {
      const videoId = this.extractVimeoId(video.url);
      this.videoUrl = `https://player.vimeo.com/video/${videoId}#t=${this.lastVideoPosition}`;
    } else {
      this.videoUrl = video.url;
    }
  }

  onVideoTimeUpdate(event: any): void {
    if (!this.isBrowser) return;
    
    const currentTime = event.target?.currentTime || 0;
    const duration = event.target?.duration || 0;
    
    this.videoProgress = (currentTime / duration) * 100;
    this.videoDuration = duration;
    
    // Save position every 10 seconds
    if (Math.floor(currentTime) % 10 === 0 && this.currentVideo) {
      localStorage.setItem(`video_${this.currentVideo.id}_position`, Math.floor(currentTime).toString());
    }
  }

  onVideoEnded(): void {
    if (this.currentContent) {
      this.markLessonAsCompleted();
    }
  }

  markLessonAsCompleted(): void {
    if (!this.currentContent) return;
    
    this.completedLessons.add(this.currentContent.id);
    
    if (this.currentChapter?.contentBlocks) {
      const allLessonsCompleted = this.currentChapter.contentBlocks.every(
        block => this.completedLessons.has(block.id)
      );
      
      if (allLessonsCompleted) {
        this.completedChapters.add(this.currentChapter.id);
        this.progress = Math.round((this.completedChapters.size / this.chapters.length) * 100);
      }
    }
    
    this.saveProgress();
  }

  toggleChapterExpansion(chapterId: number, event: Event): void {
    event.stopPropagation();
    
    if (this.expandedChapters.has(chapterId)) {
      this.expandedChapters.delete(chapterId);
    } else {
      this.expandedChapters.add(chapterId);
    }
  }

  navigateToNext(): void {
    if (!this.currentChapter?.contentBlocks) return;
    
    if (this.currentContentIndex < this.currentChapter.contentBlocks.length - 1) {
      this.selectContent(this.currentChapter.contentBlocks[this.currentContentIndex + 1]);
    } else if (this.currentChapterIndex < this.chapters.length - 1) {
      this.selectChapter(this.chapters[this.currentChapterIndex + 1], this.currentChapterIndex + 1);
    }
  }

  navigateToPrevious(): void {
    if (!this.currentChapter?.contentBlocks) return;
    
    if (this.currentContentIndex > 0) {
      this.selectContent(this.currentChapter.contentBlocks[this.currentContentIndex - 1]);
    } else if (this.currentChapterIndex > 0) {
      const prevChapter = this.chapters[this.currentChapterIndex - 1];
      if (prevChapter.contentBlocks?.length) {
        this.selectChapter(prevChapter, this.currentChapterIndex - 1);
        this.selectContent(prevChapter.contentBlocks[prevChapter.contentBlocks.length - 1]);
      }
    }
  }

  hasNextContent(): boolean {
    if (!this.currentChapter?.contentBlocks) return false;
    
    if (this.currentContentIndex < this.currentChapter.contentBlocks.length - 1) return true;
    if (this.currentChapterIndex < this.chapters.length - 1) return true;
    return false;
  }

  hasPreviousContent(): boolean {
    if (this.currentContentIndex > 0) return true;
    if (this.currentChapterIndex > 0) return true;
    return false;
  }

  getContentIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'text': '📝',
      'video': '🎥',
      'image': '🖼️',
      'resource': '📄',
      'pdf': '📕'
    };
    return icons[type] || '📁';
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatPrice(price: number): string {
    if (price === 0) return 'Free';
    return `$${price.toFixed(2)}`;
  }

  private extractYouTubeId(url: string): string {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  }

  private extractVimeoId(url: string): string {
    const regExp = /vimeo\.com\/(?:.*#|.*\/)?(\d+)/;
    const match = url.match(regExp);
    return match ? match[1] : '';
  }

  goBack(): void {
    this.router.navigate(['/front-office/learner/courses']);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  isChapterCompleted(chapterId: number): boolean {
    return this.completedChapters.has(chapterId);
  }

  isLessonCompleted(lessonId: number): boolean {
    return this.completedLessons.has(lessonId);
  }
}