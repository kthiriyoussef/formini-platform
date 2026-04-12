// services/recommendation.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CourseSummary } from '../courses/modules/course.model';

export interface RecommendationRequest {
  userId: string;
  level?: string;
  keywords?: string[];
}

export interface RecommendationResult {
  course: CourseSummary;
  score: number;
}

export interface FeedbackRequest {
  userId: string;
  courseId: string;
  liked: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class RecommendationService {
  private apiUrl = 'http://localhost:8085/api/recommend'; // Update with your Flask backend URL

  constructor(private http: HttpClient) {}

  getRecommendations(request: RecommendationRequest): Observable<RecommendationResult[]> {
    return this.http.post<RecommendationResult[]>(`${this.apiUrl}/recommend`, request);
  }

  sendFeedback(feedback: FeedbackRequest): Observable<any> {
    return this.http.post(`${this.apiUrl}/feedback`, feedback);
  }
}