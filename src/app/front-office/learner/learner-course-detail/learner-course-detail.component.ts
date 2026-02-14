import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CourseService } from '../../services/course.service';
import { Course } from '../../course/modules/course.model';
import { Chapter, ContentBlock, ChapterVideo } from '../../course/modules/chapter.model';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-learner-course-detail',
  templateUrl: './learner-course-detail.component.html',
  styleUrls: ['./learner-course-detail.component.scss']
})
export class LearnerCourseDetailComponent implements OnInit, OnDestroy {
  @ViewChild('videoPlayer') videoPlayer!: ElementRef;
  @ViewChild('contentContainer') contentContainer!: ElementRef;
  
  user = {
    id: 'user123', // Add user ID
    firstName: 'Omar',
    lastName: 'Aguil',
    role: 'Learner',
    avatarUrl: 'images/avatar.jpg',
  };
  
  // Course Data
  course: Course | null = null;
  chapters: Chapter[] = [];
  currentChapter: Chapter | null = null;
  currentContent: ContentBlock | null = null;
  
  // UI State
  loading: boolean = true;
  error: string | null = null;
  isEnrolled: boolean = false;
  isEnrolling: boolean = false;
  progress: number = 0;
  sidebarCollapsed: boolean = false;
  activeTab: 'overview' | 'content' | 'reviews' = 'overview';
  
  // Video Player
  currentVideo: ChapterVideo | null = null;
  videoUrl: SafeResourceUrl | null = null;
  videoProgress: number = 0;
  isVideoPlaying: boolean = false;
  
  // Navigation
  completedChapters: Set<number> = new Set();
  completedLessons: Set<number> = new Set();
  currentChapterIndex: number = 0;
  currentContentIndex: number = 0;
  
  // Reviews (mock data)
  reviews = [
    { id: 1, user: 'Sarah Johnson', rating: 5, comment: 'Excellent course! Very comprehensive and well-structured.', date: new Date('2024-01-15') },
    { id: 2, user: 'Michael Chen', rating: 4, comment: 'Great content, but could use more practical examples.', date: new Date('2024-01-10') },
    { id: 3, user: 'Emma Davis', rating: 5, comment: 'The instructor explains complex topics very clearly.', date: new Date('2024-01-05') }
  ];

  // Related courses
  relatedCourses: Course[] = [];

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseService: CourseService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    const courseId = this.route.snapshot.params['id'];
    if (courseId) {
      this.loadCourse(+courseId);
      this.loadRelatedCourses(+courseId);
      this.checkEnrollment(+courseId);
    } else {
      console.error('No course ID found in URL');
    }
  }

  ngOnDestroy(): void {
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
            this.loadProgress(id);
          }
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Failed to load course. Please try again.';
          this.loading = false;
          console.error('Error loading course:', err);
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

  loadProgress(courseId: number): void {
    this.courseService.getCourseProgress(courseId, this.user.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (progress) => {
          this.progress = progress;
        }
      });
  }
