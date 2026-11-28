import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DocumentDownloadResult,
  DocumentTemplateDto,
  DocumentVerificationResult,
  DocumentsKpiSummary,
  DocumentsListQuery,
  DocumentsPageResult,
  IssueDocumentInput,
  OfficialDocumentRecord,
  ReissueDocumentInput,
  RevokeDocumentInput,
} from '../models/documents.model';

/**
 * Optional development-only fallback contract used exclusively when the app
 * runs in local development with an active demo session and no running backend.
 * Excluded from production builds via `app.dev-providers.prod.ts`.
 */
export interface DocumentsDemoFallback {
  isDemoSessionActive(): boolean;
  listTemplates(): Observable<readonly DocumentTemplateDto[]>;
  listDocuments(query: DocumentsListQuery): Observable<DocumentsPageResult>;
  getSummary(): Observable<DocumentsKpiSummary>;
  issueDocument(input: IssueDocumentInput): Observable<OfficialDocumentRecord>;
  downloadDocument(documentId: string, fallbackFileName?: string): Observable<DocumentDownloadResult>;
  reissueDocument(documentId: string, input: ReissueDocumentInput): Observable<OfficialDocumentRecord>;
  revokeDocument(documentId: string, input: RevokeDocumentInput): Observable<OfficialDocumentRecord>;
  verifyDocument(verificationToken: string): Observable<DocumentVerificationResult>;
}

export const DOCUMENTS_DEMO_FALLBACK = new InjectionToken<DocumentsDemoFallback>(
  'DOCUMENTS_DEMO_FALLBACK'
);
