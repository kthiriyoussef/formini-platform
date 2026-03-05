import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { UserService } from '../../../services/user.service';
import { SessionStatus } from '../../models/session';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-session-form',
  templateUrl: './session-form.component.html',
  styleUrls: ['./session-form.component.scss'],
  providers: [UserService]
})
export class SessionFormComponent implements OnInit {
  sessionForm!: FormGroup;
  isEditMode: boolean = false;
  sessionId: number | null = null;
  isSubmitting: boolean = false;
  statusMessage: string = '';
  statusType: 'success' | 'error' | 'warning' = 'success';
  
  // Course and trainer
  courseId: number = 1;
  trainerId: string | null = null;
  
  // Availability checks
  checkingAvailability: boolean = false;
  isTrainerAvailable: boolean = true;
  isOverloaded: boolean = false;

  // Date validation
  minDate: string = '';
  dateError: boolean = false;

  // Enum exposé pour le template
  SessionStatus = SessionStatus;

  // Mapping frontend -> backend
  private readonly backendStatusMap: Record<SessionStatus, string> = {
    [SessionStatus.PLANNED]: 'PLANNED',
    [SessionStatus.ONGOING]: 'ONGOING',
    [SessionStatus.COMPLETED]: 'COMPLETED',
    [SessionStatus.CANCELLED]: 'CANCELED'
  };

  // Mapping backend -> frontend
  private readonly frontendStatusMap: Record<string, SessionStatus> = {
    'PLANNED': SessionStatus.PLANNED,
    'ONGOING': SessionStatus.ONGOING,
    'COMPLETED': SessionStatus.COMPLETED,
    'CANCELED': SessionStatus.CANCELLED
  };

  constructor(
    private fb: FormBuilder,
    private sessionService: SessionService,
    private authService: UserService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.checkEditMode();
    this.getTrainerId();
    const courseParam = this.route.snapshot.queryParamMap.get('courseId');
    if (courseParam) {
      this.courseId = Number(courseParam);
    }
  }

  initForm(): void {
    // Définir la date minimum comme aujourd'hui (format YYYY-MM-DD)
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];

    this.sessionForm = this.fb.group({
      status: [SessionStatus.PLANNED, Validators.required],
      maxParticipants: ['', [Validators.required, Validators.min(1)]],
      date: [this.minDate, [Validators.required, this.futureDateValidator.bind(this)]],
      attendance: this.fb.group({
        registeredCount: [0, [Validators.min(0)]],
        attendedCount: [0, [Validators.min(0)]]
      })
    });

