import { Component, OnInit } from '@angular/core';
import { Exam, ExamQuestion } from '../models/exam.model';
import { Router } from '@angular/router';
import { EvaluationService } from '../../services/evaluation.service';

@Component({
  selector: 'app-exam-create',
  templateUrl: './exam-create.component.html',
  styleUrl: './exam-create.component.scss',
})
export class ExamCreateComponent implements OnInit {
  exam: Exam = {
    config: null,
    questions: [],
  };

  currentQuestion: ExamQuestion = {
    id: 0,
    question: '',
    answerCorrection: '',
    points: 3,
  };

  totalPoints: number = 0;
  questionCount: number = 0;

  constructor(
    private evaluationService: EvaluationService,
    private router: Router,
  ) {}

  ngOnInit() {
    const config = this.evaluationService.getCurrentEvaluation();
    if (!config) {
      this.router.navigate(['/evaluation/create']);
      return;
    }

    this.exam.config = config;
    console.log('Exam config loaded:', config);
  }

  addQuestion() {
    if (this.validateCurrentQuestion()) {
      const newQuestion: ExamQuestion = {
        id: this.exam.questions.length + 1,
        question: this.currentQuestion.question,
        answerCorrection: this.currentQuestion.answerCorrection,
        points: this.currentQuestion.points,
      };

      this.exam.questions.push(newQuestion);
      this.updateStats();
      this.resetCurrentQuestion();
    }
  }

  removeQuestion(questionId: number) {
    this.exam.questions = this.exam.questions.filter(
      (q) => q.id !== questionId,
    );
    // Re-index questions
    this.exam.questions.forEach((q, index) => {
      q.id = index + 1;
    });
    this.updateStats();
  }

  updateQuestionPoints(questionId: number, points: number) {
    const question = this.exam.questions.find((q) => q.id === questionId);
    if (question) {
      question.points = points;
      this.updateStats();
    }
  }

  duplicateQuestion(question: ExamQuestion) {
    const duplicatedQuestion: ExamQuestion = {
      id: this.exam.questions.length + 1,
      question: question.question + ' (Copie)',
      answerCorrection: question.answerCorrection,
      points: question.points,
    };

    this.exam.questions.push(duplicatedQuestion);
    this.updateStats();
  }

  updateStats() {
    this.totalPoints = this.exam.questions.reduce(
      (sum, q) => sum + q.points,
      0,
    );
    this.questionCount = this.exam.questions.length;
  }

  getQuestionNumber(questionId: number): string {
    return `Question ${questionId}`;
  }

  saveExam() {
    if (this.validateExam()) {
      // Format attendu pour ExamQuestions
      const formattedQuestions = this.exam.questions.map((q) => ({
        question: q.question,
        trainerCorrection: q.answerCorrection, // On mappe vers le champ backend
        points: q.points,
      }));

      this.evaluationService
        .saveCompleteEvaluation(formattedQuestions)
        .subscribe({
          next: () => {
            alert('Examen enregistré avec succès !');
            this.evaluationService.clear();
            this.router.navigate(['/dashboard']);
          },
        });
    }
  }

  goBack() {
    this.router.navigate(['/evaluation/create']);
  }

  private validateCurrentQuestion(): boolean {
    const hasQuestion = this.currentQuestion.question.trim() !== '';
    const hasCorrection = this.currentQuestion.answerCorrection.trim() !== '';

    if (!hasQuestion) {
      alert('Veuillez saisir une question');
      return false;
    }

    if (!hasCorrection) {
      alert('Veuillez fournir une réponse correcte');
      return false;
    }

    return true;
  }

  private validateExam(): boolean {
    if (this.exam.questions.length === 0) {
      alert('Veuillez ajouter au moins une question');
      return false;
    }

    return true;
  }

  private resetCurrentQuestion() {
    this.currentQuestion = {
      id: 0,
      question: '',
      answerCorrection: '',
      points: 3,
    };
  }

  // Formater la date pour l'affichage
  formatDate(date: Date): string {
    if (!date) return 'Non défini';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  // Calculer le score minimum requis
  getMinRequiredPoints(): number {
    const minScore = this.exam.config?.minSuccessScore || 70;
    return Math.ceil((this.totalPoints * minScore) / 100);
  }
}
