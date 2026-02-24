import { isPlatformBrowser, DatePipe } from '@angular/common';
import {
  Component,
  Inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  EvaluationService,
  QuizResult,
} from '../../services/evaluation.service';

interface QuizAnswer {
  id: number;
  text: string;
  isCorrect: boolean;
}

interface QuizQuestion {
  id: number;
  question: string;
  points: number;
  answers: QuizAnswer[];
  explanation?: string;
}

interface Quiz {
  id: number;
  title: string;
  duration: number;
  questions: QuizQuestion[];
  minSuccessScore: number;
}

interface StudentAnswer {
  questionId: number;
  selectedAnswerId: number | null;
}

type AccessStatus = 'WAITING' | 'AUTHORIZED' | 'EXPIRED' | 'LOADING';

@Component({
  selector: 'app-quiz-taking',
  templateUrl: './quiz-taking.component.html',
  styleUrl: './quiz-taking.component.scss',
})
export class QuizTakingComponent implements OnInit, OnDestroy {
  // Données du quiz
  quiz: Quiz | null = null;
  quizId: string | null = null;

  // État du quiz
  currentIndex: number = 0;
  studentAnswers: StudentAnswer[] = [];

  // Timer Quiz en cours
  remainingTime: number = 0;
  timerInterval: any;
  timePercentage: number = 100;

  // Gestion des accès et temps d'attente
  accessStatus: AccessStatus = 'LOADING';
  startTime: Date | null = null;
  timeUntilStart: number = 0; // en secondes
  waitingInterval: any;

  // Loading state
  isLoading: boolean = true;

