import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CourseService } from '../../services/course.service';
import { Course } from '../../course/modules/course.model';
import { Chapter, ContentBlock, ChapterVideo } from '../../course/modules/chapter.model';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-formation',
  templateUrl: './formation.component.html',
  styleUrls: ['./formation.component.scss']
})
export class FormationComponent implements OnInit, OnDestroy {
  @ViewChild('videoPlayer') videoPlayer!: ElementRef;
  @ViewChild('contentContainer') contentContainer!: ElementRef;
  @ViewChild('sidebar') sidebar!: ElementRef;

  // User data
  user = {
    id: 'user123', // Default, will be overridden by URL param if provided
    firstName: 'Omar',
    lastName: 'Aguil',
    avatarUrl: 'images/avatar.jpg'
  };

  // Course data
  course: Course | null = null;
  chapters: Chapter[] = [];
  currentChapter: Chapter | null = null;
  currentContent: ContentBlock | null = null;
  
  // UI State
  loading: boolean = true;
  error: string | null = null;
  sidebarOpen: boolean = true;
  isMobile: boolean = false;
  fullscreen: boolean = false;
  showNotes: boolean = false;
  showResources: boolean = false;
  autoPlay: boolean = true;
  
  // Progress tracking
  progress: number = 0;
  timeSpent: number = 0;
  timeSpentFormatted: string = '0m';
  completedChapters: Set<number> = new Set();
  completedLessons: Set<number> = new Set();
  currentChapterIndex: number = 0;
  currentContentIndex: number = 0;
  expandedChapters: Set<number> = new Set();
  
  // Video player
  currentVideo: ChapterVideo | null = null;
  videoUrl: SafeResourceUrl | null = null;
  videoProgress: number = 0;
  videoDuration: number = 0;
  videoCurrentTime: number = 0;
  videoVolume: number = 1;
  videoPlaybackRate: number = 1;
  isVideoPlaying: boolean = false;
  
  // Notes
  userNotes: string = '';
  savedNotes: { [key: number]: string } = {};
  
  // Resources
  resources: any[] = [];
  
  // Quiz (mock)
  showQuiz: boolean = false;
  quizAnswers: { [key: string]: string } = {};
  
  // Timer
  private timerInterval: any;
  private destroy$ = new Subject<void>();
  private notesTimeout: any;
  private isBrowser: boolean;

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
    if (this.isBrowser) {
      this.checkMobile();
    }
    
    // Get parameters from route - supports both formats:
    // 1. /learner/formation/:courseId
    // 2. /learner/formation/:userId/:courseId
    const userId = this.route.snapshot.params['userId'];
    const courseId = this.route.snapshot.params['courseId'] || this.route.snapshot.params['id'];
    
    // Update user ID if provided in URL
    if (userId) {
      this.user.id = userId;
    }
    
