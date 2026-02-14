import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { map, delay, catchError } from 'rxjs/operators';
import { Course } from '../../front-office/course/modules/course.model';
import { Level } from '../../front-office/course/modules/level.enum';
import { Chapter, ContentBlock } from '../../front-office/course/modules/chapter.model';
import { MockDataService } from '../../front-office/course/modules/service/mock-data.service';

@Injectable({
  providedIn: 'root'
})
export class CourseService {
  
  private readonly API_DELAY = 500;

  constructor(private mockData: MockDataService) {}

  getAllCourses(): Observable<Course[]> {
    // Use the mockData service instead of the private array
    return of(this.mockData.getAllCourses()).pipe(
      delay(this.API_DELAY),
      map(courses => this.sortCoursesByDate(courses)),
      catchError(error => {
        console.error('Error fetching courses:', error);
        return throwError(() => new Error('Failed to fetch courses'));
      })
    );
  }

getCourseById(id: number): Observable<Course> {
  console.log('Looking for course with ID:', id);
  console.log('Available courses:', this.mockData.getAllCourses());
  
  return of(this.mockData.getCourseById(id)).pipe(
    delay(this.API_DELAY),
    map(course => {
      console.log('Found course:', course);
      if (!course) {
        throw new Error(`Course with ID ${id} not found`);
      }
      if (course.status !== 'Published') {
        throw new Error('Course is not available');
      }
      return course;
    }),
    catchError(error => {
      console.error(`Error fetching course ${id}:`, error);
      return throwError(() => new Error(error.message || 'Failed to fetch course'));
    })
  );
}

  getCoursesByLevel(level: Level): Observable<Course[]> {
    return of(this.mockData.getCoursesByLevel(level)).pipe(
      delay(this.API_DELAY),
      map(courses => this.sortCoursesByDate(courses)),
      catchError(error => {
        console.error(`Error fetching courses by level ${level}:`, error);
        return throwError(() => new Error('Failed to fetch courses by level'));
      })
    );
  }

  searchCourses(query: string): Observable<Course[]> {
    if (!query.trim()) {
      return this.getAllCourses();
    }
    
    return of(this.mockData.searchCourses(query)).pipe(
      delay(this.API_DELAY),
      map(courses => this.sortCoursesByDate(courses)),
      catchError(error => {
        console.error('Error searching courses:', error);
        return throwError(() => new Error('Failed to search courses'));
      })
    );
  }

  getFeaturedCourses(limit: number = 4): Observable<Course[]> {
    return this.getAllCourses().pipe(
      map(courses => 
        courses
          .sort((a, b) => (b.rating || 0) - (a.rating || 0))
          .slice(0, limit)
      )
    );
  }

  getRecommendedCourses(userId: string, limit: number = 4): Observable<Course[]> {
    return this.getAllCourses().pipe(
      map(courses => this.shuffleArray(courses).slice(0, limit))
    );
  }

  getNewArrivals(limit: number = 4): Observable<Course[]> {
    return this.getAllCourses().pipe(
      map(courses => courses.slice(0, limit))
    );
  }

  getChapterById(courseId: number, chapterId: number): Observable<Chapter | null> {
    return this.getCourseById(courseId).pipe(
      map(course => {
        const chapter = course.chapters.find(ch => ch.id === chapterId);
        if (!chapter) {
          throw new Error('Chapter not found');
        }
        return chapter;
      }),
      catchError(error => {
        console.error(`Error fetching chapter ${chapterId}:`, error);
        return throwError(() => new Error(error.message || 'Failed to fetch chapter'));
      })
    );
  }

  getCourseProgress(courseId: number, userId: string): Observable<number> {
    return of(Math.floor(Math.random() * 100)).pipe(
      delay(this.API_DELAY)
    );
  }

  isUserEnrolled(courseId: number, userId: string): Observable<boolean> {
    return of(false).pipe( // Return false for demo
      delay(this.API_DELAY)
    );
  }

  enrollInCourse(courseId: number, userId: string): Observable<boolean> {
    console.log(`User ${userId} enrolled in course ${courseId}`);
    return of(true).pipe(
      delay(this.API_DELAY)
    );
  }

  getSimilarCourses(courseId: number, limit: number = 3): Observable<Course[]> {
    return this.getCourseById(courseId).pipe(
      map(course => course.level),
      map(level => this.mockData.getCoursesByLevel(level)),
      map(courses => courses.filter(c => c.id !== courseId).slice(0, limit))
    );
  }

  getCoursesByTrainer(trainerId: number): Observable<Course[]> {
    return of(this.mockData.getTrainerCourses(trainerId)).pipe(
      delay(this.API_DELAY),
      map(courses => courses.filter(c => c.status === 'Published')),
      catchError(error => {
        console.error(`Error fetching courses by trainer ${trainerId}:`, error);
        return throwError(() => new Error('Failed to fetch courses by trainer'));
      })
    );
  }

  rateCourse(courseId: number, rating: number, userId: string): Observable<Course> {
    return this.getCourseById(courseId).pipe(
      map(course => {
        const newRating = ((course.rating || 0) + rating) / 2;
        course.rating = Math.round(newRating * 10) / 10;
        return course;
      }),
      catchError(error => {
        console.error(`Error rating course ${courseId}:`, error);
        return throwError(() => new Error('Failed to rate course'));
      })
    );
  }

