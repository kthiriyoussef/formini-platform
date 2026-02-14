export interface Content {
  id: number;
  imageUrl: string;
  videoUrl: string;
  contentText: string;
  files?: ContentFile[];
}

export interface ContentFile {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  uploadedAt: Date;
}