    if (courseId) {
    // FIRST: Load saved progress (this will populate completedChapters/completedLessons)
    this.loadSavedProgress(+courseId);
    this.loadSavedNotes(+courseId);
    
    // THEN: Load the course (which will use the loaded progress)
    this.loadCourse(+courseId);
  } else {
    this.error = 'No course ID provided';
    this.loading = false;
  }
  }

  ngOnDestroy(): void {
    this.stopTimer();
    this.saveProgress();
    this.saveNotes();
    if (this.notesTimeout) {
      clearTimeout(this.notesTimeout);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:resize')
  onResize() {
    if (this.isBrowser) {
      this.checkMobile();
    }
  }

  checkMobile() {
    if (this.isBrowser) {
      this.isMobile = window.innerWidth <= 768;
      if (this.isMobile) {
        this.sidebarOpen = false;
      }
    }
  }

 loadCourse(id: number): void {
  this.loading = true;
  this.error = null;
  
  this.courseService.getCourseById(id)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (course) => {
        this.course = course;
        this.chapters = course.chapters || [];
        this.loadResources();
        
        // Update progress based on loaded data
        this.updateProgress();
        
        // Safe navigation with null checks - use saved progress to determine which chapter/lesson to show
        if (this.chapters.length > 0) {
          // Try to find last accessed chapter from saved progress
          const lastChapterId = this.getLastAccessedChapterId();
          let chapterToSelect = this.chapters[0];
          
          if (lastChapterId) {
            const savedChapter = this.chapters.find(ch => ch.id === lastChapterId);
            if (savedChapter) {
              chapterToSelect = savedChapter;
            }
          }
          
          this.currentChapter = chapterToSelect;
          this.expandedChapters.add(chapterToSelect.id);
          this.currentChapterIndex = this.chapters.findIndex(ch => ch.id === chapterToSelect.id);
          
          // Try to find last accessed content
          if (chapterToSelect.contentBlocks && chapterToSelect.contentBlocks.length > 0) {
            const lastContentId = this.getLastAccessedContentId();
            let contentToSelect = chapterToSelect.contentBlocks[0];
            
            if (lastContentId) {
              const savedContent = chapterToSelect.contentBlocks.find(c => c.id === lastContentId);
              if (savedContent) {
                contentToSelect = savedContent;
              }
            }
            
            this.selectContent(contentToSelect);
          }
        }
        
        if (this.isBrowser) {
          this.startTimer();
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
getLastAccessedChapterId(): number | null {
  if (!this.isBrowser) return null;
  
  const storageKey = `course_${this.user.id}_${this.course?.id}_progress`;
  const savedProgress = localStorage.getItem(storageKey);
  if (savedProgress) {
    try {
      const progress = JSON.parse(savedProgress);
      return progress.lastChapterId || null;
    } catch (e) {
      return null;
    }
  }
  return null;
}

getLastAccessedContentId(): number | null {
  if (!this.isBrowser) return null;
  
  const storageKey = `course_${this.user.id}_${this.course?.id}_progress`;
  const savedProgress = localStorage.getItem(storageKey);
  if (savedProgress) {
    try {
      const progress = JSON.parse(savedProgress);
      return progress.lastContentId || null;
    } catch (e) {
      return null;
    }
  }
  return null;
}

  loadResources(): void {
    // Gather all resources from all chapters
    this.resources = [];
    this.chapters.forEach(chapter => {
      if (chapter.files) {
        this.resources.push(...chapter.files.map(f => ({
          ...f,
          chapterTitle: chapter.title,
          type: 'file'
        })));
      }
      if (chapter.contentBlocks) {
        chapter.contentBlocks.forEach(block => {
          if (block.type === 'resource' || block.type === 'pdf') {
            this.resources.push({
              ...block.data,
              chapterTitle: chapter.title,
              type: block.type,
              blockId: block.id
            });
          }
        });
      }
    });
  }

  loadSavedProgress(courseId: number): void {
    if (!this.isBrowser) return;
    
    // Use user-specific storage key
    const storageKey = `course_${this.user.id}_${courseId}_progress`;
    const savedProgress = localStorage.getItem(storageKey);
    if (savedProgress) {
      try {
        const progress = JSON.parse(savedProgress);
        this.completedLessons = new Set(progress.completedLessons || []);
        this.completedChapters = new Set(progress.completedChapters || []);
        this.timeSpent = progress.timeSpent || 0;
        this.updateProgress();
        this.formatTimeSpent();
      } catch (e) {
        console.error('Error loading progress', e);
      }
    }
  }

  loadSavedNotes(courseId: number): void {
    if (!this.isBrowser) return;
    
    // Use user-specific storage key
    const storageKey = `course_${this.user.id}_${courseId}_notes`;
    const savedNotes = localStorage.getItem(storageKey);
    if (savedNotes) {
      try {
        this.savedNotes = JSON.parse(savedNotes);
        if (this.currentContent) {
          this.userNotes = this.savedNotes[this.currentContent.id] || '';
        }
      } catch (e) {
        console.error('Error loading notes', e);
      }
    }
  }

  saveProgress(): void {
    if (!this.isBrowser || !this.course) return;
    
    const progress = {
      completedLessons: Array.from(this.completedLessons),
      completedChapters: Array.from(this.completedChapters),
      timeSpent: this.timeSpent,
      lastContentId: this.currentContent?.id,
      lastChapterId: this.currentChapter?.id,
      lastAccess: new Date().toISOString()
    };
    // Use user-specific storage key
    const storageKey = `course_${this.user.id}_${this.course.id}_progress`;
    localStorage.setItem(storageKey, JSON.stringify(progress));
  }

  saveNotes(): void {
    if (!this.isBrowser || !this.course || !this.currentContent) return;
    
    this.savedNotes[this.currentContent.id] = this.userNotes;
    // Use user-specific storage key
    const storageKey = `course_${this.user.id}_${this.course.id}_notes`;
    localStorage.setItem(storageKey, JSON.stringify(this.savedNotes));
  }

 updateProgress(): void {
  if (this.chapters.length === 0) {
    this.progress = 0;
    return;
  }
  
  // Compter toutes les leçons de tous les chapitres
  let totalLessons = 0;
  let completedLessonsCount = 0;
  
  this.chapters.forEach(chapter => {
    if (chapter.contentBlocks) {
      totalLessons += chapter.contentBlocks.length;
      chapter.contentBlocks.forEach(block => {
        if (this.completedLessons.has(block.id)) {
          completedLessonsCount++;
        }
      });
    }
  });
  
  // Calculer le pourcentage
  if (totalLessons === 0) {
    this.progress = 0;
  } else {
    this.progress = Math.round((completedLessonsCount / totalLessons) * 100);
  }
  
  console.log(`Progression: ${completedLessonsCount}/${totalLessons} leçons = ${this.progress}%`);
}
resetProgress(): void {
  if (!this.isBrowser || !this.course) return;
  
  if (confirm('Voulez-vous réinitialiser votre progression pour ce cours ?')) {
    // Vider les ensembles
    this.completedLessons.clear();
    this.completedChapters.clear();
    this.timeSpent = 0;
    
    // Mettre à jour l'affichage
    this.updateProgress();
    this.formatTimeSpent();
    
    // Sauvegarder la progression réinitialisée
    this.saveProgress();
    
    // Recharger la première leçon
    if (this.chapters.length > 0) {
      const firstChapter = this.chapters[0];
      this.currentChapter = firstChapter;
      this.currentChapterIndex = 0;
      
      if (firstChapter.contentBlocks && firstChapter.contentBlocks.length > 0) {
        this.selectContent(firstChapter.contentBlocks[0]);
      }
    }
    
    console.log('Progression réinitialisée');
  }
}
  startTimer(): void {
    if (!this.isBrowser) return;
    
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
    this.timeSpentFormatted = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  }

  selectChapter(chapter: Chapter, index: number): void {
    this.currentChapter = chapter;
    this.currentChapterIndex = index;
    
    // Toggle expansion
    if (this.expandedChapters.has(chapter.id)) {
      this.expandedChapters.delete(chapter.id);
    } else {
      this.expandedChapters.add(chapter.id);
    }
    
    // Auto-select first lesson
    if (chapter.contentBlocks && chapter.contentBlocks.length > 0) {
      const firstBlock = chapter.contentBlocks[0];
      if (firstBlock) {
        this.selectContent(firstBlock);
      }
    }
  }

  selectContent(block: ContentBlock): void {
  this.currentContent = block;
  this.showQuiz = false;
  
  // Load notes for this lesson
  this.userNotes = this.savedNotes[block.id] || '';
  
  // Find index
  if (this.currentChapter?.contentBlocks) {
    const index = this.currentChapter.contentBlocks.findIndex(b => b.id === block.id);
    this.currentContentIndex = index !== -1 ? index : 0;
  }
  
  // Pour les vidéos locales - on ne fait rien de spécial
  if (block.type === 'video') {
    this.currentVideo = block.data;
    this.videoUrl = null; // Pas besoin de sanitizer pour les vidéos locales
    console.log('Video loaded:', block.data.url); // Vérifier que l'URL est correcte
  } else {
    this.videoUrl = null;
    this.currentVideo = null;
  }
  
  // Close mobile sidebar after selection
  if (this.isMobile) {
    this.sidebarOpen = false;
  }
}

  setupVideoPlayer(video: ChapterVideo): void {
    this.currentVideo = video;
    
    if (!this.isBrowser) return;
    
    // Load last position
    const savedPosition = localStorage.getItem(`video_${this.user.id}_${video.id}_position`);
    this.videoCurrentTime = savedPosition ? parseInt(savedPosition) : 0;
    
    if (video.url.includes('youtube.com') || video.url.includes('youtu.be')) {
      const videoId = this.extractYouTubeId(video.url);
      this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://www.youtube.com/embed/${videoId}?enablejsapi=1&start=${this.videoCurrentTime}&autoplay=${this.autoPlay ? 1 : 0}`
      );
    } else if (video.url.includes('vimeo.com')) {
      const videoId = this.extractVimeoId(video.url);
      this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://player.vimeo.com/video/${videoId}#t=${this.videoCurrentTime}`
      );
    }
  }

  onVideoTimeUpdate(event: any): void {
    if (!this.isBrowser) return;
    
    const currentTime = event.target?.currentTime || 0;
    const duration = event.target?.duration || 0;
    
    this.videoProgress = (currentTime / duration) * 100;
    this.videoDuration = duration;
    this.videoCurrentTime = currentTime;
    
    // Save position every 10 seconds
    if (Math.floor(currentTime) % 10 === 0 && this.currentVideo) {
      localStorage.setItem(`video_${this.user.id}_${this.currentVideo.id}_position`, Math.floor(currentTime).toString());
    }
  }

  onVideoEnded(): void {
    if (this.currentContent && !this.completedLessons.has(this.currentContent.id)) {
      this.markAsCompleted();
    }
    
    // Auto-play next if enabled
    if (this.autoPlay && this.hasNextContent()) {
      setTimeout(() => this.navigateToNext(), 2000);
    }
  }

  toggleVideoPlayback(): void {
    this.isVideoPlaying = !this.isVideoPlaying;
  }

  setVideoSpeed(speed: number): void {
    this.videoPlaybackRate = speed;
    if (this.videoPlayer) {
      this.videoPlayer.nativeElement.playbackRate = speed;
    }
  }

  toggleChapterExpansion(chapterId: number, event: Event): void {
    event.stopPropagation();
    
    if (this.expandedChapters.has(chapterId)) {
      this.expandedChapters.delete(chapterId);
    } else {
      this.expandedChapters.add(chapterId);
    }
  }

  markAsCompleted(): void {
    if (!this.currentContent) return;
    
    this.completedLessons.add(this.currentContent.id);
    
    // Check if chapter is completed
    if (this.currentChapter?.contentBlocks) {
      const allCompleted = this.currentChapter.contentBlocks.every(
        block => this.completedLessons.has(block.id)
      );
      
      if (allCompleted && !this.completedChapters.has(this.currentChapter.id)) {
        this.completedChapters.add(this.currentChapter.id);
        this.updateProgress();
        this.showCompletionMessage();
      }
    }
    
    this.saveProgress();
  }

  showCompletionMessage(): void {
    // You could show a toast or modal here
    console.log('Chapter completed!');
  }

  navigateToNext(): void {
    if (!this.currentChapter?.contentBlocks) return;
    
    if (this.currentContentIndex < this.currentChapter.contentBlocks.length - 1) {
      // Next in same chapter
      const nextBlock = this.currentChapter.contentBlocks[this.currentContentIndex + 1];
      if (nextBlock) {
        this.selectContent(nextBlock);
      }
    } else if (this.currentChapterIndex < this.chapters.length - 1) {
      // First of next chapter
      const nextChapter = this.chapters[this.currentChapterIndex + 1];
      if (nextChapter) {
        this.currentChapter = nextChapter;
        this.currentChapterIndex++;
        this.expandedChapters.add(nextChapter.id);
        
        if (nextChapter.contentBlocks?.length) {
          const firstBlock = nextChapter.contentBlocks[0];
          if (firstBlock) {
            this.selectContent(firstBlock);
          }
        }
      }
    }
  }

  navigateToPrevious(): void {
    if (!this.currentChapter?.contentBlocks) return;
    
    if (this.currentContentIndex > 0) {
      // Previous in same chapter
      const prevBlock = this.currentChapter.contentBlocks[this.currentContentIndex - 1];
      if (prevBlock) {
        this.selectContent(prevBlock);
      }
    } else if (this.currentChapterIndex > 0) {
      // Last of previous chapter
      const prevChapter = this.chapters[this.currentChapterIndex - 1];
      if (prevChapter) {
        this.currentChapter = prevChapter;
        this.currentChapterIndex--;
        this.expandedChapters.add(prevChapter.id);
        
        if (prevChapter.contentBlocks?.length) {
          const lastBlock = prevChapter.contentBlocks[prevChapter.contentBlocks.length - 1];
          if (lastBlock) {
            this.selectContent(lastBlock);
          }
        }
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
      'pdf': '📕',
      'quiz': '❓'
    };
    return icons[type] || '📁';
  }

  getContentTypeLabel(type: string): string {
    const labels: { [key: string]: string } = {
      'text': 'Texte',
      'video': 'Vidéo',
      'image': 'Image',
      'resource': 'Ressource',
      'pdf': 'PDF',
      'quiz': 'Quiz'
    };
    return labels[type] || type;
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDuration(seconds: number): string {
    if (!seconds) return '';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`;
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

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  toggleFullscreen(): void {
    this.fullscreen = !this.fullscreen;
  }

  toggleNotes(): void {
    this.showNotes = !this.showNotes;
    if (!this.showNotes) {
      this.saveNotes();
    }
  }

  toggleResources(): void {
    this.showResources = !this.showResources;
  }

  toggleQuiz(): void {
    this.showQuiz = !this.showQuiz;
  }

  onNotesChange(): void {
    // Auto-save notes after 1 second of inactivity
    if (this.notesTimeout) {
      clearTimeout(this.notesTimeout);
    }
    this.notesTimeout = setTimeout(() => this.saveNotes(), 1000);
  }

  downloadResource(url: string, fileName: string): void {
    if (!this.isBrowser) return;
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
  }

  goBack(): void {
    this.router.navigate(['/front-office/learner/courses']);
  }

  shareCourse(): void {
    if (!this.isBrowser) return;
    
    if (navigator.share) {
      navigator.share({
        title: this.course?.title || 'Course',
        text: `I'm learning ${this.course?.title || 'this course'}!`,
        url: window.location.href
      });
    }
  }

  getNextLessonPreview(): string {
    if (!this.hasNextContent()) return '';
    
    if (this.currentContentIndex < (this.currentChapter?.contentBlocks?.length || 0) - 1) {
      return this.currentChapter?.contentBlocks?.[this.currentContentIndex + 1]?.title || '';
    } else if (this.currentChapterIndex < this.chapters.length - 1) {
      return this.chapters[this.currentChapterIndex + 1]?.contentBlocks?.[0]?.title || '';
    }
    return '';
  }

  getProgressPercentage(): number {
    return this.progress;
  }

  isChapterCompleted(chapterId: number): boolean {
    return this.completedChapters.has(chapterId);
  }

  isLessonCompleted(lessonId: number): boolean {
    return this.completedLessons.has(lessonId);
  }
  redirectToExam(): void {
  if (!this.course || !this.user) return;
  
  const learnerId = this.user.id;
  const courseId = this.course.id;
  const trainerId = this.course.trainerId || 'trainer123'; // Fallback if not available
  const courseName = this.course.title;
  
  // Navigate to exam page with all parameters
  this.router.navigate(['/front-office/evaluation/exam/create'], {
    queryParams: {
      learnerId: learnerId,
      courseId: courseId,
      trainerId: trainerId,
      courseName: courseName,
      fromFormation: true,
      progress: this.progress
    }
  });
  
  // Optional: You can also use this format if you prefer path parameters
  // this.router.navigate([`/front-office/evaluation/exam/${learnerId}/${courseId}/${trainerId}`]);
}
// Pour vérifier si la vidéo se charge correctement
onVideoLoaded(event: any): void {
  console.log(' Vidéo chargée:', event.target.src);
  console.log('Durée:', event.target.duration);
}

// Formater le temps pour l'affichage
formatTime(seconds: number): string {
  if (!seconds) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' + secs : secs}`;
}
// Dans formation.component.ts
seekVideo(event: MouseEvent): void {
  if (!this.videoPlayer || !this.videoDuration) return;
  
  const progressBar = event.currentTarget as HTMLElement;
  const rect = progressBar.getBoundingClientRect();
  const clickX = event.clientX - rect.left;
  const percentage = (clickX / rect.width) * 100;
  const newTime = (percentage / 100) * this.videoDuration;
  
  this.videoPlayer.nativeElement.currentTime = newTime;
}
}