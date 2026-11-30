import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { problemDetailInterceptor } from '../../../core/interceptors/problem-detail.interceptor';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import { ExecutiveReportViewDto } from '../models/dashboard.model';
import { DashboardApiService } from './dashboard-api.service';
import { DASHBOARD_DEMO_FALLBACK } from './dashboard-demo-fallback.token';
import { DashboardDevFallbackService } from './dashboard-dev-fallback.service';

const SAMPLE_EXECUTIVE_REPORT: ExecutiveReportViewDto = {
  schoolCode: 'LYC-DKR-01',
  schoolName: 'Lycée Excellence Dakar',
  currency: 'XOF',
  academicYearId: '11111111-1111-4111-8111-111111111111',
  academicYearCode: '2026-2027',
  evaluationPeriodId: '22222222-2222-4222-8222-222222222222',
  evaluationPeriodCode: 'T1',
  fromDate: '2026-11-01',
  toDate: '2026-11-30',
  academic: {
    schoolCode: 'LYC-DKR-01',
    schoolName: 'Lycée Excellence Dakar',
    academicYearId: '11111111-1111-4111-8111-111111111111',
    academicYearCode: '2026-2027',
    evaluationPeriodId: '22222222-2222-4222-8222-222222222222',
    evaluationPeriodCode: 'T1',
    gradingScale: 20,
    classCount: 16,
    totalActiveStudentsInSchool: 512,
    totalEnrolledInScope: 512,
    totalCapacityInScope: 600,
    occupancyRatePercent: 85.3,
    reportCardCount: 480,
    rankedStudentCount: 470,
    passedStudentCount: 410,
    passRatePercent: 87.2,
    overallAverage: 13.4,
    draftReportCardCount: 4,
    validatedReportCardCount: 200,
    lockedReportCardCount: 276,
    generatedAt: '2026-11-30T10:00:00Z',
  },
  attendance: {
    schoolCode: 'LYC-DKR-01',
    schoolName: 'Lycée Excellence Dakar',
    academicYearId: '11111111-1111-4111-8111-111111111111',
    academicYearCode: '2026-2027',
    fromDate: '2026-11-01',
    toDate: '2026-11-30',
    sessionCount: 96,
    totalRecords: 3200,
    presentCount: 3040,
    lateCount: 40,
    totalLateMinutes: 320,
    absentCount: 120,
    justifiedAbsenceCount: 95,
    unjustifiedAbsenceCount: 25,
    excusedCount: 0,
    attendanceRatePercent: '95.0',
    generatedAt: '2026-11-30T10:00:00Z',
  },
  financial: {
    schoolCode: 'LYC-DKR-01',
    schoolName: 'Lycée Excellence Dakar',
    currency: 'XOF',
    academicYearId: '11111111-1111-4111-8111-111111111111',
    academicYearCode: '2026-2027',
    fromDate: '2026-11-01',
    toDate: '2026-11-30',
    totalInvoiceCount: 512,
    draftInvoiceCount: 0,
    issuedInvoiceCount: 80,
    partiallyPaidInvoiceCount: 42,
    paidInvoiceCount: 390,
    cancelledInvoiceCount: 0,
    totalGrossXof: 12000000,
    totalDiscountXof: 500000,
    totalNetXof: 11500000,
    totalInvoicePaidXof: 9850000,
    totalOutstandingXof: 1650000,
    collectionRatePercent: 85.65,
    overdueInstallmentCount: 14,
    overdueAmountXof: 940000,
    pendingAdjustmentCount: 0,
    pendingAdjustmentXof: 0,
    collectedPaymentsCount: 138,
    collectedPaymentsXof: 6900000,
    reversalsCount: 1,
    reversalsXof: 50000,
    netCollectedXof: 6850000,
    ledgerNetBalanceXof: 6850000,
    ledgerConsistentWithInvoices: true,
    paymentMethods: [
      {
        paymentMethod: 'MOBILE_MONEY_WAVE',
        collectedAmountXof: 4000000,
        paymentCount: 80,
        reversedAmountXof: 0,
        reversalCount: 0,
        netCollectedAmountXof: 4000000,
      },
      {
        paymentMethod: 'CASH',
        collectedAmountXof: 2900000,
        paymentCount: 58,
        reversedAmountXof: 50000,
        reversalCount: 1,
        netCollectedAmountXof: 2850000,
      },
    ],
    classes: [
      {
        classRoomId: 'cls-1',
        classRoomCode: 'TS2',
        classRoomName: 'Terminale S2',
        enrolledStudentCount: 42,
        totalGrossXof: 4200000,
        totalDiscountXof: 200000,
        totalNetXof: 4000000,
        totalPaidXof: 3600000,
        totalOutstandingXof: 400000,
        collectionRatePercent: 90.0,
        overdueInstallmentCount: 3,
      },
      {
        classRoomId: 'cls-2',
        classRoomCode: '3A',
        classRoomName: '3ème A',
        enrolledStudentCount: 38,
        totalGrossXof: 3000000,
        totalDiscountXof: 0,
        totalNetXof: 3000000,
        totalPaidXof: 2450000,
        totalOutstandingXof: 550000,
        collectionRatePercent: 81.7,
        overdueInstallmentCount: 5,
      },
    ],
    generatedAt: '2026-11-30T10:00:00Z',
  },
  operations: {
    schoolCode: 'LYC-DKR-01',
    schoolName: 'Lycée Excellence Dakar',
    academicYearId: '11111111-1111-4111-8111-111111111111',
    academicYearCode: '2026-2027',
    totalDocuments: 120,
    issuedDocumentsCount: 118,
    totalImportJobs: 4,
    previewReadyImportsCount: 1,
    validationFailedImportsCount: 0,
    completedImportsCount: 3,
    completedWithErrorsImportsCount: 0,
    failedImportsCount: 0,
    totalImportedErrorRows: 0,
    generatedAt: '2026-11-30T10:00:00Z',
  },
  generatedAt: '2026-11-30T10:00:00Z',
};

