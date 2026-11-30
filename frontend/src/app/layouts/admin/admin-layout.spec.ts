import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import {
  AcademicYearPageResponseDto,
  AcademicYearResponseDto,
} from '../../core/models/academic-year.model';
import { UserRole } from '../../core/models/user.model';
import { ACADEMIC_YEAR_DEMO_FALLBACK } from '../../core/services/academic-year-demo-fallback.token';
import { AcademicYearDevFallbackService } from '../../core/services/academic-year-dev-fallback.service';
import { AcademicYearService } from '../../core/services/academic-year.service';
import { AdminLayoutComponent } from './admin-layout';

const YEAR_2026: AcademicYearResponseDto = {
  id: 'ay-2026-2027',
  code: '2026-2027',
  label: 'Année scolaire 2026-2027',
  startDate: '2026-10-01',
  endDate: '2027-07-31',
  periodSystem: 'TRIMESTER',
  status: 'ACTIVE',
  current: true,
  closedAt: null,
  archivedAt: null,
  createdAt: '2026-09-01T08:00:00Z',
  updatedAt: '2026-09-01T08:00:00Z',
};

const YEAR_2025: AcademicYearResponseDto = {
  id: 'ay-2025-2026',
  code: '2025-2026',
  label: 'Année scolaire 2025-2026',
  startDate: '2025-10-01',
  endDate: '2026-07-31',
  periodSystem: 'TRIMESTER',
  status: 'CLOSED',
  current: false,
  closedAt: '2026-08-01T10:00:00Z',
  archivedAt: null,
  createdAt: '2025-09-01T08:00:00Z',
  updatedAt: '2026-08-01T10:00:00Z',
};

function setUserRole(authService: AuthService, role: UserRole, token = 'memory-jwt'): void {
  authService.setSession(token, {
    id: `usr-${role.toLowerCase()}`,
    fullName: 'Moussa Diop',
    email: `${role.toLowerCase()}@ecole-demo.invalid`,
    role,
    tenantId: 'tenant-demo-1',
    tenantName: 'Lycée Démo',
  });
}

function flushAcademicYearRequests(
  httpMock: HttpTestingController,
  years: readonly AcademicYearResponseDto[] = [YEAR_2026, YEAR_2025],
  current: AcademicYearResponseDto | null = YEAR_2026
): void {
  const listReq = httpMock.expectOne((r) => r.url === '/api/v1/academic/years');
  const currentReq = httpMock.expectOne('/api/v1/academic/years/current');

  const page: AcademicYearPageResponseDto = {
    content: years,
    page: 0,
    size: 20,
    totalElements: years.length,
    totalPages: years.length > 0 ? 1 : 0,
    first: true,
    last: true,
  };
  listReq.flush(page);

  if (current) {
    currentReq.flush(current);
  } else {
    currentReq.flush({ status: 404 }, { status: 404, statusText: 'Not Found' });
  }
}

