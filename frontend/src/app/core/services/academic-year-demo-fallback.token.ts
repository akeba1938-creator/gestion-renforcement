import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { AcademicYearOption } from '../models/academic-year.model';

/**
 * Optional development-only fallback contract for academic year selection
 * when running locally with `/dev-login` and no running backend.
 * Excluded from production builds via `app.dev-providers.prod.ts`.
 */
export interface AcademicYearDemoFallback {
  isDemoSessionActive(): boolean;
  listYears(): Observable<readonly AcademicYearOption[]>;
}

export const ACADEMIC_YEAR_DEMO_FALLBACK = new InjectionToken<AcademicYearDemoFallback>(
  'ACADEMIC_YEAR_DEMO_FALLBACK'
);
