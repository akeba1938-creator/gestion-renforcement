import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { AcademicYearOption } from '../models/academic-year.model';
import { AcademicYearDemoFallback } from './academic-year-demo-fallback.token';

const DEV_DEMO_TOKEN = 'demo-memory-token';

/**
 * Purely fictional academic years for local development mode only (`/dev-login` without backend).
 * Never bundled in production builds (excluded via `app.dev-providers.prod.ts` file replacement).
 */
const DEMO_ACADEMIC_YEARS: readonly AcademicYearOption[] = [
  {
    id: 'ay-demo-2026-2027',
    code: '2026-2027',
    label: 'Année scolaire 2026-2027',
    displayLabel: '2026–2027',
    startDate: '2026-10-01',
    endDate: '2027-07-31',
    status: 'ACTIVE',
    current: true,
  },
  {
    id: 'ay-demo-2025-2026',
    code: '2025-2026',
    label: 'Année scolaire 2025-2026',
    displayLabel: '2025–2026',
    startDate: '2025-10-01',
    endDate: '2026-07-31',
    status: 'CLOSED',
    current: false,
  },
];

@Injectable({ providedIn: 'root' })
export class AcademicYearDevFallbackService implements AcademicYearDemoFallback {
  private readonly authService = inject(AuthService);

  isDemoSessionActive(): boolean {
    return this.authService.token() === DEV_DEMO_TOKEN;
  }

  listYears(): Observable<readonly AcademicYearOption[]> {
    return of(DEMO_ACADEMIC_YEARS.map((year) => ({ ...year })));
  }
}
