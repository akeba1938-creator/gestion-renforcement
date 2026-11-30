import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  DashboardApi,
  DashboardPeriod,
  DashboardSnapshot,
  ExecutiveReportViewDto,
  buildDashboardPeriodDateRange,
  mapExecutiveReportToSnapshot,
} from '../models/dashboard.model';
import { DASHBOARD_DEMO_FALLBACK } from './dashboard-demo-fallback.token';

const BACKEND_UNAVAILABLE_STATUSES = new Set([0, 200, 404, 502, 503, 504]);

/**
 * Strictly typed HTTP client aligned with backend `ReportingController`:
 * - `GET /api/v1/reporting/executive` (`academicYearId`, `fromDate`, `toDate`)
 *
 * Tenant isolation is enforced strictly server-side from the authenticated Bearer token;
 * no `tenantId` header or query param is ever sent by the client.
 *
 * In local development with an active demo session and no running backend, delegates
 * transparently to the optional dev-only `DASHBOARD_DEMO_FALLBACK` provider (which is
 * stripped completely from production builds via `app.dev-providers.prod.ts`).
 */
@Injectable({ providedIn: 'root' })
export class DashboardApiService implements DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly demoFallback = inject(DASHBOARD_DEMO_FALLBACK, { optional: true });

  private get reportingExecutiveUrl(): string {
    return `${this.apiBaseUrl.replace(/\/+$/, '')}/reporting/executive`;
  }

  getSnapshot(
    period: DashboardPeriod,
    academicYearId?: string | null
  ): Observable<DashboardSnapshot> {
    const { fromDate, toDate } = buildDashboardPeriodDateRange(period);
    let params = new HttpParams().set('fromDate', fromDate).set('toDate', toDate);

    const normalizedYearId = academicYearId?.trim();
    if (normalizedYearId) {
      params = params.set('academicYearId', normalizedYearId);
    }

    return this.http
      .get<ExecutiveReportViewDto>(this.reportingExecutiveUrl, { params })
      .pipe(
        map((dto) => mapExecutiveReportToSnapshot(dto, period)),
        catchError((error: unknown) => {
          if (this.shouldFallbackToDemo(error) && this.demoFallback) {
            return this.demoFallback.getSnapshot(period, academicYearId);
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