describe('DashboardApiService', () => {
  describe('production mode (no dev fallback provider)', () => {
    let service: DashboardApiService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([problemDetailInterceptor])),
          provideHttpClientTesting(),
        ],
      });
      service = TestBed.inject(DashboardApiService);
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      httpMock.verify();
    });

    it('requests GET /api/v1/reporting/executive with period date bounds, optional academicYearId, and zero tenantId', async () => {
      const yearId = '11111111-1111-4111-8111-111111111111';
      const promise = firstValueFrom(service.getSnapshot('month', yearId));

      const req = httpMock.expectOne((r) => r.url === '/api/v1/reporting/executive');
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('fromDate')).toMatch(/^\d{4}-\d{2}-01$/);
      expect(req.request.params.get('toDate')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(req.request.params.get('academicYearId')).toBe(yearId);
      expect(req.request.params.has('tenantId')).toBe(false);
      expect(req.request.headers.has('X-Tenant-Id')).toBe(false);

      req.flush(SAMPLE_EXECUTIVE_REPORT);

      const snapshot = await promise;
      expect(snapshot.period).toBe('month');
      expect(snapshot.kpis.enrolledStudents).toBe(512);
      expect(snapshot.kpis.collectedFcfa).toBe(6850000);
      expect(snapshot.kpis.overdueFcfa).toBe(940000);
      expect(snapshot.kpis.overdueFamiliesCount).toBe(14);
      expect(snapshot.kpis.attendanceRatePercent).toBe(95.0);
      expect(snapshot.kpis.absencesTodayCount).toBe(120);
      expect(snapshot.totalCumulativeFcfa).toBe(9850000);
      expect(snapshot.totalTransactionsCount).toBe(138);
      expect(snapshot.monthlyEvolution.length).toBe(2);
      expect(snapshot.monthlyEvolution[0]?.monthLabel).toBe('TS2');
      expect(snapshot.monthlyEvolution[0]?.isPeak).toBe(true);
      expect(snapshot.priorityAlerts.length).toBe(4);
      expect(snapshot.priorityAlerts[0]?.route).toBe('/finances');
    });

    it('omits academicYearId when null or omitted and computes identical day range for today', async () => {
      const promise = firstValueFrom(service.getSnapshot('today'));

      const req = httpMock.expectOne((r) => r.url === '/api/v1/reporting/executive');
      expect(req.request.params.has('academicYearId')).toBe(false);
      expect(req.request.params.get('fromDate')).toBe(req.request.params.get('toDate'));

      req.flush(SAMPLE_EXECUTIVE_REPORT);

      const snapshot = await promise;
      expect(snapshot.period).toBe('today');
      expect(snapshot.kpis.collectedComparisonLabel).toBe('cumul net du jour');
    });

    it('propagates RFC 9457 ProblemDetailError when backend returns an error in production', async () => {
      const promise = firstValueFrom(service.getSnapshot('term'));

      const req = httpMock.expectOne((r) => r.url === '/api/v1/reporting/executive');
      req.flush(
        {
          type: 'urn:ecole:problem:reporting-unavailable',
          title: 'Reporting indisponible',
          status: 503,
          detail: 'Le moteur de reporting exécutif est temporairement saturé.',
          requestId: 'req-exec-prod-503',
        },
        { status: 503, statusText: 'Service Unavailable' }
      );

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
      try {
        await promise;
      } catch (err) {
        const problem = (err as ProblemDetailError).problem;
        expect(problem.status).toBe(503);
        expect(problem.requestId).toBe('req-exec-prod-503');
      }
    });
  });

  describe('development fallback guard', () => {
    let service: DashboardApiService;
    let httpMock: HttpTestingController;
    let authService: AuthService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([problemDetailInterceptor])),
          provideHttpClientTesting(),
          { provide: DASHBOARD_DEMO_FALLBACK, useExisting: DashboardDevFallbackService },
        ],
      });
      service = TestBed.inject(DashboardApiService);
      httpMock = TestBed.inject(HttpTestingController);
      authService = TestBed.inject(AuthService);
    });

    afterEach(() => {
      authService.clearSession();
      httpMock.verify();
    });

    it('falls back to demo snapshot ONLY when dev demo session is active and backend is unreachable', async () => {
      authService.setSession('demo-memory-token', {
        id: 'usr-demo',
        fullName: 'Direction Démo',
        email: 'direction@ecole-demo.invalid',
        role: 'DIRECTOR',
        tenantId: 'tenant-demo-01',
        tenantName: 'Groupe Scolaire Démo',
      });

      const promise = firstValueFrom(service.getSnapshot('month'));
      const req = httpMock.expectOne((r) => r.url === '/api/v1/reporting/executive');
      req.error(new ProgressEvent('error'));

      const snapshot = await promise;
      expect(snapshot.kpis.enrolledStudents).toBe(482);
      expect(snapshot.kpis.collectedFcfa).toBe(6450000);
      expect(snapshot.recentPayments.length).toBeGreaterThan(0);
    });

    it('does NOT fall back when authenticated with a real JWT access token', async () => {
      authService.setSession('real-jwt-access-token', {
        id: 'usr-real',
        fullName: 'Directrice Réelle',
        email: 'direction@lycee.sn',
        role: 'DIRECTOR',
        tenantId: 'tenant-real-01',
        tenantName: 'Lycée Dakar',
      });

      const promise = firstValueFrom(service.getSnapshot('month'));
      const req = httpMock.expectOne((r) => r.url === '/api/v1/reporting/executive');
      req.error(new ProgressEvent('error'));

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
    });

    it('does NOT swallow structured RFC 9457 errors carrying requestId even in demo session', async () => {
      authService.setSession('demo-memory-token', {
        id: 'usr-demo',
        fullName: 'Direction Démo',
        email: 'direction@ecole-demo.invalid',
        role: 'DIRECTOR',
        tenantId: 'tenant-demo-01',
        tenantName: 'Groupe Scolaire Démo',
      });

      const promise = firstValueFrom(service.getSnapshot('month'));
      const req = httpMock.expectOne((r) => r.url === '/api/v1/reporting/executive');
      req.flush(
        {
          type: 'urn:ecole:problem:forbidden',
          title: 'Accès refusé',
          status: 403,
          detail: 'Droits insuffisants pour consulter le tableau de bord exécutif.',
          requestId: 'req-exec-403',
        },
        { status: 403, statusText: 'Forbidden' }
      );

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
    });
  });
});
