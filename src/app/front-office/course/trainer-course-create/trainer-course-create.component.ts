import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { MockDataService } from '../modules/service/mock-data.service';
import { Level } from '../modules/level.enum';
import { Course, CourseAttachment } from '../modules/course.model';
import { 
  Chapter, 
  ContentBlock, 
  ChapterImage, 
  ChapterVideo, 
  ChapterFile 
} from '../modules/chapter.model';

@Component({
  selector: 'app-trainer-course-create',
  templateUrl: './trainer-course-create.component.html',
  styleUrls: ['./trainer-course-create.component.scss']
})
export class TrainerCourseCreateComponent implements OnInit {
  @ViewChild('resourcesInput') resourcesInput!: ElementRef;
  @ViewChild('imageInput') imageInput!: ElementRef;
  @ViewChild('videoInput') videoInput!: ElementRef;
  @ViewChild('thumbnailInput') thumbnailInput!: ElementRef;

  isEdit = false;
  courseId?: number;
  levels = Object.values(Level);
  
  course: Course = {
    id: 0,
    title: '',
    description: '',
    level: Level.BEGINNER,
    price: 0,
    duration: '',
    status: 'Draft',
    chapters: [],
    attachments: [],
    trainerId: 1,
    thumbnail: '',
    enrolledStudents: 0,
    rating: 0
  };

  // UI State
  activeTab: 'basic' | 'chapters' = 'basic';
  expandedChapters: Set<number> = new Set();
  
  // Link input states
  showImageLinkInput: boolean = false;
  showVideoLinkInput: boolean = false;
  currentChapterIndex: number = -1;
  imageLink: string = '';
  videoLink: string = '';

  // Text field states
  showTextField: boolean = false;
  currentTextChapterIndex: number = -1;
  currentEditingBlockIndex: number = -1;
  newTextContent: string = '';

  constructor(
    private mockData: MockDataService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.courseId = this.route.snapshot.params['id'];
    if (this.courseId) {
      this.isEdit = true;
      const existingCourse = this.mockData.getCourseById(this.courseId);
      if (existingCourse) {
        this.course = JSON.parse(JSON.stringify(existingCourse));
        // Initialize arrays for existing chapters with null checks
        this.course.chapters.forEach((chapter: Chapter) => {
          if (!chapter.contentBlocks) chapter.contentBlocks = [];
          if (!chapter.images) chapter.images = [];
          if (!chapter.videos) chapter.videos = [];
          if (!chapter.files) chapter.files = [];
        });
      }
    }
  }

  // ============== Navigation Methods ==============

  back(): void {
    if (this.activeTab === 'chapters') {
      this.activeTab = 'basic';
    } else {
      if (this.hasUnsavedChanges()) {
        if (confirm('You have unsaved changes. Are you sure you want to leave?')) {
          this.router.navigate(['/trainer_course/list']);
        }
      } else {
        this.router.navigate(['/trainer_course/list']);
      }
    }
  }

  hasUnsavedChanges(): boolean {
    return this.course.title !== '' || 
           this.course.description !== '' || 
           this.course.chapters.length > 0 ||
           this.course.thumbnail !== '';
  }

  cancel(): void {
    if (confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      this.router.navigate(['/front-office/trainer/courses']);
    }
  }

  saveCourse(): void {
    if (!this.isFormValid()) {
      alert('Please fill in all required fields and add at least one chapter');
      return;
    }

    if (this.isEdit && this.courseId) {
      this.mockData.updateCourse(this.courseId, this.course);
      alert('Course updated successfully!');
    } else {
      this.mockData.addCourse(this.course, 1);
      alert('Course created successfully!');
    }
    this.router.navigate(['trainer_course/list']);
  }

  // ============== Thumbnail Methods ==============

  onThumbnailSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleThumbnailFile(file);
    }
  }

  onThumbnailDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) {
      this.handleThumbnailFile(file);
    }
  }

  private handleThumbnailFile(file: File): void {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        this.course.thumbnail = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      alert('Please select an image file');
    }
  }

  removeThumbnail(event: Event): void {
    event.stopPropagation();
    this.course.thumbnail = '';
  }

  // ============== Attachments Methods ==============

  onAttachmentsSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    files.forEach((file: File) => {
      this.handleAttachmentFile(file);
    });
  }

  private handleAttachmentFile(file: File): void {
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      if (!this.course.attachments) {
        this.course.attachments = [];
      }
      
      let category: 'syllabus' | 'prerequisites' | 'resources' = 'resources';
      const fileName = file.name.toLowerCase();
      
      if (fileName.includes('syllabus')) {
        category = 'syllabus';
      } else if (fileName.includes('prerequisite') || fileName.includes('requirement')) {
        category = 'prerequisites';
      }

      const newAttachment: CourseAttachment = {
        id: Date.now() + Math.random(),
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        fileUrl: e.target?.result as string,
        category: category
      };

      this.course.attachments?.push(newAttachment);
    };
    reader.readAsDataURL(file);
  }

  removeAttachment(index: number): void {
    this.course.attachments?.splice(index, 1);
  }

  // ============== Chapter Management ==============

  addChapter(): void {
    const newChapter: Chapter = {
      id: Date.now(),
      title: `Chapter ${this.course.chapters.length + 1}`,
      contentBlocks: [],
      images: [],
      videos: [],
      files: []
    };
    this.course.chapters.push(newChapter);
    this.expandedChapters.add(newChapter.id);
    this.activeTab = 'chapters';
  }

  removeChapter(index: number): void {
    if (confirm('Are you sure you want to remove this chapter?')) {
      const chapterId = this.course.chapters[index].id;
      this.course.chapters.splice(index, 1);
      this.expandedChapters.delete(chapterId);
    }
  }

  toggleChapter(chapterId: number): void {
    if (this.expandedChapters.has(chapterId)) {
      this.expandedChapters.delete(chapterId);
    } else {
      this.expandedChapters.add(chapterId);
    }
  }

  moveChapterUp(index: number): void {
    if (index > 0) {
      const temp = this.course.chapters[index];
      this.course.chapters[index] = this.course.chapters[index - 1];
      this.course.chapters[index - 1] = temp;
    }
  }

  moveChapterDown(index: number): void {
    if (index < this.course.chapters.length - 1) {
      const temp = this.course.chapters[index];
      this.course.chapters[index] = this.course.chapters[index + 1];
      this.course.chapters[index + 1] = temp;
    }
  }

  // ============== Content Blocks Management ==============

  getTotalContentBlocks(): number {
    let count = 0;
    this.course.chapters.forEach((chapter: Chapter) => {
      if (chapter.contentBlocks) {
        count += chapter.contentBlocks.length;
      }
    });
    return count;
  }

  // ============== Text Block Methods ==============

  addTextBlock(chapterIndex: number): void {
    this.showTextField = true;
    this.currentTextChapterIndex = chapterIndex;
    this.currentEditingBlockIndex = -1;
    this.newTextContent = '';
  }

  cancelTextField(): void {
    this.showTextField = false;
    this.currentTextChapterIndex = -1;
    this.currentEditingBlockIndex = -1;
    this.newTextContent = '';
  }

  addTextBlockFromField(chapterIndex: number): void {
    if (this.newTextContent && this.newTextContent.trim() !== '') {
      const chapter = this.course.chapters[chapterIndex];
      if (!chapter.contentBlocks) {
        chapter.contentBlocks = [];
      }
      
      const newBlock: ContentBlock = {
        id: Date.now() + Math.random(),
        type: 'text',
        order: chapter.contentBlocks.length,
        data: this.newTextContent,
        title: 'Text Block'
      };
      
      chapter.contentBlocks.push(newBlock);
      this.cancelTextField();
    }
  }

  editTextBlock(chapterIndex: number, blockIndex: number): void {
    const chapter = this.course.chapters[chapterIndex];
    const block = chapter.contentBlocks?.[blockIndex];
    if (block && block.type === 'text') {
      this.showTextField = true;
      this.currentTextChapterIndex = chapterIndex;
      this.currentEditingBlockIndex = blockIndex;
      this.newTextContent = block.data as string;
    }
  }

  updateTextBlockFromField(chapterIndex: number): void {
    if (this.newTextContent && this.newTextContent.trim() !== '' && this.currentEditingBlockIndex !== -1) {
      const chapter = this.course.chapters[chapterIndex];
      const block = chapter.contentBlocks?.[this.currentEditingBlockIndex];
      if (block && block.type === 'text') {
        block.data = this.newTextContent;
      }
      this.cancelTextField();
    }
  }

  removeBlock(chapterIndex: number, blockIndex: number): void {
    if (confirm('Remove this block?')) {
      const chapter = this.course.chapters[chapterIndex];
      if (chapter.contentBlocks) {
        chapter.contentBlocks.splice(blockIndex, 1);
        this.reorderBlocks(chapterIndex);
      }
    }
  }

  // ============== Image Block Methods ==============

  showImageLinkInputForChapter(chapterIndex: number): void {
    this.currentChapterIndex = chapterIndex;
    this.showImageLinkInput = true;
    this.imageLink = '';
  }

  cancelImageLink(): void {
    this.showImageLinkInput = false;
    this.imageLink = '';
    this.currentChapterIndex = -1;
  }

  addImageLink(): void {
    if (this.imageLink && this.imageLink.trim() !== '' && this.currentChapterIndex !== -1) {
      const chapter = this.course.chapters[this.currentChapterIndex];
      if (!chapter.images) {
        chapter.images = [];
      }
      if (!chapter.contentBlocks) {
        chapter.contentBlocks = [];
      }

      const imageData: ChapterImage = {
        id: Date.now() + Math.random(),
        name: this.getFileNameFromUrl(this.imageLink) || 'Image from link',
        url: this.imageLink,
        size: 0,
        type: 'image/link'
      };

      chapter.images.push(imageData);

      const newBlock: ContentBlock = {
        id: Date.now() + Math.random(),
        type: 'image',
        order: chapter.contentBlocks.length,
        data: imageData,
        title: imageData.name
      };
      chapter.contentBlocks.push(newBlock);
      
      this.cancelImageLink();
    }
  }

  onImagesSelected(event: Event, chapterIndex: number): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    files.forEach((file: File) => {
      this.handleImageFile(chapterIndex, file);
    });
  }

  onImageDrop(event: DragEvent, chapterIndex: number): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files || []);
    files.forEach((file: File) => {
      if (file.type.startsWith('image/')) {
        this.handleImageFile(chapterIndex, file);
      }
    });
  }

  private handleImageFile(chapterIndex: number, file: File): void {
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      const chapter = this.course.chapters[chapterIndex];
      if (!chapter.images) {
        chapter.images = [];
      }
      if (!chapter.contentBlocks) {
        chapter.contentBlocks = [];
      }

      const imageData: ChapterImage = {
        id: Date.now() + Math.random(),
        name: file.name,
        url: e.target?.result as string,
        size: file.size,
        type: file.type
      };

      chapter.images.push(imageData);

      const newBlock: ContentBlock = {
        id: Date.now() + Math.random(),
        type: 'image',
        order: chapter.contentBlocks.length,
        data: imageData,
        title: file.name
      };
      chapter.contentBlocks.push(newBlock);
    };
    reader.readAsDataURL(file);
  }

  removeImage(chapterIndex: number, imageIndex: number, event: Event): void {
    event.stopPropagation();
    const chapter = this.course.chapters[chapterIndex];
    
    if (chapter.images && chapter.images[imageIndex]) {
      const imageId = chapter.images[imageIndex].id;
      chapter.images.splice(imageIndex, 1);
      
      if (chapter.contentBlocks) {
        const blockIndex = chapter.contentBlocks.findIndex((b: ContentBlock) => 
          b.type === 'image' && (b.data as ChapterImage).id === imageId
        );
        if (blockIndex !== -1) {
          chapter.contentBlocks.splice(blockIndex, 1);
          this.reorderBlocks(chapterIndex);
        }
      }
    }
  }

  // ============== Video Block Methods ==============

  showVideoLinkInputForChapter(chapterIndex: number): void {
    this.currentChapterIndex = chapterIndex;
    this.showVideoLinkInput = true;
    this.videoLink = '';
  }

  cancelVideoLink(): void {
    this.showVideoLinkInput = false;
    this.videoLink = '';
    this.currentChapterIndex = -1;
  }

  addVideoLink(): void {
    if (this.videoLink && this.videoLink.trim() !== '' && this.currentChapterIndex !== -1) {
      const chapter = this.course.chapters[this.currentChapterIndex];
      if (!chapter.videos) {
        chapter.videos = [];
      }
      if (!chapter.contentBlocks) {
        chapter.contentBlocks = [];
      }
      
      let platform = 'link';
      if (this.videoLink.includes('youtube.com') || this.videoLink.includes('youtu.be')) {
        platform = 'youtube';
      } else if (this.videoLink.includes('vimeo.com')) {
        platform = 'vimeo';
      }

      const videoData: ChapterVideo = {
        id: Date.now() + Math.random(),
        name: this.getFileNameFromUrl(this.videoLink) || `${platform} video`,
        url: this.videoLink,
        size: 0,
        type: `video/${platform}`,
        duration: 0
      };

      chapter.videos.push(videoData);

      const newBlock: ContentBlock = {
        id: Date.now() + Math.random(),
        type: 'video',
        order: chapter.contentBlocks.length,
        data: videoData,
        title: videoData.name
      };
      chapter.contentBlocks.push(newBlock);
      
      this.cancelVideoLink();
    }
  }

  onVideosSelected(event: Event, chapterIndex: number): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    files.forEach((file: File) => {
      this.handleVideoFile(chapterIndex, file);
    });
  }

  onVideoDrop(event: DragEvent, chapterIndex: number): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files || []);
    files.forEach((file: File) => {
      if (file.type.startsWith('video/')) {
        this.handleVideoFile(chapterIndex, file);
      }
    });
  }

  private handleVideoFile(chapterIndex: number, file: File): void {
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      const chapter = this.course.chapters[chapterIndex];
      if (!chapter.videos) {
        chapter.videos = [];
      }
      if (!chapter.contentBlocks) {
        chapter.contentBlocks = [];
      }
      
      const videoData: ChapterVideo = {
        id: Date.now() + Math.random(),
        name: file.name,
        url: e.target?.result as string,
        size: file.size,
        type: file.type,
        duration: 0
      };

      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        videoData.duration = Math.round(video.duration);
      };
      video.src = URL.createObjectURL(file);

      chapter.videos.push(videoData);

      const newBlock: ContentBlock = {
        id: Date.now() + Math.random(),
        type: 'video',
        order: chapter.contentBlocks.length,
        data: videoData,
        title: file.name
      };
      chapter.contentBlocks.push(newBlock);
    };
    reader.readAsDataURL(file);
  }

  removeVideo(chapterIndex: number, videoIndex: number, event: Event): void {
    event.stopPropagation();
    const chapter = this.course.chapters[chapterIndex];
    
    if (chapter.videos && chapter.videos[videoIndex]) {
      const videoId = chapter.videos[videoIndex].id;
      chapter.videos.splice(videoIndex, 1);
      
      if (chapter.contentBlocks) {
        const blockIndex = chapter.contentBlocks.findIndex((b: ContentBlock) => 
          b.type === 'video' && (b.data as ChapterVideo).id === videoId
        );
        if (blockIndex !== -1) {
          chapter.contentBlocks.splice(blockIndex, 1);
          this.reorderBlocks(chapterIndex);
        }
      }
    }
  }

  // ============== Resource Block Methods ==============

  onResourcesSelected(event: Event, chapterIndex: number): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    files.forEach((file: File) => {
      this.handleResourceFile(chapterIndex, file);
    });
  }

  onResourcesDrop(event: DragEvent, chapterIndex: number): void {
    event.preventDefault();
    const files = Array.from(event.dataTransfer?.files || []);
    files.forEach((file: File) => {
      this.handleResourceFile(chapterIndex, file);
    });
  }

  private handleResourceFile(chapterIndex: number, file: File): void {
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      const chapter = this.course.chapters[chapterIndex];
      if (!chapter.files) {
        chapter.files = [];
      }
      if (!chapter.contentBlocks) {
        chapter.contentBlocks = [];
      }

      const fileData: ChapterFile = {
        id: Date.now() + Math.random(),
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        fileUrl: e.target?.result as string
      };

      chapter.files.push(fileData);

      const blockType = file.type === 'application/pdf' ? 'pdf' : 'resource';

      const newBlock: ContentBlock = {
        id: Date.now() + Math.random(),
        type: blockType,
        order: chapter.contentBlocks.length,
        data: fileData,
        title: file.name
      };
      chapter.contentBlocks.push(newBlock);
    };
    reader.readAsDataURL(file);
  }

  removeResource(chapterIndex: number, fileIndex: number, event: Event): void {
    event.stopPropagation();
    const chapter = this.course.chapters[chapterIndex];
    
    if (chapter.files && chapter.files[fileIndex]) {
      const fileId = chapter.files[fileIndex].id;
      chapter.files.splice(fileIndex, 1);
      
      if (chapter.contentBlocks) {
        const blockIndex = chapter.contentBlocks.findIndex((b: ContentBlock) => 
          (b.type === 'resource' || b.type === 'pdf') && (b.data as ChapterFile).id === fileId
        );
        if (blockIndex !== -1) {
          chapter.contentBlocks.splice(blockIndex, 1);
          this.reorderBlocks(chapterIndex);
        }
      }
    }
  }

  // ============== Block Reordering ==============

  moveBlockUp(chapterIndex: number, blockIndex: number): void {
    const chapter = this.course.chapters[chapterIndex];
    if (chapter.contentBlocks && blockIndex > 0) {
      const temp = chapter.contentBlocks[blockIndex];
      chapter.contentBlocks[blockIndex] = chapter.contentBlocks[blockIndex - 1];
      chapter.contentBlocks[blockIndex - 1] = temp;
      this.reorderBlocks(chapterIndex);
    }
  }

  moveBlockDown(chapterIndex: number, blockIndex: number): void {
    const chapter = this.course.chapters[chapterIndex];
    if (chapter.contentBlocks && blockIndex < chapter.contentBlocks.length - 1) {
      const temp = chapter.contentBlocks[blockIndex];
      chapter.contentBlocks[blockIndex] = chapter.contentBlocks[blockIndex + 1];
      chapter.contentBlocks[blockIndex + 1] = temp;
      this.reorderBlocks(chapterIndex);
    }
  }

  private reorderBlocks(chapterIndex: number): void {
    const chapter = this.course.chapters[chapterIndex];
    if (chapter.contentBlocks) {
      chapter.contentBlocks.forEach((block: ContentBlock, index: number) => {
        block.order = index;
      });
    }
  }

  // ============== Text Content Helper Methods ==============

  formatText(type: string): void {
    document.execCommand(type, false);
  }

  getWordCount(text: string = ''): number {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  getReadingTime(text: string = ''): string {
    if (!text) return '0 min';
    const wordsPerMinute = 200;
    const wordCount = this.getWordCount(text);
    const minutes = Math.ceil(wordCount / wordsPerMinute);
    
    if (minutes < 1) return 'Less than 1 min';
    if (minutes === 1) return '1 min';
    return `${minutes} mins`;
  }

  // ============== Helper Methods ==============

  getFileExtension(filename: string): string {
    if (!filename) return '';
    const extension = filename.split('.').pop()?.toUpperCase() || '';
    return extension;
  }

  private getFileNameFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.split('/').pop();
      return filename || urlObj.hostname;
    } catch {
      return url.substring(0, 30) + '...';
    }
  }

  // ============== Utility Methods ==============

  getTotalFiles(): number {
    let count = this.course.attachments?.length || 0;
    this.course.chapters.forEach((chapter: Chapter) => {
      if (chapter.files) count += chapter.files.length;
      if (chapter.images) count += chapter.images.length;
      if (chapter.videos) count += chapter.videos.length;
    });
    return count;
  }

  getTotalSize(): string {
    let totalBytes = 0;
    
    this.course.attachments?.forEach((f: CourseAttachment) => totalBytes += f.fileSize);
    
    this.course.chapters.forEach((chapter: Chapter) => {
      if (chapter.files) {
        chapter.files.forEach((f: ChapterFile) => totalBytes += f.fileSize);
      }
      if (chapter.images) {
        chapter.images.forEach((img: ChapterImage) => totalBytes += img.size);
      }
      if (chapter.videos) {
        chapter.videos.forEach((video: ChapterVideo) => totalBytes += video.size);
      }
    });

    return this.formatFileSize(totalBytes);
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  isFormValid(): boolean {
    return this.course.title.trim() !== '' && 
           this.course.description.trim() !== '' &&
           this.course.chapters.length > 0;
  }

  // Get blocks for display (sorted by order) with null check
  getSortedBlocks(chapter: Chapter): ContentBlock[] {
    if (!chapter || !chapter.contentBlocks) return [];
    return [...chapter.contentBlocks].sort((a, b) => a.order - b.order);
  }
}