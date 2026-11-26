import { HttpClient, HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  BackendPageResponse,
  ContactPreferenceDto,
  DownloadedDocumentFile,
  IssuedDocumentDto,
  PortalBackendStudentItemDto,
  PortalChildProfile,
  PortalDocumentsQuery,
  PortalOverviewData,
  StudentOverviewReportViewDto,
  UpdateMyPreferenceRequestDto,
  buildInitials,
} from '../models/portal.model';
import { PORTAL_DEMO_FALLBACK } from './portal-demo-fallback.token';

const BACKEND_UNAVAILABLE_STATUSES = new Set([0, 200, 404, 502, 503, 504]);

/**
 * Strictly typed HTTP client aligned with backend contracts:
 * - `ReportingController` (`/api/v1/reporting/students/{studentId}/overview`)
 * - `IssuedDocumentController` (`/api/v1/schooldocs/documents`, `/documents/{id}/download`)
 * - `ContactPreferenceController` (`/api/v1/communication/preferences/me`)
 * - `StudentController` (`/api/v1/students`)
 *
 * Tenant isolation is enforced strictly server-side from the authenticated JWT;
 * no `tenantId` header, query param, or payload field is ever sent by the client.
 */
@Injectable({ providedIn: 'root' })
export class PortalApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly demoFallback = inject(PORTAL_DEMO_FALLBACK, { optional: true });

  private get normalizedBaseUrl(): string {
    return this.apiBaseUrl.replace(/\/+$/, '');
  }

  listChildren(): Observable<readonly PortalChildProfile[]> {
    const params = new HttpParams()
      .set('page', '0')
      .set('size', '20')
      .set('sortBy', 'lastName')
      .set('direction', 'ASC');

    return this.http
      .get<BackendPageResponse<PortalBackendStudentItemDto>>(`${this.normalizedBaseUrl}/students`, {
        params,
      })
      .pipe(
        map((response) =>
          response.content.map((item): PortalChildProfile => {
            const fullName = `${item.firstName} ${item.lastName}`.trim() || item.matricule;
            return {
              id: item.id,
              matricule: item.matricule,
              firstName: item.firstName,
              lastName: item.lastName,
              fullName,
              initials: buildInitials(fullName),
              classRoomName: item.classRoomName?.trim() || 'Classe en cours',
              classRoomCode: item.classRoomCode?.trim() || '—',
              academicYearCode: item.academicYearCode?.trim() || '2026–2027',
              schoolName: 'École SaaS',
              schoolCode: 'ECOLE',
              studentStatus: item.status || 'ACTIVE',
              birthDateIso: item.birthDate ?? null,
              guardianName: null,
              guardianPhone: null,
              cardNumber: `CE-${item.matricule}`,
              cardValidUntilIso: '2027-07-31T23:59:59Z',
            };
          })
        ),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.listChildren();
          }
          return throwError(() => error);
        })
      );
  }

  getStudentOverview(studentId: string): Observable<PortalOverviewData> {
    const encodedId = encodeURIComponent(studentId.trim());
    return this.http
      .get<StudentOverviewReportViewDto>(
        `${this.normalizedBaseUrl}/reporting/students/${encodedId}/overview`
      )
      .pipe(
        map((report): PortalOverviewData => ({
          report,
          periodLabel: report.academicYearCode
            ? `Année scolaire ${report.academicYearCode}`
            : 'Année en cours',
          recentAttendance: [],
          birthDateIso: null,
          guardianName: null,
          guardianPhone: null,
          cardNumber: `CE-${report.studentMatricule}`,
          cardValidUntilIso: '2027-07-31T23:59:59Z',
        })),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.getStudentOverview(studentId);
          }
          return throwError(() => error);
        })
      );
  }

  listDocuments(query: PortalDocumentsQuery): Observable<BackendPageResponse<IssuedDocumentDto>> {
    let params = new HttpParams()
      .set('page', String(Math.max(0, Math.trunc(query.page ?? 0))))
      .set('size', String(Math.max(1, Math.min(50, Math.trunc(query.size ?? 20)))))
      .set('sortBy', 'issuedAt')
      .set('direction', 'DESC');

    if (query.studentId?.trim()) {
      params = params.set('studentId', query.studentId.trim());
    }
    if (query.documentType && query.documentType !== 'ALL') {
      params = params.set('documentType', query.documentType);
    }

    return this.http
      .get<BackendPageResponse<IssuedDocumentDto>>(
        `${this.normalizedBaseUrl}/schooldocs/documents`,
        { params }
      )
      .pipe(
        map((response) => {
          const searchLower = query.search?.trim().toLowerCase() ?? '';
          if (!searchLower) {
            return response;
          }
          const filtered = response.content.filter(
            (doc) =>
              doc.title.toLowerCase().includes(searchLower) ||
              doc.documentNumber.toLowerCase().includes(searchLower) ||
              (doc.studentFullName?.toLowerCase().includes(searchLower) ?? false)
          );
          return {
            ...response,
            content: filtered,
            totalElements: filtered.length,
            totalPages: filtered.length === 0 ? 0 : 1,
            first: true,
            last: true,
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

  downloadDocument(
    documentId: string,
    fallbackFileName = 'document.pdf'
  ): Observable<DownloadedDocumentFile> {
    const encodedId = encodeURIComponent(documentId.trim());
    return this.http
      .get(`${this.normalizedBaseUrl}/schooldocs/documents/${encodedId}/download`, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((response: HttpResponse<Blob>): DownloadedDocumentFile => {
          const contentDisposition = response.headers.get('Content-Disposition');
          const fileName =
            this.extractFileName(contentDisposition) ?? fallbackFileName;
          const contentType =
            response.headers.get('Content-Type') ?? 'application/pdf';
          return {
            blob: response.body ?? new Blob([], { type: contentType }),
            fileName,
            contentType,
          };
        }),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.downloadDocument(documentId);
          }
          return throwError(() => error);
        })
      );
  }

  getMyPreferences(): Observable<ContactPreferenceDto> {
    return this.http
      .get<ContactPreferenceDto>(`${this.normalizedBaseUrl}/communication/preferences/me`)
      .pipe(
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.getMyPreferences();
          }
          return throwError(() => error);
        })
      );
  }

  updateMyPreferences(payload: UpdateMyPreferenceRequestDto): Observable<ContactPreferenceDto> {
    return this.http
      .put<ContactPreferenceDto>(
        `${this.normalizedBaseUrl}/communication/preferences/me`,
        payload
      )
      .pipe(
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.updateMyPreferences(payload);
          }
          return throwError(() => error);
        })
      );
  }

  private extractFileName(contentDisposition: string | null): string | null {
    if (!contentDisposition) {
      return null;
    }
    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1].trim());
      } catch {
        return utf8Match[1].trim();
      }
    }
    const asciiMatch = /filename="?([^";]+)"?/i.exec(contentDisposition);
    return asciiMatch?.[1]?.trim() || null;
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
