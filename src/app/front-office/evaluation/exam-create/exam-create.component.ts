import { Component, OnInit } from '@angular/core';
import { Exam, ExamQuestion } from '../models/exam.model';
import { ActivatedRoute, Router } from '@angular/router';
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

  isEditMode = false;
  editId: string | null = null;
  editingQuestionId: number | null = null;
  totalPoints: number = 0;
  questionCount: number = 0;

  constructor(
    private evaluationService: EvaluationService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit() {
    this.editId = this.route.snapshot.paramMap.get('id');
    const config = this.evaluationService.getCurrentEvaluation();
    if (this.editId) {
      this.isEditMode = true;
      this.evaluationService.getEvaluationById(this.editId).subscribe({
        next: (data) => {
          this.exam.config = config || data;
          this.exam.questions = data.examQuestions.map(
            (q: any, index: number) => ({
              id: index + 1,
              question: q.question,
              answerCorrection: q.trainerCorrection,
              points: q.points,
            }),
          );
          this.updateStats();
        },
      });
    } else {
      this.exam.config = config;
    }
  }

  // NOUVEAU: Charger une question dans le formulaire pour la modifier
  editQuestion(question: ExamQuestion) {
    this.editingQuestionId = question.id;
    this.currentQuestion = { ...question };
    // Scroll optionnel vers le formulaire
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  addQuestion() {
    if (this.validateCurrentQuestion()) {
      if (this.editingQuestionId !== null) {
        // MODE MODIFICATION DE QUESTION
        const index = this.exam.questions.findIndex(q => q.id === this.editingQuestionId);
        if (index !== -1) {
          this.exam.questions[index] = {
            ...this.currentQuestion,
            id: this.editingQuestionId
          };
        }
        this.editingQuestionId = null;
      } else {
        // MODE AJOUT CLASSIQUE
        const newQuestion: ExamQuestion = {
          id: this.exam.questions.length + 1,
          question: this.currentQuestion.question,
          answerCorrection: this.currentQuestion.answerCorrection,
          points: this.currentQuestion.points,
        };
        this.exam.questions.push(newQuestion);
      }

      this.updateStats();
      this.resetCurrentQuestion();
    }
  }

  removeQuestion(questionId: number) {
    this.exam.questions = this.exam.questions.filter(
      (q) => q.id !== questionId,
    );
    this.exam.questions.forEach((q, index) => {
      q.id = index + 1;
    });
    this.updateStats();
    // Si on supprime la question qu'on était en train de modifier
    if (this.editingQuestionId === questionId) {
      this.resetCurrentQuestion();
    }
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
      const formattedQuestions = this.exam.questions.map((q) => ({
        question: q.question,
        trainerCorrection: q.answerCorrection,
        points: q.points,
      }));

      const request = this.isEditMode
        ? this.evaluationService.updateCompleteEvaluation(formattedQuestions)
        : this.evaluationService.saveCompleteEvaluation(formattedQuestions);

      request.subscribe({
        next: () => {
          alert(
            this.isEditMode ? 'Mise à jour réussie !' : 'Examen enregistré !',
          );
          this.evaluationService.clear();
          this.router.navigate(['/dashboard']);
        },
        error: (err) => alert('Erreur : ' + err.message),
      });
    }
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
    this.editingQuestionId = null;
  }

  formatDate(date: Date): string {
    if (!date) return 'Non défini';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  getMinRequiredPoints(): number {
    const minScore = this.exam.config?.minSuccessScore || 70;
    return Math.ceil((this.totalPoints * minScore) / 100);
  }
}