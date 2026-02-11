import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { EvaluationConfig } from '../evaluation/models/evaluation.model';

@Injectable({
  providedIn: 'root'
})
export class EvaluationService {

 private currentEvaluation = new BehaviorSubject<EvaluationConfig | null>(null);
  currentEvaluation$ = this.currentEvaluation.asObservable();

  setEvaluation(config: EvaluationConfig) {
    this.currentEvaluation.next(config);
  }

  getCurrentEvaluation(): EvaluationConfig | null {
    return this.currentEvaluation.value;
  }

  clearEvaluation() {
    this.currentEvaluation.next(null);
  }
}
