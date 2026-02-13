import { Component } from '@angular/core';
import { Quiz, QuizQuestion } from '../models/quiz.model';
import { EvaluationService } from '../../services/evaluation.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-quiz-create',
  templateUrl: './quiz-create.component.html',
  styleUrl: './quiz-create.component.scss',
})
export class QuizCreateComponent {
  quiz: Quiz = {
    config: null,
    questions: [],
  };

  currentQuestion: QuizQuestion = {
    id: 0,
    question: '',
    points: 10,
    answers: [
      { id: 1, text: '', isCorrect: false },
      { id: 2, text: '', isCorrect: false },
      { id: 3, text: '', isCorrect: false },
      { id: 4, text: '', isCorrect: false },
    ],
    explanation: '',
  };

  newAnswerText: string = '';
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

    this.quiz.config = config;
    console.log('Quiz config loaded:', config);
  }

  addQuestion() {
    if (this.validateCurrentQuestion()) {
      const newQuestion: QuizQuestion = {
        id: this.quiz.questions.length + 1,
        question: this.currentQuestion.question,
        points: this.currentQuestion.points,
        answers: this.currentQuestion.answers
          .filter((answer) => answer.text.trim() !== '')
          .map((answer, index) => ({
            ...answer,
            id: index + 1,
          })),
        explanation: this.currentQuestion.explanation,
      };

      this.quiz.questions.push(newQuestion);
      this.updateStats();
      this.resetCurrentQuestion();
    }
  }

  removeQuestion(questionId: number) {
    this.quiz.questions = this.quiz.questions.filter(
      (q) => q.id !== questionId,
    );
    // Re-index questions
    this.quiz.questions.forEach((q, index) => {
      q.id = index + 1;
    });
    this.updateStats();
  }

  addAnswer() {
    if (this.newAnswerText.trim()) {
      const newAnswerId = this.currentQuestion.answers.length + 1;
      this.currentQuestion.answers.push({
        id: newAnswerId,
        text: this.newAnswerText,
        isCorrect: false,
      });
      this.newAnswerText = '';
    }
  }

  removeAnswer(answerId: number) {
    if (this.currentQuestion.answers.length > 2) {
      this.currentQuestion.answers = this.currentQuestion.answers.filter(
        (answer) => answer.id !== answerId,
      );
    }
  }

  setCorrectAnswer(answerId: number) {
    const answer = this.currentQuestion.answers.find((a) => a.id === answerId);
    if (answer) {
      answer.isCorrect = !answer.isCorrect;
    }
  }

  duplicateQuestion(question: QuizQuestion) {
    const duplicatedQuestion: QuizQuestion = {
      id: this.quiz.questions.length + 1,
      question: question.question + ' (Copie)',
      points: question.points,
      answers: question.answers.map((answer) => ({ ...answer })),
      explanation: question.explanation,
    };

    this.quiz.questions.push(duplicatedQuestion);
    this.updateStats();
  }

  updateStats() {
    this.totalPoints = this.quiz.questions.reduce(
      (sum, q) => sum + q.points,
      0,
    );
    this.questionCount = this.quiz.questions.length;
  }

  getQuestionNumber(questionId: number): string {
    return `Question ${questionId}`;
  }
///////////////////////////save quiz/////////////////////////////////
  saveQuiz() {
    if (this.validateQuiz()) {
      // Transformer les questions pour le format Backend (QuizzAnswer)
      const formattedQuestions = this.quiz.questions.map((q) => ({
        question: q.question,
        points: q.points,
        quizzAnswers: q.answers.map((a) => ({
          answer: a.text,
          isCorrect: a.isCorrect,
        })),
      }));

      this.evaluationService
        .saveCompleteEvaluation(formattedQuestions)
        .subscribe({
          next: () => {
            alert('Quiz enregistré avec succès dans la base de données !');
            this.evaluationService.clear();
            this.router.navigate(['/dashboard']);
          },
          error: (err) => alert('Erreur serveur : ' + err.message),
        });
    }
  }

  goBack() {
    this.router.navigate(['/evaluation/create']);
  }

  private validateCurrentQuestion(): boolean {
    const hasQuestion = this.currentQuestion.question.trim() !== '';
    const hasAnswers =
      this.currentQuestion.answers.filter((a) => a.text.trim() !== '').length >=
      2;
    const hasCorrectAnswer = this.currentQuestion.answers.some(
      (a) => a.isCorrect,
    );

    if (!hasQuestion) {
      alert('Veuillez saisir une question');
      return false;
    }

    if (!hasAnswers) {
      alert('Veuillez ajouter au moins 2 réponses');
      return false;
    }

    if (!hasCorrectAnswer) {
      alert('Veuillez sélectionner au moins une réponse correcte');
      return false;
    }

    return true;
  }

  private validateQuiz(): boolean {
    if (this.quiz.questions.length === 0) {
      alert('Veuillez ajouter au moins une question');
      return false;
    }

    return true;
  }

  private resetCurrentQuestion() {
    this.currentQuestion = {
      id: 0,
      question: '',
      points: 10,
      answers: [
        { id: 1, text: '', isCorrect: false },
        { id: 2, text: '', isCorrect: false },
        { id: 3, text: '', isCorrect: false },
        { id: 4, text: '', isCorrect: false },
      ],
      explanation: '',
    };
    this.newAnswerText = '';
  }

  getCorrectAnswersCount(question: QuizQuestion): number {
    return question.answers.filter((answer) => answer.isCorrect).length;
  }

  getAnswerLetter(index: number): string {
    return String.fromCharCode(65 + index); // A, B, C, D, etc.
  }
}
