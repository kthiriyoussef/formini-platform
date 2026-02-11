import { Component } from '@angular/core';
import { EvaluationConfig, EvaluationType } from '../models/evaluation.model';
import { EvaluationService } from '../../services/evaluation.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-evaluation-config',
  templateUrl: './evaluation-config.component.html',
  styleUrl: './evaluation-config.component.scss',
})
export class EvaluationConfigComponent {
  evaluationConfig: EvaluationConfig = {
    title: '',
    duration: 60,
    date: new Date(),
    type: 'QUIZ',
    minSuccessScore: 70,
  };

  selectedType: EvaluationType = 'QUIZ';
  minDate: string;

  constructor(
    private router: Router,
    private evaluationService: EvaluationService,
  ) {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
  }

  ngOnInit() {
    // Restaurer les données précédentes si elles existent
    const savedConfig = this.evaluationService.getCurrentEvaluation();
    if (savedConfig) {
      this.evaluationConfig = { ...savedConfig };
      this.selectedType = savedConfig.type;
    }
  }

  selectType(type: EvaluationType) {
    this.selectedType = type;
    this.evaluationConfig.type = type;
  }

  getSuccessMessage(): string {
    return `L'apprenant valide l'évaluation s'il dépasse ${this.evaluationConfig.minSuccessScore}%`;
  }

  proceedToNextStep() {
    if (!this.validateConfig()) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    this.evaluationService.setEvaluation(this.evaluationConfig);

    if (this.selectedType === 'QUIZ') {
      this.router.navigate(['/quiz/create']);
    } else {
      this.router.navigate(['/exam/create']);
    }
  }

  private validateConfig(): boolean {
    return (
      !!this.evaluationConfig.title.trim() &&
      this.evaluationConfig.duration > 0 &&
      !!this.evaluationConfig.date
    );
  }
}
