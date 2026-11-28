import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BackendPageResponse,
  ContactPreferenceDto,
  DownloadedDocumentFile,
  InboxListQuery,
  InboxMessageDto,
  IssuedDocumentDto,
  MarkAllReadDto,
  PortalChildProfile,
  PortalDocumentsQuery,
  PortalOverviewData,
  UnreadCountDto,
  UpdateMyPreferenceRequestDto,
} from '../models/portal.model';

/**
 * Optional development-only fallback contract for `PortalApiService`.
 * Activated strictly in local dev with a demo session when no backend is running.
 * Excluded completely from production builds via `app.dev-providers.prod.ts`.
 */
export interface PortalDemoFallback {
  isDemoSessionActive(): boolean;
  listChildren(): Observable<readonly PortalChildProfile[]>;
  getStudentOverview(studentId: string): Observable<PortalOverviewData>;
  listDocuments(query: PortalDocumentsQuery): Observable<BackendPageResponse<IssuedDocumentDto>>;
  downloadDocument(documentId: string): Observable<DownloadedDocumentFile>;
  getMyPreferences(): Observable<ContactPreferenceDto>;
  updateMyPreferences(payload: UpdateMyPreferenceRequestDto): Observable<ContactPreferenceDto>;
}

/**
 * Optional development-only fallback contract for `InboxApiService`.
 * Excluded completely from production builds via `app.dev-providers.prod.ts`.
 */
export interface InboxDemoFallback {
  isDemoSessionActive(): boolean;
  listMessages(query: InboxListQuery): Observable<BackendPageResponse<InboxMessageDto>>;
  getUnreadCount(): Observable<UnreadCountDto>;
  markAsRead(deliveryId: string): Observable<InboxMessageDto>;
  markAllAsRead(): Observable<MarkAllReadDto>;
}

export const PORTAL_DEMO_FALLBACK = new InjectionToken<PortalDemoFallback>('PORTAL_DEMO_FALLBACK');
export const INBOX_DEMO_FALLBACK = new InjectionToken<InboxDemoFallback>('INBOX_DEMO_FALLBACK');
