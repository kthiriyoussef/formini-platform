import { Injectable } from '@angular/core';
import { Course } from '../course.model';
import { Level } from '../level.enum';
import { Chapter, ContentBlock, ChapterFile, ChapterImage, ChapterVideo } from '../chapter.model';

@Injectable({
  providedIn: 'root'
})
export class MockDataService {
  private courses: Course[] = [
    {
      id: 1,
      title: 'Angular Masterclass',
      description: 'Complete Angular course from basics to advanced',
      level: Level.BEGINNER,
      price: 99.99,
      duration: '15 hours',
      status: 'Published',
      trainerId: 1,
      enrolledStudents: 234,
      rating: 4.8,
      thumbnail: '/images/1405980.jpg',
      attachments: [
        {
          id: 101,
          fileName: '/images/Atelier-dev MS.pdf',
          fileType: 'application/pdf',
          fileSize: 1024000,
          fileUrl: 'assets/files/syllabus.pdf',
          category: 'syllabus'
        }
      ],
      chapters: [
        {
          id: 1,
          title: 'Introduction to Angular',
          contentBlocks: [
            {
              id: 1001,
              type: 'text',
              order: 0,
              data: 'Angular is a platform for building web applications...',
              title: 'Introduction Text'
            },
            {
              id: 1002,
              type: 'image',
              order: 1,
              data: {
                id: 3001,
                name: 'angular-diagram.jpg',
                url: 'assets/images/1405980.jpg',
                size: 350000,
                type: 'image/jpeg'
              },
              title: 'Angular Diagram'
            }
          ],
          files: [
            {
              id: 2001,
              fileName: 'exercise1.pdf',
              fileType: 'application/pdf',
              fileSize: 512000,
              fileUrl: 'assets/images/Atelier-dev MS.pdf',
              description: 'Practice exercises'
            }
          ],
          images: [
            {
              id: 3001,
              name: 'angular-diagram.jpg',
              url: 'assets/images/1405980.jpg',
              size: 350000,
              type: 'image/jpeg'
            }
          ],
          videos: []
        },
        {
          id: 2,
          title: 'Components Deep Dive',
          contentBlocks: [
            {
              id: 2001,
              type: 'text',
              order: 0,
              data: 'Components are the building blocks of Angular apps...',
              title: 'Components Introduction'
            }
          ],
          files: [],
          images: [],
          videos: []
        }
      ]
    },
    
    {
      id: 2,
      title: 'React for Beginners',
      description: 'Learn React with hooks and modern practices',
      level: Level.BEGINNER,
      price: 79.99,
      duration: '10 hours',
      status: 'Published',
      trainerId: 2,
      enrolledStudents: 156,
      rating: 4.6,
      thumbnail: 'assets/images/react-course.jpg',
      attachments: [],
      chapters: [
        {
          id: 3,
          title: 'React Fundamentals',
          contentBlocks:[
                    {
                      id: 3001,
                      type: 'text',
                      order: 0,
                      data: 'React is a JavaScript library for building user interfaces...',
                      title: 'React Introduction'
                    },
                    {
                      id: 3002,
                      type: 'video',
                      order: 1,
                      data: {
                        id: 4001,
                        name: 'react-intro.mp4',
                        url: '/images/FaceTime (feat. Don Toliver) - Lithe (360p, h264).mp4',
                        thumbnailUrl: '/images/react-thumbnail.jpg',
                        size: 15728640,
                        type: 'video/mp4',
                        duration: 300
                      },
                      title: 'React Introduction Video'
                    },
                    {
                      id: 3003,
                      type: 'pdf',
                      order: 2,
                      data: {
                        id: 5001,
                        fileName: 'yamma',
                        fileUrl: '/images/Atelier-dev MS.pdf',
                        fileSize: 2457600,
                        type: 'application/pdf',
                        description: 'React Cheatsheet for quick reference'
                      },
                      title: 'React Cheatsheet PDF'
                    },
                    {
                      id: 3004,
                      type: 'pdf',
                      order: 3,
                      data: {
                        id: 5002,
                        fileName: 'react-exercises.pdf',
                        fileUrl: '/images/1405980.jpg',
                        fileSize: 1843200, // 1.8 MB
                        type: 'application/pdf',
                        description: 'Practice exercises for React'
                      },
                      title: 'React Exercises PDF'
                    }
                  ],
          files: [],
          images: [],
          videos: []
        }
      ]
    },
    {
      id: 3,
      title: 'Advanced TypeScript',
      description: 'Master TypeScript with advanced patterns',
      level: Level.ADVANCED,
      price: 89.99,
      duration: '8 hours',
      status: 'Draft',
      trainerId: 1,
      enrolledStudents: 0,
      rating: 0,
      thumbnail: '',
      attachments: [],
      chapters: []
    }
  ];

  // Trainer methods
  getTrainerCourses(trainerId: number): Course[] {
    return this.courses.filter(course => course.trainerId === trainerId);
  }

  addCourse(course: Partial<Course>, trainerId: number): Course {
    const newCourse: Course = {
      id: Math.max(...this.courses.map(c => c.id), 0) + 1,
      title: course.title || '',
      description: course.description || '',
      level: course.level || Level.BEGINNER,
      price: course.price || 0,
      duration: course.duration || '',
      status: course.status || 'Draft',
      chapters: course.chapters || [],
      attachments: course.attachments || [],
      trainerId: trainerId,
      enrolledStudents: 0,
      rating: 0,
      thumbnail: course.thumbnail || ''
    };
    this.courses.push(newCourse);
    return newCourse;
  }

  updateCourse(courseId: number, updates: Partial<Course>): Course | null {
    const index = this.courses.findIndex(c => c.id === courseId);
    if (index !== -1) {
      this.courses[index] = { ...this.courses[index], ...updates };
      return this.courses[index];
    }
    return null;
  }

  deleteCourse(courseId: number): boolean {
    const index = this.courses.findIndex(c => c.id === courseId);
    if (index !== -1) {
      this.courses.splice(index, 1);
      return true;
    }
    return false;
  }

  addChapter(courseId: number, chapter: Partial<Chapter>): Course | null {
    const course = this.courses.find(c => c.id === courseId);
    if (course) {
      const newChapter: Chapter = {
        id: Math.max(...course.chapters.map(ch => ch.id), 0) + 1,
        title: chapter.title || '',
        contentBlocks: chapter.contentBlocks || [],
        files: chapter.files || [],
        images: chapter.images || [],
        videos: chapter.videos || []
      };
      course.chapters.push(newChapter);
      return course;
    }
    return null;
  }

  // Learner methods
  getAllCourses(): Course[] {
    return this.courses.filter(c => c.status === 'Published');
  }

  getCourseById(id: number): Course | undefined {
    return this.courses.find(course => course.id === id);
  }

  getCoursesByLevel(level: Level): Course[] {
    return this.courses.filter(course => course.level === level && course.status === 'Published');
  }

  searchCourses(query: string): Course[] {
    return this.courses.filter(course => 
      course.status === 'Published' &&
      (course.title.toLowerCase().includes(query.toLowerCase()) ||
       course.description.toLowerCase().includes(query.toLowerCase()))
    );
  }
}