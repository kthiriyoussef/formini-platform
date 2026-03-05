import { Component, OnInit } from '@angular/core';
import { AdminCourseService } from '../services/admin-course.service';
import { Course } from '../../front-office/courses/modules/course.model';
import { FileUrlService } from '../../front-office/services/file-url.service';

@Component({
  selector: 'app-admin-course',
  templateUrl: './admin-course.component.html',
  styleUrl: './admin-course.component.scss',
})
export class AdminCourseComponent implements OnInit {
  courses: Course[] = [];
  isLoading = true;
  errorMessage = '';

  stats = { totalCourses: 0, publishedCourses: 0, draftCourses: 0, totalStudents: 0 };

  // Modal
  selectedCourse: Course | null = null;
  modalLoading = false;

  constructor(
    private adminCourseService: AdminCourseService,
    private fileUrlService: FileUrlService
  ) {}

  getThumbnailUrl(thumbnailUrl?: string, courseId?: number): string {
    return this.fileUrlService.getThumbnailUrl(thumbnailUrl || '', courseId);
  }

  ngOnInit(): void {
    this.loadCourses();
  }

  loadCourses(): void {
    this.isLoading = true;
    this.adminCourseService.getAllCourses().subscribe({
      next: (data) => {
        this.courses = Array.isArray(data) ? data : (data.content ?? []);
        this.stats.totalCourses    = this.courses.length;
        this.stats.publishedCourses = this.courses.filter(c => c.status === 'PUBLISHED').length;
        this.stats.draftCourses    = this.courses.filter(c => c.status === 'DRAFT').length;
        this.stats.totalStudents   = this.courses.reduce((s, c) => s + (c.enrolledStudents ?? 0), 0);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load courses:', err);
        this.errorMessage = 'Failed to load courses.';
        this.isLoading = false;
      },
    });
  }

  viewCourse(id: number): void {
    this.modalLoading = true;
    this.selectedCourse = null;
    this.adminCourseService.getCourseById(id).subscribe({
      next: (course) => { this.selectedCourse = course; this.modalLoading = false; },
      error: () => { this.modalLoading = false; },
    });
  }

  closeModal(): void {
    this.selectedCourse = null;
  }

  updateStatus(id: number, status: string): void {
    this.adminCourseService.updateCourseStatus(id, status).subscribe({
      next: () => this.loadCourses(),
      error: (err) => console.error('Failed to update status:', err),
    });
  }

  deleteCourse(id: number): void {
    if (!confirm('Delete this course?')) return;
    this.adminCourseService.deleteCourse(id).subscribe({
      next: () => this.loadCourses(),
      error: (err) => console.error('Failed to delete course:', err),
    });
  }
}
