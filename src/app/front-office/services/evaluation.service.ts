import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { EvaluationConfig } from '../evaluation/models/evaluation.model';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';

export interface QuizResult {
  score: number;
  percentage: number;
  success: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class EvaluationService {
  private answersUrl = 'http://localhost:8085/exam/answers/submit';
  private apiUrl = 'http://localhost:8085/evaluations';
  private quizAnswersUrl = 'http://localhost:8085/api/quiz-answers/submit';
  private currentEvaluation = new BehaviorSubject<EvaluationConfig | null>(
    null,
  );
  private currentEvaluationId: string | null = null;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private http: HttpClient,
  ) {}

  setEvaluation(config: EvaluationConfig, id: string | null = null) {
    this.currentEvaluation.next(config);
    this.currentEvaluationId = id;
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('pending_evaluation', JSON.stringify(config));
      if (id) sessionStorage.setItem('pending_id', id);
      else sessionStorage.removeItem('pending_id');
    }
  }

  getCurrentEvaluation(): EvaluationConfig | null {
    if (this.currentEvaluation.value) return this.currentEvaluation.value;

    if (isPlatformBrowser(this.platformId)) {
      const saved = sessionStorage.getItem('pending_evaluation');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.currentEvaluation.next(parsed);
        return parsed;
      }
    }
    return null;
  }

  getCurrentEvaluationId(): string | null {
    if (this.currentEvaluationId) return this.currentEvaluationId;
    if (isPlatformBrowser(this.platformId)) {
      return sessionStorage.getItem('pending_id');
    }
    return null;
  }
  //clear sessionStorage
  clear() {
    this.currentEvaluation.next(null);
    this.currentEvaluationId = null;
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem('pending_evaluation');
      sessionStorage.removeItem('pending_id');
    }
  }

  //save evaluation exam or quiz
  saveCompleteEvaluation(questions: any[]): Observable<any> {
    const config = this.getCurrentEvaluation();
    if (!config) throw new Error('Configuration manquante');

    const formattedDate =
      config.date instanceof Date
        ? config.date.toISOString().slice(0, 16)
        : config.date;

    const payload = {
      courseId: config.courseId,
      title: config.title,
      duration: config.duration,
      date: formattedDate,
      typeAssessment: config.type,
      minSuccessScore: config.minSuccessScore,
      quizzQuestions: config.type === 'QUIZ' ? questions : [],
      examQuestions: config.type === 'EXAM' ? questions : [],
    };

    return this.http.post(this.apiUrl, payload);
  }

  //update evaluation examin or quiz
  updateCompleteEvaluation(questions: any[]): Observable<any> {
    const config = this.getCurrentEvaluation();
    const id = this.getCurrentEvaluationId();
    if (!config || !id) throw new Error('Configuration ou ID manquant');

    const formattedDate =
      config.date instanceof Date
        ? config.date.toISOString().slice(0, 16)
        : config.date;

    const payload = {
      id: id, // Très important pour l'Update JPA
      title: config.title,
      duration: config.duration,
      date: formattedDate,
      typeAssessment: config.type,
      minSuccessScore: config.minSuccessScore,
      quizzQuestions: config.type === 'QUIZ' ? questions : [],
      examQuestions: config.type === 'EXAM' ? questions : [],
    };

    return this.http.put(`${this.apiUrl}/${id}`, payload);
  }

  //get list evaluations
  getAllEvaluations(): Observable<EvaluationConfig[]> {
    return this.http.get<EvaluationConfig[]>(this.apiUrl);
  }

  //delete evaluation
  deleteEvaluation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
  //get evaluation by id
  getEvaluationById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  saveExamAnswers(answers: any[]): Observable<any> {
    return this.http.post(this.answersUrl, answers);
  }

  saveQuizAnswers(answers: any[]): Observable<QuizResult> {
    return this.http.post<QuizResult>(this.quizAnswersUrl, answers);
  }
}