  getCourseStatistics(courseId: number): Observable<any> {
    return this.getCourseById(courseId).pipe(
      map(course => ({
        totalChapters: course.chapters.length,
        totalContent: course.chapters.reduce((acc, ch) => {
          let count = 0;
          if (ch.contentBlocks) {
            ch.contentBlocks.forEach((block: ContentBlock) => {
              if (block.type === 'text') count++;
              if (block.type === 'image') count++;
              if (block.type === 'video') count++;
              if (block.type === 'resource' || block.type === 'pdf') count++;
            });
          }
          if (ch.files) count += ch.files.length;
          if (ch.images) count += ch.images.length;
          if (ch.videos) count += ch.videos.length;
          return acc + count;
        }, 0),
        totalFiles: course.chapters.reduce((acc, ch) => {
          let fileCount = 0;
          if (ch.files) fileCount += ch.files.length;
          if (ch.images) fileCount += ch.images.length;
          if (ch.videos) fileCount += ch.videos.length;
          if (ch.contentBlocks) {
            ch.contentBlocks.forEach((block: ContentBlock) => {
              if (block.type === 'resource' || block.type === 'pdf') {
                fileCount++;
              }
            });
          }
          return acc + fileCount;
        }, 0),
        estimatedTime: course.duration,
        level: course.level
      }))
    );
  }

  getCoursePrerequisites(courseId: number): Observable<string[]> {
    return this.getCourseById(courseId).pipe(
      map(course => {
        const prerequisites: string[] = [];
        if (course.attachments) {
          course.attachments
            .filter(a => a.category === 'prerequisites')
            .forEach(a => prerequisites.push(a.fileName));
        }
        if (course.level === Level.ADVANCED) {
          prerequisites.unshift('Basic knowledge of the subject');
        }
        return prerequisites;
      })
    );
  }

  getCourseSyllabus(courseId: number): Observable<any[]> {
    return this.getCourseById(courseId).pipe(
      map(course => 
        course.chapters.map((ch, index) => ({
          number: index + 1,
          title: ch.title,
          hasContent: !!(ch.contentBlocks && ch.contentBlocks.length > 0),
          hasPDF: !!(ch.files && ch.files.some(f => f.fileType === 'application/pdf')),
          filesCount: (ch.files?.length || 0) + (ch.images?.length || 0) + (ch.videos?.length || 0)
        }))
      )
    );
  }

  searchCoursesWithFilters(filters: {
    query?: string;
    level?: Level;
    minPrice?: number;
    maxPrice?: number;
    duration?: string;
  }): Observable<Course[]> {
    return this.getAllCourses().pipe(
      map(courses => {
        return courses.filter(course => {
          let matches = true;
          
          if (filters.query) {
            matches = matches && (
              course.title.toLowerCase().includes(filters.query.toLowerCase()) ||
              course.description.toLowerCase().includes(filters.query.toLowerCase())
            );
          }
          
          if (filters.level) {
            matches = matches && course.level === filters.level;
          }
          
          if (filters.minPrice !== undefined) {
            matches = matches && course.price >= filters.minPrice;
          }
          
          if (filters.maxPrice !== undefined) {
            matches = matches && course.price <= filters.maxPrice;
          }
          
          if (filters.duration) {
            matches = matches && course.duration.includes(filters.duration);
          }
          
          return matches;
        });
      })
    );
  }

  getLevels(): string[] {
    return Object.values(Level);
  }

  getPriceRange(): Observable<{ min: number; max: number }> {
    return this.getAllCourses().pipe(
      map(courses => ({
        min: Math.min(...courses.map(c => c.price)),
        max: Math.max(...courses.map(c => c.price))
      }))
    );
  }

  private sortCoursesByDate(courses: Course[]): Course[] {
    return [...courses].sort((a, b) => b.id - a.id);
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  extractVideoId(url: string): { platform: 'youtube' | 'vimeo' | 'unknown'; id: string } {
    let platform: 'youtube' | 'vimeo' | 'unknown' = 'unknown';
    let id = '';

    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    
    if (youtubeMatch) {
      platform = 'youtube';
      id = youtubeMatch[1];
    } else {
      const vimeoRegex = /vimeo\.com\/(?:.*#|.*\/)?(\d+)/;
      const vimeoMatch = url.match(vimeoRegex);
      if (vimeoMatch) {
        platform = 'vimeo';
        id = vimeoMatch[1];
      }
    }

    return { platform, id };
  }

  getVideoThumbnail(url: string): string {
    const { platform, id } = this.extractVideoId(url);
    
    switch (platform) {
      case 'youtube':
        return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
      case 'vimeo':
        return 'assets/images/vimeo-placeholder.jpg';
      default:
        return 'assets/images/video-placeholder.jpg';
    }
  }

  formatDurationToMinutes(duration: string): number {
    const hours = duration.match(/(\d+)\s*h/);
    const minutes = duration.match(/(\d+)\s*m/);
    
    let totalMinutes = 0;
    if (hours) totalMinutes += parseInt(hours[1]) * 60;
    if (minutes) totalMinutes += parseInt(minutes[1]);
    
    return totalMinutes || 0;
  }

  estimateChapterTime(chapter: Chapter): number {
    let totalMinutes = 0;
    
    if (chapter.contentBlocks) {
      chapter.contentBlocks.forEach((block: ContentBlock) => {
        if (block.type === 'text' && block.data) {
          const words = block.data.toString().split(/\s+/).length;
          totalMinutes += Math.ceil(words / 200);
        }
      });
    }
    
    if (chapter.videos && chapter.videos.length > 0) {
      totalMinutes += chapter.videos.length * 10;
    }
    
    if (chapter.files && chapter.files.length > 0) {
      totalMinutes += chapter.files.length * 5;
    }
    
    if (chapter.images && chapter.images.length > 0) {
      totalMinutes += chapter.images.length * 1;
    }
    
    return totalMinutes;
  }
}