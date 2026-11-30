import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { problemDetailInterceptor } from '../interceptors/problem-detail.interceptor';
import {
  AcademicYearPageResponseDto,
  AcademicYearResponseDto,
} from '../models/academic-year.model';
import { ProblemDetailError } from '../models/problem-detail.model';
import { ACADEMIC_YEAR_DEMO_FALLBACK } from './academic-year-demo-fallback.token';
import { AcademicYearDevFallbackService } from './academic-year-dev-fallback.service';
import { AcademicYearService } from './academic-year.service';

const YEAR_2026: AcademicYearResponseDto = {
  id: 'ay-2026',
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
  id: 'ay-2025',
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

describe('AcademicYearService', () => {
  describe('production mode (no dev fallback provider)', () => {
    let service: AcademicYearService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([problemDetailInterceptor])),
          provideHttpClientTesting(),
        ],
      });
      service = TestBed.inject(AcademicYearService);
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      httpMock.verify();
    });

    it('fetches /api/v1/academic/years and /current without tenantId and selects the active year', async () => {
      const promise = firstValueFrom(service.loadYears());

      const listReq = httpMock.expectOne((r) => r.url === '/api/v1/academic/years');
      expect(listReq.request.method).toBe('GET');
      expect(listReq.request.params.has('tenantId')).toBe(false);
      expect(listReq.request.headers.has('X-Tenant-Id')).toBe(false);

      const currentReq = httpMock.expectOne('/api/v1/academic/years/current');
      expect(currentReq.request.method).toBe('GET');
      expect(currentReq.request.params.has('tenantId')).toBe(false);

      const page: AcademicYearPageResponseDto = {
        content: [YEAR_2026, YEAR_2025],
        page: 0,
        size: 20,
        totalElements: 2,
        totalPages: 1,
        first: true,
        last: true,
      };
      listReq.flush(page);
      currentReq.flush(YEAR_2026);

      const years = await promise;
      expect(years.length).toBe(2);
      expect(service.selectedYearId()).toBe('ay-2026');
      expect(service.selectedYear()?.displayLabel).toBe('2026–2027');
      expect(service.hasMultipleYears()).toBe(true);
      expect(service.isConsultingNonCurrentYear()).toBe(false);

      service.selectYear('ay-2025');
      expect(service.selectedYearId()).toBe('ay-2025');
      expect(service.selectedYear()?.displayLabel).toBe('2025–2026');
      expect(service.isConsultingNonCurrentYear()).toBe(true);
    });

    it('falls back to /current alone when /years is restricted', async () => {
      const promise = firstValueFrom(service.loadYears());

      const listReq = httpMock.expectOne((r) => r.url === '/api/v1/academic/years');
      const currentReq = httpMock.expectOne('/api/v1/academic/years/current');

      listReq.flush({ status: 403 }, { status: 403, statusText: 'Forbidden' });
      currentReq.flush(YEAR_2026);

      const years = await promise;
      expect(years.length).toBe(1);
      expect(service.selectedYear()?.displayLabel).toBe('2026–2027');
      expect(service.hasMultipleYears()).toBe(false);
    });

    it('propagates error in production when both endpoints fail', async () => {
      const promise = firstValueFrom(service.loadYears());

      const listReq = httpMock.expectOne((r) => r.url === '/api/v1/academic/years');
      const currentReq = httpMock.expectOne('/api/v1/academic/years/current');

      listReq.flush(
        { status: 503, title: 'Indisponible', detail: 'Service arrêté', requestId: 'req-ay-503' },
        { status: 503, statusText: 'Service Unavailable' }
      );
      currentReq.flush(
        { status: 503, title: 'Indisponible', detail: 'Service arrêté', requestId: 'req-ay-503' },
        { status: 503, statusText: 'Service Unavailable' }
      );

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
      expect(service.loading()).toBe(false);
    });
  });

  describe('development fallback guard', () => {
    let service: AcademicYearService;
    let httpMock: HttpTestingController;
    let authService: AuthService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([problemDetailInterceptor])),
          provideHttpClientTesting(),
          { provide: ACADEMIC_YEAR_DEMO_FALLBACK, useExisting: AcademicYearDevFallbackService },
        ],
      });
      service = TestBed.inject(AcademicYearService);
      httpMock = TestBed.inject(HttpTestingController);
      authService = TestBed.inject(AuthService);
    });

    afterEach(() => {
      authService.clearSession();
      httpMock.verify();
    });

    it('falls back to demo academic years ONLY when demo session is active and backend is unreachable', async () => {
      authService.setSession('demo-memory-token', {
        id: 'usr-demo',
        fullName: 'Direction Démo',
        email: 'direction@ecole-demo.invalid',
        role: 'DIRECTOR',
        tenantId: 'tenant-demo-01',
        tenantName: 'École Démo',
      });

      const promise = firstValueFrom(service.loadYears());

      const listReq = httpMock.expectOne((r) => r.url === '/api/v1/academic/years');
      const currentReq = httpMock.expectOne('/api/v1/academic/years/current');
      listReq.error(new ProgressEvent('error'));
      currentReq.error(new ProgressEvent('error'));

      const years = await promise;
      expect(years.length).toBe(2);
      expect(service.selectedYear()?.displayLabel).toBe('2026–2027');
      expect(service.hasMultipleYears()).toBe(true);
    });
  });
});