describe('AdminLayoutComponent', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let academicYearService: AcademicYearService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ACADEMIC_YEAR_DEMO_FALLBACK, useExisting: AcademicYearDevFallbackService },
      ],
    }).compileComponents();
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    academicYearService = TestBed.inject(AcademicYearService);
  });

  afterEach(() => {
    academicYearService.reset();
    authService.clearSession();
    httpMock.verify();
  });

  it('renders a skip-to-content link targeting #main-content', () => {
    setUserRole(authService, 'DIRECTOR');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    flushAcademicYearRequests(httpMock);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const skipLink = el.querySelector<HTMLAnchorElement>('a.skip-to-content');
    const main = el.querySelector<HTMLElement>('main#main-content');

    expect(skipLink).not.toBeNull();
    expect(skipLink?.getAttribute('href')).toBe('#main-content');
    expect(main).not.toBeNull();
    expect(main?.getAttribute('tabindex')).toBe('-1');
  });

  it('filters navigation menu entries for CASHIER so no link leads to /forbidden', () => {
    setUserRole(authService, 'CASHIER');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    flushAcademicYearRequests(httpMock);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('aside nav a')).map((a) =>
      a.getAttribute('href')
    );

    expect(links).toEqual(['/dashboard', '/students', '/finances']);
    expect(links).not.toContain('/grades');
    expect(links).not.toContain('/absences');
    expect(links).not.toContain('/documents');
    expect(links).not.toContain('/import');
    expect(links).not.toContain('/settings');
  });

  it('shows all 8 admin navigation entries for DIRECTOR and only permitted ones for ADMIN_SAAS and TEACHER', () => {
    setUserRole(authService, 'DIRECTOR');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    flushAcademicYearRequests(httpMock);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const directorLinks = Array.from(el.querySelectorAll<HTMLAnchorElement>('aside nav a')).map(
      (a) => a.getAttribute('href')
    );
    expect(directorLinks).toEqual([
      '/dashboard',
      '/students',
      '/grades',
      '/absences',
      '/finances',
      '/documents',
      '/import',
      '/settings',
    ]);

    setUserRole(authService, 'ADMIN_SAAS');
    fixture.detectChanges();
    const adminSaasLinks = Array.from(el.querySelectorAll<HTMLAnchorElement>('aside nav a')).map(
      (a) => a.getAttribute('href')
    );
    expect(adminSaasLinks).toEqual(['/dashboard', '/finances', '/settings']);

    setUserRole(authService, 'TEACHER');
    fixture.detectChanges();
    const teacherLinks = Array.from(el.querySelectorAll<HTMLAnchorElement>('aside nav a')).map(
      (a) => a.getAttribute('href')
    );
    expect(teacherLinks).toEqual(['/grades', '/absences', '/import']);
  });

  it('loads real academic years from API, selects the active year, and allows switching consultation year', () => {
    setUserRole(authService, 'DIRECTOR');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="academic-year-loading"]')).not.toBeNull();

    flushAcademicYearRequests(httpMock, [YEAR_2026, YEAR_2025], YEAR_2026);
    fixture.detectChanges();

    const sidebar = el.querySelector('#admin-sidebar');
    expect(sidebar?.classList.contains('bg-neutral')).toBe(true);
    expect(sidebar?.classList.contains('text-neutral-content')).toBe(true);

    const yearSelect = el.querySelector<HTMLSelectElement>('#admin-academic-year');
    expect(yearSelect).not.toBeNull();
    expect(yearSelect?.value).toBe('ay-2026-2027');
    expect(yearSelect?.options.length).toBe(2);
    expect(yearSelect?.options[0]?.textContent?.trim()).toBe('2026–2027');
    expect(el.querySelector('[data-testid="academic-year-consultation-notice"]')).toBeNull();

    if (yearSelect) {
      yearSelect.value = 'ay-2025-2026';
      yearSelect.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    }

    expect(academicYearService.selectedYearId()).toBe('ay-2025-2026');
    expect(el.querySelector('[data-testid="academic-year-consultation-notice"]')).not.toBeNull();
    expect(sidebar?.textContent).toContain('Moussa Diop');
    expect(sidebar?.textContent).toContain('Directeur');
  });

  it('displays static active year text without a dropdown when only one academic year exists', () => {
    setUserRole(authService, 'DIRECTOR');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    flushAcademicYearRequests(httpMock, [YEAR_2026], YEAR_2026);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('select#admin-academic-year')).toBeNull();
    const activeLabel = el.querySelector('[data-testid="active-academic-year"]');
    expect(activeLabel?.textContent?.trim()).toBe('2026–2027');
  });

  it('uses isolated dev demo fallback when demo session is active and backend is unreachable', () => {
    setUserRole(authService, 'DIRECTOR', 'demo-memory-token');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const listReq = httpMock.expectOne((r) => r.url === '/api/v1/academic/years');
    const currentReq = httpMock.expectOne('/api/v1/academic/years/current');
    listReq.error(new ProgressEvent('error'));
    currentReq.error(new ProgressEvent('error'));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const yearSelect = el.querySelector<HTMLSelectElement>('#admin-academic-year');
    expect(yearSelect).not.toBeNull();
    expect(yearSelect?.options[0]?.textContent?.trim()).toBe('2026–2027');
  });

  it('displays network status pill and updates reactively on offline/online events', () => {
    setUserRole(authService, 'DIRECTOR');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    flushAcademicYearRequests(httpMock);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const pill = el.querySelector('[data-testid="network-status-pill"]');
    expect(pill?.textContent).toContain('En ligne');

    window.dispatchEvent(new Event('offline'));
    fixture.detectChanges();
    expect(pill?.textContent).toContain('Hors-ligne');

    window.dispatchEvent(new Event('online'));
    fixture.detectChanges();
    expect(pill?.textContent).toContain('En ligne');
  });

  it('closes mobile navigation drawer on Escape and restores focus to the menu button', () => {
    setUserRole(authService, 'DIRECTOR');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    flushAcademicYearRequests(httpMock);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const menuBtn = el.querySelector<HTMLButtonElement>(
      'button[aria-controls="admin-sidebar"]'
    );
    expect(menuBtn?.getAttribute('aria-expanded')).toBe('false');

    menuBtn?.focus();
    menuBtn?.click();
    fixture.detectChanges();
    expect(menuBtn?.getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(menuBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuBtn);

    fixture.nativeElement.remove();
  });
});
