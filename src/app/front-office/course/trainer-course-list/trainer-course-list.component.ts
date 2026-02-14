import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MockDataService } from '../modules/service/mock-data.service'; // Fixed path
import { Course } from '../modules/course.model'; // Fixed path
import { Chapter, ContentBlock } from '../modules/chapter.model'; // Fixed path

@Component({
  selector: 'app-trainer-course-list',
  templateUrl: './trainer-course-list.component.html',
  styleUrls: ['./trainer-course-list.component.scss']
})
export class TrainerCourseListComponent implements OnInit {
  courses: Course[] = [];
  filteredCourses: Course[] = [];
  searchQuery: string = '';
  selectedFilter: 'all' | 'published' | 'draft' = 'all';
  sortBy: 'date' | 'title' | 'students' = 'date';
  activeDropdown: number | null = null;
  private trainerId = 1; // This would come from auth service

  constructor(
    public router: Router,
    private mockData: MockDataService
  ) {}

  ngOnInit() {
    this.loadCourses();
  }

  loadCourses() {
    this.courses = this.mockData.getTrainerCourses(this.trainerId);
    this.applyFilter();
  }

  applyFilter() {
    let filtered = [...this.courses];

    // Apply status filter
    if (this.selectedFilter !== 'all') {
      filtered = filtered.filter(c => 
        c.status.toLowerCase() === this.selectedFilter
      );
    }

    // Apply search
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(c => 
        c.title.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (this.sortBy) {
        case 'title':
          return a.title.localeCompare(b.title);
        case 'students':
          return (b.enrolledStudents || 0) - (a.enrolledStudents || 0);
        case 'date':
        default:
          return b.id - a.id;
      }
    });

    this.filteredCourses = filtered;
  }

  getStats() {
    return {
      total: this.courses.length,
      published: this.courses.filter(c => c.status === 'Published').length,
      draft: this.courses.filter(c => c.status === 'Draft').length,
      totalStudents: this.courses.reduce((sum, c) => sum + (c.enrolledStudents || 0), 0),
      totalFiles: this.courses.reduce((sum, c) => {
        let fileCount = c.attachments?.length || 0;
        c.chapters.forEach((ch: Chapter) => {
          // Count files from contentBlocks
          if (ch.contentBlocks) {
            ch.contentBlocks.forEach((block: ContentBlock) => {
              if (block.type === 'resource' || block.type === 'pdf') {
                fileCount++;
              }
            });
          }
          // Count separate collections
          if (ch.files) fileCount += ch.files.length;
          if (ch.images) fileCount += ch.images.length;
          if (ch.videos) fileCount += ch.videos.length;
        });
        return sum + fileCount;
      }, 0),
      totalChapters: this.courses.reduce((sum, c) => sum + c.chapters.length, 0)
    };
  }

  toggleDropdown(courseId: number) {
    this.activeDropdown = this.activeDropdown === courseId ? null : courseId;
  }

  editCourse(courseId: number) {
    this.router.navigate(['/front-office/trainer/courses/edit', courseId]);
  }

  previewCourse(courseId: number) {
    this.router.navigate(['/front-office/trainer/courses/preview', courseId]);
  }

  duplicateCourse(courseId: number) {
    const courseToDuplicate = this.courses.find(c => c.id === courseId);
    if (courseToDuplicate) {
      // Create a deep copy to avoid reference issues
      const duplicatedCourse: Course = {
        ...JSON.parse(JSON.stringify(courseToDuplicate)),
        id: 0,
        title: `${courseToDuplicate.title} (Copy)`,
        status: 'Draft',
        enrolledStudents: 0
      };
      this.mockData.addCourse(duplicatedCourse, this.trainerId);
      this.loadCourses();
      this.activeDropdown = null;
    }
  }

  deleteCourse(courseId: number) {
    if (confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      this.mockData.deleteCourse(courseId);
      this.loadCourses();
      this.activeDropdown = null;
    }
  }

  getCourseIcon(course: Course): string {
    if (course.thumbnail) return '';
    const icons = ['📘', '📗', '📙', '📕', '📓', '📔'];
    const index = course.id % icons.length;
    return icons[index];
  }

  getCompletionPercentage(course: Course): number {
    if (!course.chapters.length) return 0;
    
    let totalBlocks = 0;
    let completedBlocks = 0;
    
    course.chapters.forEach((chapter: Chapter) => {
      if (chapter.contentBlocks) {
        totalBlocks += chapter.contentBlocks.length;
        chapter.contentBlocks.forEach((block: ContentBlock) => {
          if (block.data) {
            if (block.type === 'text' && block.data.toString().trim() !== '') {
              completedBlocks++;
            } else if (['image', 'video', 'resource', 'pdf'].includes(block.type)) {
              completedBlocks++;
            }
          }
        });
      }
    });
    
    return totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  resetFilters() {
    this.searchQuery = '';
    this.selectedFilter = 'all';
    this.sortBy = 'date';
    this.applyFilter();
  }
}