    // Vérifier la date à chaque changement
    this.sessionForm.get('date')?.valueChanges.subscribe((date) => {
      this.validateSelectedDate(date);
      if (!this.isEditMode) {
        this.checkTrainerAvailabilityAndOverload();
      }
    });
  }

  /**
   * Validateur personnalisé pour vérifier que la date n'est pas passée
   */
  futureDateValidator(control: any): { [key: string]: boolean } | null {
    if (!control.value) return null;
    
    const selectedDate = new Date(control.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      return { 'pastDate': true };
    }
    return null;
  }

  /**
   * Valide la date sélectionnée et met à jour l'état d'erreur
   */
  validateSelectedDate(date: string): void {
    if (!date) {
      this.dateError = false;
      return;
    }

    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    this.dateError = selectedDate < today;
    
    if (this.dateError) {
      this.showStatus('Impossible de choisir une date passée', 'warning');
    }
  }

  /**
   * Vérifie si la date est valide (non passée)
   */
  isDateValid(): boolean {
    const date = this.sessionForm.get('date')?.value;
    if (!date) return false;
    
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return selectedDate >= today;
  }

  getTrainerId(): void {
    this.trainerId = this.authService.getUser()?.id || null;
    console.log('Trainer ID récupéré:', this.trainerId);
  }

  checkEditMode(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.sessionId = +id;
      this.loadSessionData(this.sessionId);
    }
  }

 loadSessionData(id: number): void {
  this.sessionService.getSessionById(id).subscribe({
    next: (session: any) => {  // Utiliser 'any' temporairement
      const backendStatus = session.status as string;
      const frontendStatus = this.frontendStatusMap[backendStatus] || SessionStatus.PLANNED;
      
      // Gérer la date de façon sécurisée
      let dateValue = this.minDate;
      
      if (session.createdAt) {
        // Convertir en string si ce n'est pas déjà le cas
        const dateStr = String(session.createdAt);
        
        // Vérifier si c'est une string ISO avec T
        if (dateStr.includes('T')) {
          dateValue = dateStr.split('T')[0];
        } else {
          dateValue = dateStr;
        }
      }
      
      this.sessionForm.patchValue({
        status: frontendStatus,
        maxParticipants: session.maxParticipants,
        date: dateValue
      });
      
      this.validateSelectedDate(dateValue);
    },
    error: (error) => {
      this.showStatus('Erreur lors du chargement de la session', 'error');
      console.error('Error loading session:', error);
    }
  });
}

  /**
   * Vérifie la disponibilité ET la surcharge du formateur en une seule requête
   */
  checkTrainerAvailabilityAndOverload(): void {
    const date = this.sessionForm.get('date')?.value;
    
    if (!date || !this.trainerId || this.isEditMode || !this.isDateValid()) {
      this.isTrainerAvailable = true;
      this.isOverloaded = false;
      return;
    }
    
    this.checkingAvailability = true;
    
    // Lancer les deux vérifications en parallèle
    forkJoin({
      //available: this.sessionService.checkTrainerAvailability(this.trainerId, date),
      overloaded: this.sessionService.checkTrainerOverload(this.trainerId, date)
    }).subscribe({
      next: (results) => {
        //this.isTrainerAvailable = results.available;
        this.isOverloaded = results.overloaded;
        this.checkingAvailability = false;
        
        // Gestion des messages
       // if (!results.available) {
          this.showStatus('❌ Formateur non disponible à cette date', 'error');
        //}
          if (results.overloaded) {
          this.showStatus('⚠️ Formateur serait surchargé (3+ sessions)', 'warning');
        } else {
          this.showStatus('✅ Formateur disponible', 'success');
        }
      },
      error: (err) => {
        console.error('Erreur vérification:', err);
        this.checkingAvailability = false;
        this.showStatus('Erreur de vérification', 'error');
      }
    });
  }

  getStatusClass(status: SessionStatus): string {
    const classes: Record<SessionStatus, string> = {
      [SessionStatus.PLANNED]: 'status-planned',
      [SessionStatus.ONGOING]: 'status-progress',
      [SessionStatus.COMPLETED]: 'status-completed',
      [SessionStatus.CANCELLED]: 'status-cancelled'
    };
    return classes[status] || '';
  }

  getStatusLabel(status: SessionStatus): string {
    const labels: Record<SessionStatus, string> = {
      [SessionStatus.PLANNED]: 'Planifiée',
      [SessionStatus.ONGOING]: 'En cours',
      [SessionStatus.COMPLETED]: 'Terminée',
      [SessionStatus.CANCELLED]: 'Annulée'
    };
    return labels[status] || 'Inconnu';
  }

  calculateAttendanceRate(): number {
    const registered = this.sessionForm.get('attendance')?.get('registeredCount')?.value || 0;
    const attended = this.sessionForm.get('attendance')?.get('attendedCount')?.value || 0;
    
    if (registered === 0) return 0;
    return Math.round((attended / registered) * 100);
  }

  cancelSession(): void {
    if (!this.sessionId) return;
    
    if (confirm('Êtes-vous sûr de vouloir annuler cette session ?')) {
      this.sessionService.cancelSession(this.sessionId).subscribe({
        next: () => {
          this.showStatus('Session annulée avec succès', 'success');
          setTimeout(() => this.router.navigate(['/sessions']), 1500);
        },
        error: (err) => {
          this.showStatus('Erreur lors de l\'annulation', 'error');
          console.error('Error cancelling session:', err);
        }
      });
    }
  }

  onSubmit(): void {
    if (this.sessionForm.invalid) {
      this.markFormGroupTouched(this.sessionForm);
      this.showStatus('Veuillez corriger les erreurs dans le formulaire', 'error');
      return;
    }

    // Vérification supplémentaire de la date
    if (!this.isDateValid()) {
      this.showStatus('Impossible de créer une session avec une date passée', 'error');
      return;
    }

    if (!this.isEditMode) {
      if (!this.isTrainerAvailable) {
        this.showStatus('❌ Le formateur n\'est pas disponible à cette date', 'error');
        return;
      }
      // La surcharge est un warning, pas un blocage
      if (this.isOverloaded) {
        if (!confirm('⚠️ Le formateur sera surchargé ce jour-là. Voulez-vous continuer ?')) {
          return;
        }
      }
    }

    this.isSubmitting = true;
    const formValue = this.sessionForm.value;

    // La date vient directement de l'input (déjà au format YYYY-MM-DD)
    const selectedDate = formValue.date;

    const frontendStatus = formValue.status as SessionStatus;
    const backendStatus = this.backendStatusMap[frontendStatus];

    console.log('📅 Date sélectionnée:', selectedDate);
    console.log('📊 Statut envoyé:', backendStatus);

    const sessionData: any = {
      status: backendStatus,
      maxParticipants: formValue.maxParticipants,
      createdAt: selectedDate,
      courseId: this.courseId
    };

    // Ajouter attendance si présent
    if (formValue.attendance) {
      sessionData.attendance = {
        registeredCount: formValue.attendance.registeredCount ?? 0,
        attendedCount: formValue.attendance.attendedCount ?? 0
      };
    }

    if (this.isEditMode && this.sessionId) {
      this.sessionService.updateSession(this.sessionId, sessionData).subscribe({
        next: () => {
          this.showStatus('✅ Session mise à jour avec succès', 'success');
          setTimeout(() => this.router.navigate(['/sessions']), 1500);
        },
        error: (error) => {
          this.showStatus('❌ Erreur lors de la mise à jour', 'error');
          console.error(error);
          this.isSubmitting = false;
        }
      });
    } else {
      this.sessionService.createSession(sessionData).subscribe({
        next: () => {
          this.showStatus('✅ Session créée avec succès', 'success');
          setTimeout(() => this.router.navigate(['/sessions']), 1500);
        },
        error: (error) => {
          this.showStatus('❌ Erreur lors de la création', 'error');
          console.error(error);
          this.isSubmitting = false;
        }
      });
    }
  }

  markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  showStatus(message: string, type: 'success' | 'error' | 'warning'): void {
    this.statusMessage = message;
    this.statusType = type;
    
    if (type === 'success') {
      setTimeout(() => {
        this.statusMessage = '';
      }, 3000);
    }
  }

  getAvailabilityTooltip(): string {
    if (this.checkingAvailability) return 'Vérification en cours...';
    if (!this.isTrainerAvailable) return '❌ Formateur non disponible';
    if (this.isOverloaded) return '⚠️ Formateur surchargé';
    return '✅ Formateur disponible';
  }

  getAvailabilityStatusText(): string {
    if (this.checkingAvailability) return 'Vérification...';
    if (!this.isTrainerAvailable) return 'Non disponible';
    if (this.isOverloaded) return 'Surcharge';
    return 'Disponible';
  }

  /**
   * Retourne la couleur pour l'affichage du statut de disponibilité
   */
  getAvailabilityColor(): string {
    if (!this.isTrainerAvailable) return '#ef4444'; // Rouge
    if (this.isOverloaded) return '#f59e0b'; // Orange
    return '#10b981'; // Vert
  }
}