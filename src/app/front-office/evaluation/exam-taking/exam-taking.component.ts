import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  Inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
interface ExamQuestion {
  id: number;
  question: string;
  points: number;
}

interface Exam {
  id: number;
  title: string;
  duration: number;
  questions: ExamQuestion[];
}

interface StudentAnswer {
  questionId: number;
  answer: string;
}
@Component({
  selector: 'app-exam-taking',
  templateUrl: './exam-taking.component.html',
  styleUrl: './exam-taking.component.scss',
})
export class ExamTakingComponent implements OnInit, OnDestroy {
  // Données de l'examen
  exam: Exam | null = null;
  examId: string | null = null;

  // État de l'examen
  currentIndex: number = 0;
  studentAnswers: StudentAnswer[] = [];

  // Timer
  remainingTime: number = 0;
  timerInterval: any;
  timePercentage: number = 100;

  // Loading state
  isLoading: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit() {
    this.examId = '1';
    // this.route.snapshot.paramMap.get('id');

    if (this.examId) {
      this.loadExam(this.examId);
    }
  }

  ngOnDestroy() {
    this.clearTimer();
  }

  loadExam(id: string) {
    // Simuler un appel API - À remplacer par votre service réel
    setTimeout(() => {
      // Données mockées
      this.exam = {
        id: 1,
        title: 'Examen de Mathématiques - Analyse',
        duration: 60, // 60 minutes
        questions: [
          {
            id: 1,
            question:
              "Expliquez le théorème fondamental de l'analyse et donnez un exemple d'application.",
            points: 10,
          },
          {
            id: 2,
            question:
              'Démontrez que la fonction exponentielle est dérivable sur ℝ et calculez sa dérivée.',
            points: 15,
          },
          {
            id: 3,
            question:
              "Qu'est-ce qu'une suite convergente ? Donnez la définition précise et un exemple.",
            points: 8,
          },
          {
            id: 4,
            question:
              'Calculez la limite suivante : lim(x→0) sin(x)/x. Justifiez votre réponse.',
            points: 12,
          },
          {
            id: 5,
            question:
              'Enoncez et démontrez le théorème des valeurs intermédiaires.',
            points: 15,
          },
        ],
      };

      // Initialiser le timer
      if (this.exam) {
        this.remainingTime = this.exam.duration * 60; // Convertir en secondes
      }

      // Charger les réponses sauvegardées
      this.loadSavedAnswers();

      // Démarrer le timer
      this.startTimer();

      this.isLoading = false;
    }, 500);
  }

  loadSavedAnswers() {
    if (isPlatformBrowser(this.platformId) && this.exam && this.examId) {
      const saved = localStorage.getItem(`exam_${this.examId}_answers`);
      if (saved) {
        this.studentAnswers = JSON.parse(saved);
      } else if (this.exam) {
        // Initialiser les réponses vides
        this.studentAnswers = this.exam.questions.map((q) => ({
          questionId: q.id,
          answer: '',
        }));
      }
    }
  }

  saveAnswers() {
    if (isPlatformBrowser(this.platformId) && this.examId) {
      localStorage.setItem(
        `exam_${this.examId}_answers`,
        JSON.stringify(this.studentAnswers),
      );
    }
  }

  startTimer() {
    if (!isPlatformBrowser(this.platformId) || !this.exam) return;

    this.timerInterval = setInterval(() => {
      if (this.remainingTime > 0) {
        this.remainingTime--;
        if (this.exam) {
          this.timePercentage =
            (this.remainingTime / (this.exam.duration * 60)) * 100;
        }
      } else {
        // Temps écoulé - soumettre automatiquement
        this.submitExam();
      }
    }, 1000);
  }

  clearTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  getCurrentAnswer(): string {
    if (!this.exam) return '';
    const currentQuestion = this.exam.questions[this.currentIndex];
    const answer = this.studentAnswers.find(
      (a) => a.questionId === currentQuestion.id,
    );
    return answer?.answer || '';
  }

  // ✅ CORRECTION: Typage explicite de l'événement
  updateAnswer(event: Event) {
    if (!this.exam) return;

    const textarea = event.target as HTMLTextAreaElement;
    const value = textarea.value;

    const currentQuestion = this.exam.questions[this.currentIndex];
    const existingIndex = this.studentAnswers.findIndex(
      (a) => a.questionId === currentQuestion.id,
    );

    if (existingIndex >= 0) {
      this.studentAnswers[existingIndex].answer = value;
    } else {
      this.studentAnswers.push({
        questionId: currentQuestion.id,
        answer: value,
      });
    }

    this.saveAnswers();
  }

  isQuestionAnswered(questionId: number): boolean {
    const answer = this.studentAnswers.find((a) => a.questionId === questionId);
    return answer ? answer.answer.trim().length > 0 : false;
  }

  getAnsweredCount(): number {
    if (!this.exam) return 0;
    return this.exam.questions.filter((q) => this.isQuestionAnswered(q.id))
      .length;
  }

  goToQuestion(index: number) {
    if (this.exam && index >= 0 && index < this.exam.questions.length) {
      this.currentIndex = index;
    }
  }

  previousQuestion() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
    }
  }

  nextQuestion() {
    if (!this.exam) return;

    if (this.currentIndex < this.exam.questions.length - 1) {
      this.currentIndex++;
    } else {
      // Dernière question - ouvrir la confirmation
      this.confirmSubmit();
    }
  }

  confirmSubmit() {
    if (!this.exam) return;

    if (isPlatformBrowser(this.platformId)) {
      const answeredCount = this.getAnsweredCount();
      const totalQuestions = this.exam.questions.length;

      const confirmMessage = `Vous avez répondu à ${answeredCount}/${totalQuestions} questions.\nVoulez-vous vraiment terminer l'examen ?`;

      if (window.confirm(confirmMessage)) {
        this.submitExam();
      }
    }
  }

  submitExam() {
    this.clearTimer();

    // Logique de soumission
    console.log('Examen soumis', {
      examId: this.examId,
      answers: this.studentAnswers,
    });

    // Nettoyer le stockage local
    if (isPlatformBrowser(this.platformId) && this.examId) {
      localStorage.removeItem(`exam_${this.examId}_answers`);
    }

    // Rediriger vers la page de résultats
    this.router.navigate(['/exam/results', this.examId]);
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
    return this.exam
      ? this.currentIndex === this.exam.questions.length - 1
      : false;
  }
}
