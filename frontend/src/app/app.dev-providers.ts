import { Provider } from '@angular/core';
import { ACADEMIC_YEAR_DEMO_FALLBACK } from './core/services/academic-year-demo-fallback.token';
import { AcademicYearDevFallbackService } from './core/services/academic-year-dev-fallback.service';
import { ABSENCES_DEMO_FALLBACK } from './features/absences/data-access/absences-demo-fallback.token';
import { AbsencesDevFallbackService } from './features/absences/data-access/absences-dev-fallback.service';
import { DASHBOARD_DEMO_FALLBACK } from './features/dashboard/data-access/dashboard-demo-fallback.token';
import { DashboardDevFallbackService } from './features/dashboard/data-access/dashboard-dev-fallback.service';
import { DOCUMENTS_DEMO_FALLBACK } from './features/documents/data-access/documents-demo-fallback.token';
import { DocumentsDevFallbackService } from './features/documents/data-access/documents-dev-fallback.service';
import { FINANCES_DEMO_FALLBACK } from './features/finances/data-access/finances-demo-fallback.token';
import { FinancesDevFallbackService } from './features/finances/data-access/finances-dev-fallback.service';
import { GRADES_DEMO_FALLBACK } from './features/grades/data-access/grades-demo-fallback.token';
import { GradesDevFallbackService } from './features/grades/data-access/grades-dev-fallback.service';
import { IMPORT_DEMO_FALLBACK } from './features/import/data-access/import-demo-fallback.token';
import { ImportDevFallbackService } from './features/import/data-access/import-dev-fallback.service';
import {
  INBOX_DEMO_FALLBACK,
  PORTAL_DEMO_FALLBACK,
} from './features/portal/data-access/portal-demo-fallback.token';
import {
  InboxDevFallbackService,
  PortalDevFallbackService,
} from './features/portal/data-access/portal-dev-fallback.service';
import { SETTINGS_DEMO_FALLBACK } from './features/settings/data-access/settings-demo-fallback.token';
import { SettingsDevFallbackService } from './features/settings/data-access/settings-dev-fallback.service';
import { STUDENTS_DEMO_FALLBACK } from './features/students/data-access/students-demo-fallback.token';
import { StudentsDevFallbackService } from './features/students/data-access/students-dev-fallback.service';

/**
 * Development-only providers enabling clean local demo fallback when no backend
 * is running. Replaced by `app.dev-providers.prod.ts` during production builds.
 */
export const devProviders: readonly Provider[] = [
  { provide: ACADEMIC_YEAR_DEMO_FALLBACK, useExisting: AcademicYearDevFallbackService },
  { provide: DASHBOARD_DEMO_FALLBACK, useExisting: DashboardDevFallbackService },
  { provide: STUDENTS_DEMO_FALLBACK, useExisting: StudentsDevFallbackService },
  { provide: FINANCES_DEMO_FALLBACK, useExisting: FinancesDevFallbackService },
  { provide: ABSENCES_DEMO_FALLBACK, useExisting: AbsencesDevFallbackService },
  { provide: GRADES_DEMO_FALLBACK, useExisting: GradesDevFallbackService },
  { provide: IMPORT_DEMO_FALLBACK, useExisting: ImportDevFallbackService },
  { provide: SETTINGS_DEMO_FALLBACK, useExisting: SettingsDevFallbackService },
  { provide: PORTAL_DEMO_FALLBACK, useExisting: PortalDevFallbackService },
  { provide: INBOX_DEMO_FALLBACK, useExisting: InboxDevFallbackService },
  { provide: DOCUMENTS_DEMO_FALLBACK, useExisting: DocumentsDevFallbackService },
];
