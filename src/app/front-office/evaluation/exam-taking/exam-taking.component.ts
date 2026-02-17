import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  Inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EvaluationService } from '../../services/evaluation.service';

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
  exam: Exam | null = null;
  examId: string | null = null;
  currentIndex: number = 0;
  studentAnswers: StudentAnswer[] = [];


  remainingTime: number = 0;
  timerInterval: any;
  timePercentage: number = 100;
  isLoading: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private evaluationService: EvaluationService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit() {
    this.examId = this.route.snapshot.paramMap.get('id');
    if (this.examId) {
      this.loadExam(this.examId);
    }
  }

  ngOnDestroy() {
    this.clearTimer();
  }

  loadExam(id: string) {
    this.isLoading = true;
    this.evaluationService.getEvaluationById(id).subscribe({
      next: (data) => {
        // Uniquement pour le type EXAM
        this.exam = {
          id: data.id,
          title: data.title,
          duration: data.duration,
          questions: data.examQuestions || [], // On ne prend que les questions d'examen
        };

        if (this.exam && this.exam.questions.length > 0) {
          this.remainingTime = this.exam.duration * 60;
          this.loadSavedAnswers();
          this.startTimer();
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur API:', err);
        this.isLoading = false;
      },
    });
  }

  loadSavedAnswers() {
    if (isPlatformBrowser(this.platformId) && this.exam && this.examId) {
      const saved = localStorage.getItem(`exam_${this.examId}_answers`);
      if (saved) {
        this.studentAnswers = JSON.parse(saved);
      } else {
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
        this.timePercentage =
          (this.remainingTime / (this.exam!.duration * 60)) * 100;
      } else {
        this.submitExam();
      }
    }, 1000);
  }

  clearTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  getCurrentAnswer(): string {
    if (!this.exam) return '';
    const currentQuestion = this.exam.questions[this.currentIndex];
    return (
      this.studentAnswers.find((a) => a.questionId === currentQuestion.id)
        ?.answer || ''
    );
  }

  updateAnswer(event: Event) {
    if (!this.exam) return;
    const value = (event.target as HTMLTextAreaElement).value;
    const currentQuestion = this.exam.questions[this.currentIndex];
    const answerObj = this.studentAnswers.find(
      (a) => a.questionId === currentQuestion.id,
    );

    if (answerObj) {
      answerObj.answer = value;
      this.saveAnswers();
    }
  }

  isQuestionAnswered(questionId: number): boolean {
    const answer = this.studentAnswers.find((a) => a.questionId === questionId);
    return !!answer && answer.answer.trim().length > 0;
  }

  getAnsweredCount(): number {
    return this.studentAnswers.filter((a) => a.answer.trim().length > 0).length;
  }

  // Navigation simplifiée
  goToQuestion(index: number) {
    this.currentIndex = index;
  }
  previousQuestion() {
    if (this.currentIndex > 0) this.currentIndex--;
  }
  nextQuestion() {
    if (this.currentIndex < (this.exam?.questions.length || 0) - 1) {
      this.currentIndex++;
    } else {
      this.confirmSubmit();
    }
  }

  confirmSubmit() {
    if (
      isPlatformBrowser(this.platformId) &&
      window.confirm("Voulez-vous vraiment terminer l'examen ?")
    ) {
      this.submitExam();
    }
  }

  submitExam() {
    this.clearTimer();

    if (!this.examId || !this.exam) return;

    // 1. Préparer le payload pour le backend
    // On mappe les réponses locales vers le modèle Java LearnerExamAnswer
    const answersToSubmit = this.studentAnswers.map((ans) => ({
      learnerId: 1, // À remplacer plus tard par l'ID de l'utilisateur connecté
      answerOfLearner: ans.answer,
      question: { id: ans.questionId }, // On envoie l'objet avec l'ID pour le mapping JPA @ManyToOne
      responseDate: new Date().toISOString(),
    }));

    // 2. Appel au service pour sauvegarder dans la DB
    this.evaluationService.saveExamAnswers(answersToSubmit).subscribe({
      next: (response) => {
        console.log('Examen sauvegardé avec succès', response);

        // 3. Nettoyer le localStorage uniquement après succès
        if (isPlatformBrowser(this.platformId)) {
          localStorage.removeItem(`exam_${this.examId}_answers`);
        }

        // 4. Redirection vers le dashboard ou une page de succès
        alert('Votre examen a été soumis avec succès !');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        console.error('Erreur lors de la soumission', err);
        alert(
          "Une erreur est survenue lors de l'envoi. Vos réponses sont conservées localement.",
        );
      },
    });
  }

  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  getTimerColor(): string {
    return this.timePercentage > 20 ? 'normal' : 'danger';
  }

  isLastQuestion(): boolean {
    return !!this.exam && this.currentIndex === this.exam.questions.length - 1;
  }
}
