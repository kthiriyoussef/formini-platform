import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators,ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { Session, SessionStatus } from '../../models/session';

@Component({
  selector: 'app-session-form',
  templateUrl: './session-form.component.html',
  styleUrls: ['./session-form.component.scss']
})
export class SessionFormComponent implements OnInit {
   sessionForm!: FormGroup;
  isEditMode: boolean = false;
  sessionId: number | null = null;
  isSubmitting: boolean = false;
  statusMessage: string = '';
  statusType: 'success' | 'error' = 'success';
  courseId: number = 1; // Valeur par défaut, à remplacer par la sélection de l'utilisateur
  trainerId: number = 1; // Valeur par défaut, à remplacer par la sélection de l'utilisateur

  constructor(
    private fb: FormBuilder,
    private sessionService: SessionService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.checkEditMode();
  }

  initForm(): void {
    this.sessionForm = this.fb.group({
      status: ['PLANNED', Validators.required],
      maxParticipants: ['', [Validators.required, Validators.min(1)]],
      createdAt: [new Date().toISOString().split('T')[0]],
      planning: this.fb.group({
        room: [''],
        startDate: [''],
        endDate: ['']
      }),
      attendance: this.fb.group({
        registeredCount: [0, [Validators.min(0)]],
        attendedCount: [0, [Validators.min(0)]]
      })
    });

    // Custom validator for dates
    this.sessionForm.get('planning')?.valueChanges.subscribe(() => {
      this.validateDates();
    });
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
      next: (session) => {
        this.sessionForm.patchValue({
          status: session.status,
          maxParticipants: session.maxParticipants,
          createdAt: session.createdAt,
          //planning: session.planning || { room: '', startDate: '', endDate: '' },
          //: session.attendance || { registeredCount: 0, attendedCount: 0 }
        });
      },
      error: (error) => {
        this.showStatus('Erreur lors du chargement de la session', 'error');
        console.error('Error loading session:', error);
      }
    });
  }

  validateDates(): void {
    const planning = this.sessionForm.get('planning');
    const startDate = planning?.get('startDate')?.value;
    const endDate = planning?.get('endDate')?.value;

    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      planning?.setErrors({ dateRange: true });
    } else {
      planning?.setErrors(null);
    }
  }

  get planningErrors(): string | null {
    const planning = this.sessionForm.get('planning');
    if (planning?.hasError('dateRange')) {
      return 'La date de fin doit être postérieure à la date de début';
    }
    return null;
  }

  getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      'PLANNED': 'status-planned',
      'IN_PROGRESS': 'status-progress',
      'COMPLETED': 'status-completed',
      'CANCELLED': 'status-cancelled'
    };
    return classes[status] || '';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'PLANNED': 'Planifiée',
      'IN_PROGRESS': 'En cours',
      'COMPLETED': 'Terminée',
      'CANCELLED': 'Annulée'
    };
    return labels[status] || status;
  }

  calculateAttendanceRate(): number {
    const registered = this.sessionForm.get('attendance')?.get('registeredCount')?.value || 0;
    const attended = this.sessionForm.get('attendance')?.get('attendedCount')?.value || 0;
    
    if (registered === 0) return 0;
    return Math.round((attended / registered) * 100);
  }

  onSubmit(): void {
    if (this.sessionForm.invalid) {
      this.markFormGroupTouched(this.sessionForm);
      this.showStatus('Veuillez corriger les erreurs dans le formulaire', 'error');
      return;
    }

    this.isSubmitting = true;
    const sessionData = this.sessionForm.value;
    sessionData.courseId = this.courseId; // À remplacer par la sélection de l'utilisateur
    sessionData.trainerId = this.trainerId; // À remplacer par la sélection de l'utilisateur

    if (this.isEditMode && this.sessionId) {
      this.sessionService.updateSession(this.sessionId, sessionData).subscribe({
        next: () => {
          this.showStatus('Session mise à jour avec succès', 'success');
          setTimeout(() => this.router.navigate(['/sessions']), 1500);
        },
        error: (error) => {
          this.showStatus('Erreur lors de la mise à jour de la session', 'error');
          console.error('Error updating session:', error);
          this.isSubmitting = false;
        }
      });
    } else {
      this.sessionService.createSession(sessionData).subscribe({
        next: () => {
          this.showStatus('Session créée avec succès', 'success');
          setTimeout(() => this.router.navigate(['/sessions']), 1500);
        },
        error: (error) => {
          this.showStatus('Erreur lors de la création de la session', 'error');
          console.error('Error creating session:', error);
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

  showStatus(message: string, type: 'success' | 'error'): void {
    this.statusMessage = message;
    this.statusType = type;
    
    if (type === 'success') {
      setTimeout(() => {
        this.statusMessage = '';
      }, 3000);
    }
  }
}