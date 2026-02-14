import { Content } from './content.model';

export interface Chapter {
  id: number;
  title: string;
  contentBlocks?: ContentBlock[];
  files?: ChapterFile[];
  images?: ChapterImage[];
  videos?: ChapterVideo[];
}

export interface ContentBlock {
  id: number;
  type: 'text' | 'image' | 'video' | 'resource' | 'pdf';
  order: number;
  data: any;
  title?: string;
}

export interface ChapterFile {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  description?: string;
}

export interface ChapterImage {
  id: number;
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface ChapterVideo {
  id: number;
  name: string;
  url: string;
  size: number;
  type: string;
  duration?: number;
}