import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, throwError } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  BackendPageResponse,
  DocumentDownloadResult,
  DocumentTemplateDto,
  DocumentVerificationDto,
  DocumentVerificationResult,
  DocumentsKpiSummary,
  DocumentsListQuery,
  DocumentsPageResult,
  IssueDocumentInput,
  IssuedDocumentDto,
  OfficialDocumentRecord,
  ReissueDocumentInput,
  ReissueDocumentRequestDto,
  RevokeDocumentInput,
  RevokeDocumentRequestDto,
  SchoolDocsSummaryDto,
  buildIssueDocumentPayload,
  computeFallbackKpisFromDocuments,
  generateDocumentIdempotencyKey,
  mapIssuedDocumentDtoToRecord,
  mapSummaryDtoToKpis,
  mapVerificationDtoToResult,
  matchesDocumentTypeFilter,
} from '../models/documents.model';
import { DOCUMENTS_DEMO_FALLBACK } from './documents-demo-fallback.token';

const BACKEND_UNAVAILABLE_STATUSES = new Set([0, 200, 404, 502, 503, 504]);

function extractFileNameFromDisposition(
  headerValue: string | null,
  fallbackFileName: string
): string {
  if (!headerValue) {
    return fallbackFileName;
  }
  const utf8Match = /filename\*=UTF-8''([^;\s]+)/i.exec(headerValue);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return fallbackFileName;
    }
  }
  const quotedMatch = /filename="([^"]+)"/i.exec(headerValue);
  if (quotedMatch?.[1]) {
    return quotedMatch[1];
  }
  const plainMatch = /filename=([^;\s]+)/i.exec(headerValue);
  if (plainMatch?.[1]) {
    return plainMatch[1];
  }
  return fallbackFileName;
}

/**
 * Strictly typed HTTP client aligned with backend:
 * - `IssuedDocumentController` (`/api/v1/schooldocs/documents`, `/download`, `/reissue`, `/revoke`, `/verify/{token}`, `/summary`)
 * - `DocumentTemplateController` (`/api/v1/schooldocs/templates`)
 *
 * Tenant isolation is enforced strictly server-side from the authenticated Bearer token;
 * no `tenantId` header or query param is ever sent by the client.
 *
 * In local development with an active demo login session and no backend running,
 * delegates transparently to the optional dev-only `DOCUMENTS_DEMO_FALLBACK` provider
 * (which is stripped completely from production builds via `fileReplacements`).
 */
