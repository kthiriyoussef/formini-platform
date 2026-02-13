import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { EvaluationConfig } from '../evaluation/models/evaluation.model';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root',
})
export class EvaluationService {
  private apiUrl = 'http://localhost:8080/evaluations';
  private currentEvaluation = new BehaviorSubject<EvaluationConfig | null>(
    null,
  );

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private http: HttpClient,
  ) {}

  setEvaluation(config: EvaluationConfig) {
    this.currentEvaluation.next(config);
    // On vérifie si on est dans le navigateur avant d'écrire
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('pending_evaluation', JSON.stringify(config));
    }
  }
  getCurrentEvaluation(): EvaluationConfig | null {
    if (this.currentEvaluation.value) return this.currentEvaluation.value;

    // On vérifie si on est dans le navigateur avant de lire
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
  clear() {
    this.currentEvaluation.next(null);
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem('pending_evaluation');
    }
  }

  saveCompleteEvaluation(questions: any[]): Observable<any> {
    const config = this.getCurrentEvaluation();
    if (!config) throw new Error('Configuration manquante');

    const formattedDate =
      config.date instanceof Date
        ? config.date.toISOString().slice(0, 16)
        : config.date;

    const payload = {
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

  getAllEvaluations(): Observable<EvaluationConfig[]> {
    return this.http.get<EvaluationConfig[]>(this.apiUrl);
  }

  deleteEvaluation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
