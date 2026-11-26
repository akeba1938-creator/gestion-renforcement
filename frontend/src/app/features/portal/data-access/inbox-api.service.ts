import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  BackendPageResponse,
  InboxListQuery,
  InboxMessageDto,
  MarkAllReadDto,
  UnreadCountDto,
} from '../models/portal.model';
import { INBOX_DEMO_FALLBACK } from './portal-demo-fallback.token';

const BACKEND_UNAVAILABLE_STATUSES = new Set([0, 200, 404, 502, 503, 504]);

/**
 * Strictly typed HTTP client aligned with backend `InAppInboxController`:
 * - `GET /api/v1/communication/inbox`
 * - `GET /api/v1/communication/inbox/unread-count`
 * - `POST /api/v1/communication/inbox/{deliveryId}/read`
 * - `POST /api/v1/communication/inbox/read-all`
 *
 * Tenant isolation and actor identity come strictly from the verified JWT on the server.
 */
@Injectable({ providedIn: 'root' })
export class InboxApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly demoFallback = inject(INBOX_DEMO_FALLBACK, { optional: true });

  private get inboxBaseUrl(): string {
    return `${this.apiBaseUrl.replace(/\/+$/, '')}/communication/inbox`;
  }

  listMessages(query: InboxListQuery = {}): Observable<BackendPageResponse<InboxMessageDto>> {
    let params = new HttpParams()
      .set('unreadOnly', String(Boolean(query.unreadOnly)))
      .set('page', String(Math.max(0, Math.trunc(query.page ?? 0))))
      .set('size', String(Math.max(1, Math.min(50, Math.trunc(query.size ?? 20)))))
      .set('sortBy', query.sortBy ?? 'createdAt')
      .set('direction', query.direction ?? 'DESC');

    if (query.category && query.category !== 'ALL') {
      params = params.set('category', query.category);
    }

    return this.http
      .get<BackendPageResponse<InboxMessageDto>>(this.inboxBaseUrl, { params })
      .pipe(
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.listMessages(query);
          }
          return throwError(() => error);
        })
      );
  }

  getUnreadCount(): Observable<UnreadCountDto> {
    return this.http.get<UnreadCountDto>(`${this.inboxBaseUrl}/unread-count`).pipe(
      catchError((error: unknown) => {
        if (this.shouldFallbackToDemo(error) && this.demoFallback) {
          return this.demoFallback.getUnreadCount();
        }
        return throwError(() => error);
      })
    );
  }

  markAsRead(deliveryId: string): Observable<InboxMessageDto> {
    const encodedId = encodeURIComponent(deliveryId.trim());
    return this.http
      .post<InboxMessageDto>(`${this.inboxBaseUrl}/${encodedId}/read`, {})
      .pipe(
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.markAsRead(deliveryId);
          }
          return throwError(() => error);
        })
      );
  }

  markAllAsRead(): Observable<MarkAllReadDto> {
    return this.http.post<MarkAllReadDto>(`${this.inboxBaseUrl}/read-all`, {}).pipe(
      catchError((error: unknown) => {
        if (this.shouldFallbackToDemo(error) && this.demoFallback) {
          return this.demoFallback.markAllAsRead();
        }
        return throwError(() => error);
      })
    );
  }

  private shouldFallbackToDemo(error: unknown): boolean {
    if (!this.demoFallback?.isDemoSessionActive()) {
      return false;
    }
    if (error instanceof ProblemDetailError) {
      if (error.problem.requestId) {
        return false;
      }
      return BACKEND_UNAVAILABLE_STATUSES.has(error.problem.status);
    }
    if (error instanceof HttpErrorResponse) {
      if (error.headers?.get('X-Request-Id')) {
        return false;
      }
      return BACKEND_UNAVAILABLE_STATUSES.has(error.status);
    }
    return false;
  }
}
