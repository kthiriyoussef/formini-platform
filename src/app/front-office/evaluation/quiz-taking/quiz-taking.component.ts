import { isPlatformBrowser } from '@angular/common';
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

  // Timer
  remainingTime: number = 0;
  timerInterval: any;
  timePercentage: number = 100;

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
  }

  loadQuiz(id: string) {
    this.isLoading = true;

    this.evaluationService.getEvaluationById(id).subscribe({
      next: (data) => {
        // On transforme le format JSON du backend vers l'interface frontend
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
              text: a.answer, // Backend 'answer' -> Frontend 'text'
              isCorrect: a.isCorrect,
            })),
          })),
        };

        if (this.quiz) {
          this.remainingTime = this.quiz.duration * 60;
          this.loadSavedAnswers();
          this.startTimer();
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement du quiz', err);
        this.isLoading = false;
        alert(
          'Impossible de charger le quiz. Vérifiez votre connexion au serveur.',
        );
      },
    });
  }

  loadSavedAnswers() {
    if (isPlatformBrowser(this.platformId) && this.quiz && this.quizId) {
      const saved = localStorage.getItem(`quiz_${this.quizId}_answers`);
      if (saved) {
        this.studentAnswers = JSON.parse(saved);
      } else if (this.quiz) {
        // Initialiser les réponses vides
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
          this.timePercentage =
            (this.remainingTime / (this.quiz.duration * 60)) * 100;
        }
      } else {
        // Temps écoulé - soumettre automatiquement
        this.submitQuiz();
      }
    }, 1000);
  }

  clearTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  getCurrentAnswer(): number | null {
    if (!this.quiz) return null;
    const currentQuestion = this.quiz.questions[this.currentIndex];
    const answer = this.studentAnswers.find(
      (a) => a.questionId === currentQuestion.id,
    );
    return answer?.selectedAnswerId ?? null;
  }

  selectAnswer(answerId: number) {
    if (!this.quiz) return;

    const currentQuestion = this.quiz.questions[this.currentIndex];
    const existingIndex = this.studentAnswers.findIndex(
      (a) => a.questionId === currentQuestion.id,
    );

    if (existingIndex >= 0) {
      this.studentAnswers[existingIndex].selectedAnswerId = answerId;
    } else {
      this.studentAnswers.push({
        questionId: currentQuestion.id,
        selectedAnswerId: answerId,
      });
    }

    this.saveAnswers();
  }

  isQuestionAnswered(questionId: number): boolean {
    const answer = this.studentAnswers.find((a) => a.questionId === questionId);
    return answer ? answer.selectedAnswerId !== null : false;
  }

  getAnsweredCount(): number {
    if (!this.quiz) return 0;
    return this.quiz.questions.filter((q) => this.isQuestionAnswered(q.id))
      .length;
  }

  getAnswerLetter(index: number): string {
    return String.fromCharCode(65 + index); // A, B, C, D, ...
  }

  goToQuestion(index: number) {
    if (this.quiz && index >= 0 && index < this.quiz.questions.length) {
      this.currentIndex = index;
    }
  }

  previousQuestion() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
    }
  }

  nextQuestion() {
    if (!this.quiz) return;

    if (this.currentIndex < this.quiz.questions.length - 1) {
      this.currentIndex++;
    } else {
      // Dernière question - ouvrir la confirmation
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

    this.isLoading = true; // Activer le loader pendant le calcul backend

    const answersToSubmit = this.studentAnswers.map((ans) => ({
      learnerId: 1, // À dynamiser avec ton service User/Auth
      question: { id: ans.questionId },
      selectedAnswer: { id: ans.selectedAnswerId },
      responseDate: new Date().toISOString(),
    }));

    this.evaluationService.saveQuizAnswers(answersToSubmit).subscribe({
      next: (result: QuizResult) => {
        console.log('Résultat du quiz:', result);
        this.isLoading = false;

        // Nettoyage du cache local
        if (isPlatformBrowser(this.platformId)) {
          localStorage.removeItem(`quiz_${this.quizId}_answers`);
        }

        // Affichage stylisé du résultat
        const statusIcon = result.success ? '🎉' : '📚';
        const statusMsg = result.success
          ? 'Félicitations, vous avez réussi !'
          : 'Continuez vos efforts, vous y êtes presque.';

        alert(
          `${statusIcon} ${statusMsg}\n\n` +
            `Votre Score : ${result.percentage}%\n` +
            `Points obtenus : ${result.score} points`,
        );
        this.router.navigate(['/evaluation-result'], { state: { result: result } });
       // this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Erreur de soumission:', err);
        alert(
          'Une erreur est survenue lors de la correction. Vos réponses ont peut-être été enregistrées, contactez un administrateur.',
        );
      },
    });
  }

  formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
  }

  getTimerColor(): string {
    if (this.timePercentage > 50) return 'normal';
    if (this.timePercentage > 20) return 'warning';
    return 'danger';
  }

  isLastQuestion(): boolean {
    return this.quiz
      ? this.currentIndex === this.quiz.questions.length - 1
      : false;
  }
}
