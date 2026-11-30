import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { DashboardPeriod, DashboardSnapshot } from '../models/dashboard.model';

/**
 * Optional development-only fallback contract used exclusively when the app
 * runs in local development with an active demo session and no running backend.
 * Excluded from production builds via `app.dev-providers.prod.ts`.
 */
export interface DashboardDemoFallback {
  isDemoSessionActive(): boolean;
  getSnapshot(
    period: DashboardPeriod,
    academicYearId?: string | null
  ): Observable<DashboardSnapshot>;
}

export const DASHBOARD_DEMO_FALLBACK = new InjectionToken<DashboardDemoFallback>(
  'DASHBOARD_DEMO_FALLBACK'
);