  constructor(
    private evaluationService: EvaluationService,
    private route: ActivatedRoute,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit() {
    this.quizId = this.route.snapshot.paramMap.get('id');
    if (this.quizId) {
      this.loadQuiz(this.quizId);
    }
  }

  ngOnDestroy() {
    this.clearTimer();
    if (this.waitingInterval) clearInterval(this.waitingInterval);
  }

  loadQuiz(id: string) {
    this.isLoading = true;
    this.accessStatus = 'LOADING';

    this.evaluationService.getEvaluationById(id).subscribe({
      next: (data) => {
        const now = new Date();
        this.startTime = new Date(data.date);
        const endTime = new Date(this.startTime.getTime() + data.duration * 60000);

        // 1. Cas : Trop tôt
        if (now < this.startTime) {
          this.accessStatus = 'WAITING';
          this.timeUntilStart = Math.floor((this.startTime.getTime() - now.getTime()) / 1000);
          this.startWaitingTimer();
          this.isLoading = false;
          return;
        }

        // 2. Cas : Trop tard
        if (now > endTime) {
          this.accessStatus = 'EXPIRED';
          this.isLoading = false;
          return;
        }

        // 3. Cas : Autorisé
        this.accessStatus = 'AUTHORIZED';
        this.quiz = {
          id: data.id,
          title: data.title,
          duration: data.duration,
          minSuccessScore: data.minSuccessScore,
          questions: data.quizzQuestions.map((q: any) => ({
            id: q.id,
            question: q.question,
            points: q.points,
            answers: q.quizzAnswers.map((a: any) => ({
              id: a.id,
              text: a.answer,
              isCorrect: a.isCorrect,
            })),
          })),
        };

        if (this.quiz) {
          const secondsRemaining = Math.floor((endTime.getTime() - now.getTime()) / 1000);
          this.remainingTime = Math.min(secondsRemaining, data.duration * 60);
          
          this.loadSavedAnswers();
          this.startTimer();
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement du quiz', err);
        this.isLoading = false;
        this.accessStatus = 'EXPIRED'; // Par défaut si erreur de récupération
      },
    });
  }

  startWaitingTimer() {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.waitingInterval) clearInterval(this.waitingInterval);

    this.waitingInterval = setInterval(() => {
      if (this.timeUntilStart > 0) {
        this.timeUntilStart--;
      } else {
        clearInterval(this.waitingInterval);
        this.loadQuiz(this.quizId!); // On rafraîchit pour lancer le quiz
      }
    }, 1000);
  }

  loadSavedAnswers() {
    if (isPlatformBrowser(this.platformId) && this.quiz && this.quizId) {
      const saved = localStorage.getItem(`quiz_${this.quizId}_answers`);
      if (saved) {
        this.studentAnswers = JSON.parse(saved);
      } else if (this.quiz) {
        this.studentAnswers = this.quiz.questions.map((q) => ({
          questionId: q.id,
          selectedAnswerId: null,
        }));
      }
    }
  }

  saveAnswers() {
    if (isPlatformBrowser(this.platformId) && this.quizId) {
      localStorage.setItem(
        `quiz_${this.quizId}_answers`,
        JSON.stringify(this.studentAnswers),
      );
    }
  }

  startTimer() {
    if (!isPlatformBrowser(this.platformId) || !this.quiz) return;
    this.timerInterval = setInterval(() => {
      if (this.remainingTime > 0) {
        this.remainingTime--;
        if (this.quiz) {
          this.timePercentage = (this.remainingTime / (this.quiz.duration * 60)) * 100;
        }
      } else {
        this.submitQuiz();
      }
    }, 1000);
  }

  clearTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  getCurrentAnswer(): number | null {
    if (!this.quiz) return null;
    const currentQuestion = this.quiz.questions[this.currentIndex];
    const answer = this.studentAnswers.find((a) => a.questionId === currentQuestion.id);
    return answer?.selectedAnswerId ?? null;
  }

  selectAnswer(answerId: number) {
    if (!this.quiz) return;
    const currentQuestion = this.quiz.questions[this.currentIndex];
    const existingIndex = this.studentAnswers.findIndex((a) => a.questionId === currentQuestion.id);

    if (existingIndex >= 0) {
      this.studentAnswers[existingIndex].selectedAnswerId = answerId;
    } else {
      this.studentAnswers.push({ questionId: currentQuestion.id, selectedAnswerId: answerId });
    }
    this.saveAnswers();
  }

  isQuestionAnswered(questionId: number): boolean {
    const answer = this.studentAnswers.find((a) => a.questionId === questionId);
    return answer ? answer.selectedAnswerId !== null : false;
  }

  getAnsweredCount(): number {
    if (!this.quiz) return 0;
    return this.quiz.questions.filter((q) => this.isQuestionAnswered(q.id)).length;
  }

  getAnswerLetter(index: number): string {
    return String.fromCharCode(65 + index);
  }

  goToQuestion(index: number) {
    if (this.quiz && index >= 0 && index < this.quiz.questions.length) {
      this.currentIndex = index;
    }
  }

  previousQuestion() {
    if (this.currentIndex > 0) this.currentIndex--;
  }

  nextQuestion() {
    if (!this.quiz) return;
    if (this.currentIndex < this.quiz.questions.length - 1) {
      this.currentIndex++;
    } else {
      this.confirmSubmit();
    }
  }

  confirmSubmit() {
    if (!this.quiz) return;
    if (isPlatformBrowser(this.platformId)) {
      const answeredCount = this.getAnsweredCount();
      const totalQuestions = this.quiz.questions.length;
      const confirmMessage = `Vous avez répondu à ${answeredCount}/${totalQuestions} questions.\nVoulez-vous vraiment terminer le quiz ?`;
      if (window.confirm(confirmMessage)) {
        this.submitQuiz();
      }
    }
  }

  submitQuiz() {
    this.clearTimer();
    if (!this.quizId || !this.quiz) return;
    this.isLoading = true;

    const answersToSubmit = this.studentAnswers.map((ans) => ({
      learnerId: 1,
      question: { id: ans.questionId },
      selectedAnswer: { id: ans.selectedAnswerId },
      responseDate: new Date().toISOString(),
    }));

    this.evaluationService.saveQuizAnswers(answersToSubmit).subscribe({
      next: (result: QuizResult) => {
        this.isLoading = false;
        if (isPlatformBrowser(this.platformId)) {
          localStorage.removeItem(`quiz_${this.quizId}_answers`);
        }
        this.router.navigate(['/evaluation-result'], { state: { result: result } });
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Erreur de soumission:', err);
        alert('Une erreur est survenue lors de la soumission.');
      },
    });
  }

  formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  getTimerColor(): string {
    if (this.timePercentage > 50) return 'normal';
    if (this.timePercentage > 20) return 'warning';
    return 'danger';
  }

  isLastQuestion(): boolean {
    return this.quiz ? this.currentIndex === this.quiz.questions.length - 1 : false;
  }
}