import { Level } from './level.enum';
import { Chapter } from './chapter.model';

export interface Course {
  id: number;
  title: string;
  description: string;
  level: Level;
  price: number;
  duration: string;
  status: string;
  chapters: Chapter[];
  trainerId?: number;
  enrolledStudents?: number;
  rating?: number;
  thumbnail?: string;
  attachments?: CourseAttachment[];
}

export interface CourseAttachment {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  category: 'syllabus' | 'prerequisites' | 'resources';
}