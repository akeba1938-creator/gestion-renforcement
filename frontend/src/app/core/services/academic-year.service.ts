import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, forkJoin, map, of, tap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  AcademicYearOption,
  AcademicYearPageResponseDto,
  AcademicYearResponseDto,
  mapAcademicYearDtoToOption,
} from '../models/academic-year.model';
import { ProblemDetailError } from '../models/problem-detail.model';
import { ACADEMIC_YEAR_DEMO_FALLBACK } from './academic-year-demo-fallback.token';

const BACKEND_UNAVAILABLE_STATUSES = new Set([0, 200, 404, 502, 503, 504]);

interface LoadOutcome<T> {
  readonly data: T | null;
  readonly error: unknown;
}

/**
 * Manages the active school's academic years fetched from:
 * - `GET /api/v1/academic/years`
 * - `GET /api/v1/academic/years/current`
 *
 * Keeps all state strictly in memory (zero `localStorage`, zero client-supplied `tenantId`).
 * Allows consulting another academic year in read-only UI context when multiple years exist.
 */
@Injectable({ providedIn: 'root' })
export class AcademicYearService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly demoFallback = inject(ACADEMIC_YEAR_DEMO_FALLBACK, { optional: true });

  private readonly yearsSignal = signal<readonly AcademicYearOption[]>([]);
  private readonly selectedYearIdSignal = signal<string | null>(null);
  private readonly loadingSignal = signal<boolean>(false);

  readonly years = this.yearsSignal.asReadonly();
  readonly selectedYearId = this.selectedYearIdSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  readonly currentYear = computed<AcademicYearOption | null>(() => {
    const list = this.yearsSignal();
    return (
      list.find((year) => year.current) ??
      list.find((year) => year.status === 'ACTIVE') ??
      list[0] ??
      null
    );
  });

  readonly selectedYear = computed<AcademicYearOption | null>(() => {
    const id = this.selectedYearIdSignal();
    const list = this.yearsSignal();
    if (id) {
      const match = list.find((year) => year.id === id);
      if (match) {
        return match;
      }
    }
    return this.currentYear();
  });

  readonly hasMultipleYears = computed<boolean>(() => this.yearsSignal().length > 1);

  readonly isConsultingNonCurrentYear = computed<boolean>(() => {
    const selected = this.selectedYear();
    return selected !== null && !selected.current;
  });

  private get academicYearsUrl(): string {
    return `${this.apiBaseUrl.replace(/\/+$/, '')}/academic/years`;
  }

  loadYears(): Observable<readonly AcademicYearOption[]> {
    if (!this.http) {
      if (this.demoFallback?.isDemoSessionActive()) {
        this.loadingSignal.set(true);
        return this.demoFallback.listYears().pipe(
          tap((items) => this.applyLoadedYears(items)),
          finalize(() => this.loadingSignal.set(false))
        );
      }
      this.yearsSignal.set([]);
      this.selectedYearIdSignal.set(null);
      this.loadingSignal.set(false);
      return of([]);
    }

    this.loadingSignal.set(true);

    const listParams = new HttpParams()
      .set('page', '0')
      .set('size', '20')
      .set('sortBy', 'startDate')
      .set('direction', 'DESC');

    const list$ = this.http
      .get<AcademicYearPageResponseDto>(this.academicYearsUrl, { params: listParams })
      .pipe(
        map((page): LoadOutcome<AcademicYearPageResponseDto> => ({ data: page, error: null })),
        catchError((error: unknown) =>
          of<LoadOutcome<AcademicYearPageResponseDto>>({ data: null, error })
        )
      );

    const current$ = this.http
      .get<AcademicYearResponseDto>(`${this.academicYearsUrl}/current`)
      .pipe(
        map((dto): LoadOutcome<AcademicYearResponseDto> => ({ data: dto, error: null })),
        catchError((error: unknown) =>
          of<LoadOutcome<AcademicYearResponseDto>>({ data: null, error })
        )
      );

    return forkJoin({ list: list$, current: current$ }).pipe(
      map(({ list, current }) => {
        if (list.data === null && current.data === null) {
          throw list.error ?? current.error;
        }

        const mappedList = (list.data?.content ?? []).map(mapAcademicYearDtoToOption);
        const mappedCurrent = current.data ? mapAcademicYearDtoToOption(current.data) : null;

        if (!mappedCurrent) {
          return mappedList;
        }

        const existsInList = mappedList.some((item) => item.id === mappedCurrent.id);
        if (!existsInList) {
          return [{ ...mappedCurrent, current: true }, ...mappedList];
        }

        return mappedList.map((item) =>
          item.id === mappedCurrent.id
            ? { ...item, current: true }
            : item.current
              ? { ...item, current: false }
              : item
        );
      }),
      catchError((error: unknown) => {
        if (this.shouldFallbackToDemo(error) && this.demoFallback) {
          return this.demoFallback.listYears();
        }
        return throwError(() => error);
      }),
      tap((items) => this.applyLoadedYears(items)),
      finalize(() => this.loadingSignal.set(false))
    );
  }

  selectYear(yearId: string): void {
    const match = this.yearsSignal().find((year) => year.id === yearId);
    if (match) {
      this.selectedYearIdSignal.set(match.id);
    }
  }

  reset(): void {
    this.yearsSignal.set([]);
    this.selectedYearIdSignal.set(null);
    this.loadingSignal.set(false);
  }

  private applyLoadedYears(items: readonly AcademicYearOption[]): void {
    this.yearsSignal.set(items);
    const currentSelection = this.selectedYearIdSignal();
    if (currentSelection && items.some((year) => year.id === currentSelection)) {
      return;
    }

    const defaultYear =
      items.find((year) => year.current) ??
      items.find((year) => year.status === 'ACTIVE') ??
      items[0] ??
      null;
    this.selectedYearIdSignal.set(defaultYear?.id ?? null);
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