enrollInCourse(): void {
  if (!this.course) return;
  
  this.isEnrolling = true;
  const learnerId = this.user.id;
  const courseId = this.course.id;
  const trainerId = this.course.trainerId;
  
  // Redirect to enrollment page with course and learner info
  this.router.navigate(['/front-office/learner/enrollment', courseId], {
    queryParams: {
      learnerId: learnerId,
      trainerId: trainerId,
      courseName: this.course.title,
      coursePrice: this.course.price
    }
  });
  
  this.isEnrolling = false;
}
  // Alternative: Navigate to a dedicated enrollment page
  goToEnrollmentPage(): void {
    if (!this.course) return;
    
    this.router.navigate(['learner_enrollment/list/:courseId', this.course.id]);
  }


  selectContent(block: ContentBlock): void {
    this.currentContent = block;
    
    // Find the index of this block in the current chapter
    if (this.currentChapter && this.currentChapter.contentBlocks) {
      const index = this.currentChapter.contentBlocks.findIndex(b => b.id === block.id);
      this.currentContentIndex = index !== -1 ? index : 0;
    }
    
    if (block.type === 'video') {
      this.playVideo(block.data);
    }
  }

  playVideo(video: ChapterVideo): void {
    this.currentVideo = video;
    
    // Check if it's a YouTube or Vimeo link
    if (video.type.includes('youtube') || video.url.includes('youtube.com') || video.url.includes('youtu.be')) {
      const videoId = this.extractYouTubeId(video.url);
      this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://www.youtube.com/embed/${videoId}?autoplay=1`
      );
    } else if (video.type.includes('vimeo') || video.url.includes('vimeo.com')) {
      const videoId = this.extractVimeoId(video.url);
      this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://player.vimeo.com/video/${videoId}?autoplay=1`
      );
    } else {
      // Direct video file
      this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(video.url);
    }
  }

  markAsCompleted(): void {
    if (this.currentContent) {
      this.completedLessons.add(this.currentContent.id);
      
      // Check if all lessons in chapter are completed
      if (this.currentChapter && this.currentChapter.contentBlocks) {
        const allLessonsCompleted = this.currentChapter.contentBlocks.every(
          block => this.completedLessons.has(block.id)
        );
        
        if (allLessonsCompleted) {
          this.completedChapters.add(this.currentChapter.id);
          this.progress = Math.round((this.completedChapters.size / this.chapters.length) * 100);
        }
      }
      
      // Auto-play next content if available
      if (this.hasNextContent()) {
        setTimeout(() => {
          this.navigateToNext();
        }, 1000);
      }
    }
  }

  nextChapter(): void {
    if (this.currentChapterIndex < this.chapters.length - 1) {
      this.selectChapter(this.chapters[this.currentChapterIndex + 1], this.currentChapterIndex + 1);
    }
  }

  previousChapter(): void {
    if (this.currentChapterIndex > 0) {
      this.selectChapter(this.chapters[this.currentChapterIndex - 1], this.currentChapterIndex - 1);
    }
  }

  navigateToNext(): void {
    if (!this.currentChapter || !this.currentChapter.contentBlocks) return;
    
    if (this.currentContentIndex < this.currentChapter.contentBlocks.length - 1) {
      // Next content in same chapter
      this.selectContent(
        this.currentChapter.contentBlocks[this.currentContentIndex + 1]
      );
    } else if (this.currentChapterIndex < this.chapters.length - 1) {
      // First content of next chapter
      this.selectChapter(this.chapters[this.currentChapterIndex + 1], this.currentChapterIndex + 1);
    }
  }

  navigateToPrevious(): void {
    if (!this.currentChapter || !this.currentChapter.contentBlocks) return;
    
    if (this.currentContentIndex > 0) {
      // Previous content in same chapter
      this.selectContent(
        this.currentChapter.contentBlocks[this.currentContentIndex - 1]
      );
    } else if (this.currentChapterIndex > 0) {
      // Last content of previous chapter
      const prevChapter = this.chapters[this.currentChapterIndex - 1];
      if (prevChapter.contentBlocks && prevChapter.contentBlocks.length > 0) {
        this.selectChapter(prevChapter, this.currentChapterIndex - 1);
        this.selectContent(
          prevChapter.contentBlocks[prevChapter.contentBlocks.length - 1]
        );
      }
    }
  }

  hasNextContent(): boolean {
    if (!this.currentChapter || !this.currentChapter.contentBlocks) return false;
    
    if (this.currentContentIndex < this.currentChapter.contentBlocks.length - 1) {
      return true;
    } else if (this.currentChapterIndex < this.chapters.length - 1) {
      return true;
    }
    return false;
  }

  hasPreviousContent(): boolean {
    if (!this.currentChapter) return false;
    
    if (this.currentContentIndex > 0) {
      return true;
    } else if (this.currentChapterIndex > 0) {
      return true;
    }
    return false;
  }

  getTotalLessons(): number {
    let total = 0;
    this.chapters.forEach(chapter => {
      if (chapter.contentBlocks) {
        total += chapter.contentBlocks.length;
      }
    });
    return total;
  }

  viewCourse(courseId: number): void {
    this.router.navigate(['/front-office/learner/courses', courseId]);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  isChapterCompleted(chapterId: number): boolean {
    return this.completedChapters.has(chapterId);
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

  formatDuration(seconds: number): string {
    if (!seconds) return '';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
    this.router.navigate(['/learner_course/list']);
  }

  shareCourse(): void {
    if (navigator.share) {
      navigator.share({
        title: this.course?.title || 'Course',
        text: this.course?.description || 'Check out this course',
        url: window.location.href
      }).catch(console.error);
    } else {
      // Fallback - copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('Course link copied to clipboard!');
    }
  }

  getStarRating(rating: number = 0): number[] {
    return [1, 2, 3, 4, 5].map(star => star <= Math.round(rating) ? 1 : 0);
  }

  formatPrice(price: number): string {
    if (price === 0) return 'Free';
    return `$${price.toFixed(2)}`;
  }

  getLevelColor(level: string): string {
    return level.toLowerCase();
  }
  
  // Add this property
expandedChapters: Set<number> = new Set();

// Add this method
toggleChapterExpansion(chapterId: number, event: Event): void {
  event.stopPropagation(); // Prevent triggering the chapter selection
  
  if (this.expandedChapters.has(chapterId)) {
    this.expandedChapters.delete(chapterId);
  } else {
    this.expandedChapters.add(chapterId);
  }
}

// Update your selectChapter method
selectChapter(chapter: Chapter, index: number): void {
  this.currentChapter = chapter;
  this.currentChapterIndex = index;
  this.currentContent = null;
  this.currentVideo = null;
  this.videoUrl = null;
  
  // Auto-expand the selected chapter
  this.expandedChapters.add(chapter.id);
  
  // Auto-select first content block if available
  if (chapter.contentBlocks && chapter.contentBlocks.length > 0) {
    this.selectContent(chapter.contentBlocks[0]);
  }
  
  // Scroll to top of content
  if (this.contentContainer) {
    this.contentContainer.nativeElement.scrollTop = 0;
  }
}
}