@Injectable({ providedIn: 'root' })
export class DocumentsApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly demoFallback = inject(DOCUMENTS_DEMO_FALLBACK, { optional: true });

  private get schoolDocsBaseUrl(): string {
    return `${this.apiBaseUrl.replace(/\/+$/, '')}/schooldocs`;
  }

  listTemplates(activeOnly = true): Observable<readonly DocumentTemplateDto[]> {
    let params = new HttpParams()
      .set('page', '0')
      .set('size', '50')
      .set('sortBy', 'code')
      .set('direction', 'ASC');
    if (activeOnly) {
      params = params.set('active', 'true');
    }

    return this.http
      .get<BackendPageResponse<DocumentTemplateDto>>(`${this.schoolDocsBaseUrl}/templates`, {
        params,
      })
      .pipe(
        map((response) => response.content),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.listTemplates();
          }
          return throwError(() => error);
        })
      );
  }

  getSummary(): Observable<DocumentsKpiSummary> {
    return this.http.get<SchoolDocsSummaryDto>(`${this.schoolDocsBaseUrl}/summary`).pipe(
      map((dto) => mapSummaryDtoToKpis(dto)),
      catchError((error: unknown) => {
        if (this.shouldFallbackToDemo(error) && this.demoFallback) {
          return this.demoFallback.getSummary();
        }
        return throwError(() => error);
      })
    );
  }

  listDocuments(query: DocumentsListQuery): Observable<DocumentsPageResult> {
    const typeFilter = query.typeFilter ?? 'ALL';
    const statusFilter = query.statusFilter ?? 'ALL';
    const searchLower = query.search?.trim().toLowerCase() ?? '';

    let params = new HttpParams()
      .set('page', String(Math.max(0, Math.trunc(query.page))))
      .set('size', String(Math.max(1, Math.min(100, Math.trunc(query.size)))))
      .set('sortBy', query.sortBy ?? 'issuedAt')
      .set('direction', query.direction ?? 'DESC');

    if (
      typeFilter === 'SCHOOLING_CERTIFICATE' ||
      typeFilter === 'SUMMONS' ||
      typeFilter === 'CUSTOM_ADMINISTRATIVE'
    ) {
      params = params.set('documentType', typeFilter);
    }

    if (statusFilter === 'VALID') {
      params = params.set('status', 'ISSUED');
    } else if (statusFilter === 'REVOKED') {
      params = params.set('status', 'REVOKED');
    } else if (statusFilter === 'DUPLICATE') {
      params = params.set('duplicate', 'true');
    }

    const documents$ = this.http.get<BackendPageResponse<IssuedDocumentDto>>(
      `${this.schoolDocsBaseUrl}/documents`,
      { params }
    );

    const summary$ = this.http
      .get<SchoolDocsSummaryDto>(`${this.schoolDocsBaseUrl}/summary`)
      .pipe(catchError(() => of<SchoolDocsSummaryDto | null>(null)));

    const templates$ = this.http
      .get<BackendPageResponse<DocumentTemplateDto>>(`${this.schoolDocsBaseUrl}/templates`, {
        params: new HttpParams()
          .set('active', 'true')
          .set('page', '0')
          .set('size', '50')
          .set('sortBy', 'code')
          .set('direction', 'ASC'),
      })
      .pipe(catchError(() => of<BackendPageResponse<DocumentTemplateDto> | null>(null)));

    return forkJoin({
      documents: documents$,
      summary: summary$,
      templates: templates$,
    }).pipe(
      map(({ documents, summary, templates }) => {
        const mapped = documents.content.map((dto) => mapIssuedDocumentDtoToRecord(dto));
        const filtered = mapped.filter((doc) => {
          if (!matchesDocumentTypeFilter(doc.documentType, typeFilter)) {
            return false;
          }
          if (statusFilter === 'VALID' && doc.validityStatus !== 'VALID') {
            return false;
          }
          if (!searchLower) {
            return true;
          }
          return (
            doc.documentNumber.toLowerCase().includes(searchLower) ||
            doc.studentName.toLowerCase().includes(searchLower) ||
            doc.studentMatricule.toLowerCase().includes(searchLower) ||
            doc.title.toLowerCase().includes(searchLower) ||
            doc.className.toLowerCase().includes(searchLower)
          );
        });

        const activeTemplates = templates?.content ?? [];
        const kpis = summary
          ? mapSummaryDtoToKpis(summary)
          : computeFallbackKpisFromDocuments(mapped, activeTemplates.length);

        const clientFiltered =
          Boolean(searchLower) || typeFilter === 'ATTESTATION' || statusFilter === 'VALID';

        return {
          content: filtered,
          page: documents.page,
          size: documents.size,
          totalElements: clientFiltered ? filtered.length : documents.totalElements,
          totalPages: clientFiltered
            ? filtered.length > 0
              ? 1
              : 0
            : documents.totalPages,
          first: documents.first,
          last: clientFiltered ? true : documents.last,
          kpis,
          templates: activeTemplates,
        };
      }),
      catchError((error: unknown) => {
        if (this.shouldFallbackToDemo(error) && this.demoFallback) {
          return this.demoFallback.listDocuments(query);
        }
        return throwError(() => error);
      })
    );
  }

  issueDocument(input: IssueDocumentInput): Observable<OfficialDocumentRecord> {
    const idempotencyKey =
      input.idempotencyKey?.trim() || generateDocumentIdempotencyKey('doc-issue');
    const payload = buildIssueDocumentPayload(input, idempotencyKey);
    const headers = new HttpHeaders({ 'Idempotency-Key': idempotencyKey });

    return this.http
      .post<IssuedDocumentDto>(`${this.schoolDocsBaseUrl}/documents`, payload, { headers })
      .pipe(
        map((dto) => mapIssuedDocumentDtoToRecord(dto)),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.issueDocument(input);
          }
          return throwError(() => error);
        })
      );
  }

  downloadDocument(
    documentId: string,
    fallbackFileName = 'document-officiel.pdf'
  ): Observable<DocumentDownloadResult> {
    const encodedId = encodeURIComponent(documentId.trim());
    return this.http
      .get(`${this.schoolDocsBaseUrl}/documents/${encodedId}/download`, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((response) => {
          const fileName = extractFileNameFromDisposition(
            response.headers.get('Content-Disposition'),
            fallbackFileName
          );
          const blob =
            response.body ?? new Blob([], { type: 'application/pdf' });
          return {
            blob,
            fileName,
            documentNumber: response.headers.get('X-Document-Number'),
            contentSha256: response.headers.get('X-Document-Sha256'),
          };
        }),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.downloadDocument(documentId, fallbackFileName);
          }
          return throwError(() => error);
        })
      );
  }

  reissueDocument(
    documentId: string,
    input: ReissueDocumentInput
  ): Observable<OfficialDocumentRecord> {
    const encodedId = encodeURIComponent(documentId.trim());
    const idempotencyKey =
      input.idempotencyKey?.trim() || generateDocumentIdempotencyKey('doc-reissue');
    const payload: ReissueDocumentRequestDto = {
      reason: input.reason.trim(),
      idempotencyKey,
    };
    const headers = new HttpHeaders({ 'Idempotency-Key': idempotencyKey });

    return this.http
      .post<IssuedDocumentDto>(
        `${this.schoolDocsBaseUrl}/documents/${encodedId}/reissue`,
        payload,
        { headers }
      )
      .pipe(
        map((dto) => mapIssuedDocumentDtoToRecord(dto)),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.reissueDocument(documentId, input);
          }
          return throwError(() => error);
        })
      );
  }

  revokeDocument(
    documentId: string,
    input: RevokeDocumentInput
  ): Observable<OfficialDocumentRecord> {
    const encodedId = encodeURIComponent(documentId.trim());
    const payload: RevokeDocumentRequestDto = {
      reason: input.reason.trim(),
    };

    return this.http
      .post<IssuedDocumentDto>(
        `${this.schoolDocsBaseUrl}/documents/${encodedId}/revoke`,
        payload
      )
      .pipe(
        map((dto) => mapIssuedDocumentDtoToRecord(dto)),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.revokeDocument(documentId, input);
          }
          return throwError(() => error);
        })
      );
  }

  verifyDocument(verificationToken: string): Observable<DocumentVerificationResult> {
    const encodedToken = encodeURIComponent(verificationToken.trim());
    return this.http
      .get<DocumentVerificationDto>(`${this.schoolDocsBaseUrl}/verify/${encodedToken}`)
      .pipe(
        map((dto) => mapVerificationDtoToResult(dto)),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.verifyDocument(verificationToken);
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
