import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, switchMap } from 'rxjs';
import { Participant } from '../models/participant.model';

interface AddParticipantRequest {
  name: string;
  email: string;
}

@Injectable({
  providedIn: 'root'
})
export class ParticipationService {
  // Prefer gateway; fallback to direct service to avoid CORS/routing issues
  private readonly apiGw = 'http://localhost:8085/api/events';
  private readonly apiDirect = 'http://localhost:8080/api/events';
  private readonly http = inject(HttpClient);

  addParticipant(eventId: number, payload: AddParticipantRequest): Observable<Participant> {
    // Try gateway first, then direct
    return this.http.post<Participant>(`${this.apiGw}/${eventId}/participants`, payload).pipe(
      catchError(() => this.http.post<Participant>(`${this.apiDirect}/${eventId}/participants`, payload))
    );
  }

  getParticipants(eventId: number): Observable<Participant[]> {
    // Try direct confirmed, then direct all, then gateway confirmed, then gateway all
    const directConfirmed = `${this.apiDirect}/${eventId}/participants`;
    const directAll = `${this.apiDirect}/${eventId}/participants/all`;
    const gwConfirmed = `${this.apiGw}/${eventId}/participants`;
    const gwAll = `${this.apiGw}/${eventId}/participants/all`;

    return this.http.get<Participant[]>(directConfirmed).pipe(
      catchError(() => this.http.get<Participant[]>(directAll)),
      switchMap(list => (list && list.length) ? of(list) : this.http.get<Participant[]>(gwConfirmed)),
      catchError(() => this.http.get<Participant[]>(gwAll)),
      catchError(() => of([]))
    );
  }

  removeParticipant(eventId: number, participantId: number): Observable<void> {
    // Try gateway first, then direct
    return this.http.delete<void>(`${this.apiGw}/${eventId}/participants/${participantId}`).pipe(
      catchError(() => this.http.delete<void>(`${this.apiDirect}/${eventId}/participants/${participantId}`))
    );
  }

  confirm(eventId: number, token: string): Observable<void> {
    // Try gateway first, then direct
    return this.http.get<void>(`${this.apiGw}/${eventId}/participants/confirm`, {
      params: { token },
    }).pipe(
      catchError(() => this.http.get<void>(`${this.apiDirect}/${eventId}/participants/confirm`, {
        params: { token },
      }))
    );
  }
}
