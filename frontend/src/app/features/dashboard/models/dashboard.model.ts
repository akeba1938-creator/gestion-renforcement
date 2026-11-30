import { Observable } from 'rxjs';

export type DashboardPeriod = 'today' | 'month' | 'term';
export type DashboardPaymentMethod = 'WAVE' | 'ORANGE_MONEY' | 'CASH';
export type DashboardPaymentStatus = 'VALIDATED' | 'PENDING';
export type PriorityAlertTone = 'warning' | 'info' | 'success' | 'error';

/**
 * Strictly typed DTOs aligned with backend `com.ecole.saas.reporting.application.ReportingModels`
 * returned by `GET /api/v1/reporting/executive`.
 */
export interface PaymentMethodBreakdownDto {
  readonly paymentMethod: string;
  readonly collectedAmountXof: number;
  readonly paymentCount: number;
  readonly reversedAmountXof: number;
  readonly reversalCount: number;
  readonly netCollectedAmountXof: number;
}

export interface FinancialClassMetricsDto {
  readonly classRoomId: string;
  readonly classRoomCode: string;
  readonly classRoomName: string;
  readonly enrolledStudentCount: number;
  readonly totalGrossXof: number;
  readonly totalDiscountXof: number;
  readonly totalNetXof: number;
  readonly totalPaidXof: number;
  readonly totalOutstandingXof: number;
  readonly collectionRatePercent: number | string;
  readonly overdueInstallmentCount: number;
}

export interface AcademicReportViewDto {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly evaluationPeriodId: string | null;
  readonly evaluationPeriodCode: string | null;
  readonly gradingScale: number;
  readonly classCount: number;
  readonly totalActiveStudentsInSchool: number;
  readonly totalEnrolledInScope: number;
  readonly totalCapacityInScope: number;
  readonly occupancyRatePercent: number | string;
  readonly reportCardCount: number;
  readonly rankedStudentCount: number;
  readonly passedStudentCount: number;
  readonly passRatePercent: number | string;
  readonly overallAverage: number | string | null;
  readonly draftReportCardCount: number;
  readonly validatedReportCardCount: number;
  readonly lockedReportCardCount: number;
  readonly generatedAt: string;
}

export interface AttendanceReportViewDto {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly fromDate: string | null;
  readonly toDate: string | null;
  readonly sessionCount: number;
  readonly totalRecords: number;
  readonly presentCount: number;
  readonly lateCount: number;
  readonly totalLateMinutes: number;
  readonly absentCount: number;
  readonly justifiedAbsenceCount: number;
  readonly unjustifiedAbsenceCount: number;
  readonly excusedCount: number;
  readonly attendanceRatePercent: number | string;
  readonly generatedAt: string;
}

export interface FinancialReportViewDto {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly currency: string;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly fromDate: string | null;
  readonly toDate: string | null;
  readonly totalInvoiceCount: number;
  readonly draftInvoiceCount: number;
  readonly issuedInvoiceCount: number;
  readonly partiallyPaidInvoiceCount: number;
  readonly paidInvoiceCount: number;
  readonly cancelledInvoiceCount: number;
  readonly totalGrossXof: number;
  readonly totalDiscountXof: number;
  readonly totalNetXof: number;
  readonly totalInvoicePaidXof: number;
  readonly totalOutstandingXof: number;
  readonly collectionRatePercent: number | string;
  readonly overdueInstallmentCount: number;
  readonly overdueAmountXof: number;
  readonly pendingAdjustmentCount: number;
  readonly pendingAdjustmentXof: number;
  readonly collectedPaymentsCount: number;
  readonly collectedPaymentsXof: number;
  readonly reversalsCount: number;
  readonly reversalsXof: number;
  readonly netCollectedXof: number;
  readonly ledgerNetBalanceXof: number;
  readonly ledgerConsistentWithInvoices: boolean;
  readonly paymentMethods: readonly PaymentMethodBreakdownDto[];
  readonly classes: readonly FinancialClassMetricsDto[];
  readonly generatedAt: string;
}

export interface OperationsReportViewDto {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly totalDocuments: number;
  readonly issuedDocumentsCount: number;
  readonly totalImportJobs: number;
  readonly previewReadyImportsCount: number;
  readonly validationFailedImportsCount: number;
  readonly completedImportsCount: number;
  readonly completedWithErrorsImportsCount: number;
  readonly failedImportsCount: number;
  readonly totalImportedErrorRows: number;
  readonly generatedAt: string;
}

export interface ExecutiveReportViewDto {
  readonly schoolCode: string;
  readonly schoolName: string;
  readonly currency: string;
  readonly academicYearId: string | null;
  readonly academicYearCode: string | null;
  readonly evaluationPeriodId: string | null;
  readonly evaluationPeriodCode: string | null;
  readonly fromDate: string | null;
  readonly toDate: string | null;
  readonly academic: AcademicReportViewDto;
  readonly attendance: AttendanceReportViewDto;
  readonly financial: FinancialReportViewDto;
  readonly operations: OperationsReportViewDto;
  readonly generatedAt: string;
}

export interface DashboardKpis {
  readonly enrolledStudents: number;
  readonly enrolledDeltaLabel: string;
  readonly enrolledComparisonLabel: string;
  readonly collectedFcfa: number;
  readonly collectedTrendLabel: string;
  readonly collectedComparisonLabel: string;
  readonly overdueFcfa: number;
  readonly overdueFamiliesCount: number;
  readonly overdueSubLabel: string;
  readonly attendanceRatePercent: number;
  readonly attendanceTrendLabel: string;
  readonly absencesTodayCount: number;
}

export interface MonthlyCollectionPoint {
  readonly monthKey: string;
  readonly monthLabel: string;
  readonly collectedFcfa: number;
  readonly targetFcfa: number;
  readonly isPeak?: boolean;
}

export interface PriorityAlert {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly tone: PriorityAlertTone;
  readonly route: string;
  readonly actionLabel: string;
}

export interface DashboardPaymentRecord {
  readonly id: string;
  readonly receiptRef: string;
  readonly studentName: string;
  readonly studentInitials: string;
  readonly matricule: string;
  readonly className: string;
  readonly recordedAtUtc: string;
  readonly method: DashboardPaymentMethod;
  readonly status: DashboardPaymentStatus;
  readonly amountFcfa: number;
}

export interface DashboardSnapshot {
  readonly period: DashboardPeriod;
  readonly generatedAtUtc: string;
  readonly kpis: DashboardKpis;
  readonly monthlyEvolution: readonly MonthlyCollectionPoint[];
  readonly evolutionNote: string;
  readonly totalCumulativeFcfa: number;
  readonly priorityAlerts: readonly PriorityAlert[];
  readonly recentPayments: readonly DashboardPaymentRecord[];
  readonly totalTransactionsCount: number;
}

export interface QuickStudentDraft {
  readonly firstName: string;
  readonly lastName: string;
  readonly className: string;
  readonly guardianPhone: string;
}

export interface DashboardApi {
  getSnapshot(
    period: DashboardPeriod,
    academicYearId?: string | null
  ): Observable<DashboardSnapshot>;
}

const PERCENT_FORMATTER = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const INTEGER_FORMATTER = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
});

const PAYMENT_METHOD_SHORT_LABELS: Readonly<Record<string, string>> = {
  MOBILE_MONEY_WAVE: 'Wave',
  MOBILE_MONEY_OM: 'Orange M.',
  MOBILE_MONEY_FREE: 'Free M.',
  CASH: 'Espèces',
  BANK_TRANSFER: 'Virement',
  CHECK: 'Chèque',
  OTHER: 'Autre',
};

function parseDecimalPercent(value: number | string | null | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value * 10) / 10 : 0;
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? Math.round(parsed * 10) / 10 : 0;
  }
  return 0;
}

function formatFcfaLabel(amountXof: number): string {
  const formatted = INTEGER_FORMATTER.format(Math.trunc(amountXof)).replace(/\u202F/g, '\u00A0');
  return `${formatted}\u00A0FCFA`;
}

/**
 * Computes ISO `YYYY-MM-DD` date bounds in `Africa/Dakar` timezone for the
 * `fromDate` / `toDate` query parameters accepted by `GET /api/v1/reporting/executive`.
 */
export function buildDashboardPeriodDateRange(
  period: DashboardPeriod,
  referenceDate: Date = new Date()
): { readonly fromDate: string; readonly toDate: string } {
  const dakarFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Dakar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const todayIso = dakarFormatter.format(referenceDate);
  const [yearStr, monthStr] = todayIso.split('-');
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);

  if (period === 'today') {
    return { fromDate: todayIso, toDate: todayIso };
  }

  if (period === 'month') {
    return {
      fromDate: `${yearStr}-${monthStr}-01`,
      toDate: todayIso,
    };
  }

  const termStartMonth = Math.max(1, month - 2);
  const termStartMonthStr = String(termStartMonth).padStart(2, '0');
  return {
    fromDate: `${year}-${termStartMonthStr}-01`,
    toDate: todayIso,
  };
}

function buildEvolutionPoints(
  financial: FinancialReportViewDto,
  period: DashboardPeriod
): readonly MonthlyCollectionPoint[] {
  const activeClasses = (financial.classes ?? []).filter(
    (cls) => cls.totalNetXof > 0 || cls.totalPaidXof > 0
  );

  if (activeClasses.length > 0) {
    const topClasses = [...activeClasses]
      .sort((a, b) => b.totalPaidXof - a.totalPaidXof)
      .slice(0, 6);
    const maxCollected = topClasses.reduce((max, cls) => Math.max(max, cls.totalPaidXof), 0);

    return topClasses.map((cls) => ({
      monthKey: cls.classRoomId,
      monthLabel: cls.classRoomCode || cls.classRoomName,
      collectedFcfa: Math.trunc(cls.totalPaidXof),
      targetFcfa: Math.trunc(cls.totalNetXof),
      isPeak: maxCollected > 0 && cls.totalPaidXof === maxCollected,
    }));
  }

  const activeMethods = (financial.paymentMethods ?? []).filter(
    (item) => item.netCollectedAmountXof > 0 || item.collectedAmountXof > 0
  );

  if (activeMethods.length > 0) {
    const maxMethod = activeMethods.reduce(
      (max, item) => Math.max(max, item.netCollectedAmountXof),
      0
    );
    return activeMethods.slice(0, 6).map((item) => ({
      monthKey: item.paymentMethod,
      monthLabel: PAYMENT_METHOD_SHORT_LABELS[item.paymentMethod] ?? item.paymentMethod,
      collectedFcfa: Math.trunc(item.netCollectedAmountXof),
      targetFcfa: Math.trunc(item.collectedAmountXof),
      isPeak: maxMethod > 0 && item.netCollectedAmountXof === maxMethod,
    }));
  }

  const netCollected = Math.trunc(financial.netCollectedXof ?? 0);
  const totalNet = Math.trunc(financial.totalNetXof ?? 0);
  if (netCollected > 0 || totalNet > 0) {
    const periodLabel =
      period === 'today' ? "Aujourd'hui" : period === 'month' ? 'Ce mois' : 'Trimestre';
    return [
      {
        monthKey: period,
        monthLabel: periodLabel,
        collectedFcfa: netCollected,
        targetFcfa: totalNet > 0 ? totalNet : netCollected,
        isPeak: true,
      },
    ];
  }

  return [];
}

function buildPriorityAlerts(dto: ExecutiveReportViewDto): readonly PriorityAlert[] {
  const alerts: PriorityAlert[] = [];

  const overdueCount = Math.trunc(dto.financial?.overdueInstallmentCount ?? 0);
  if (overdueCount > 0) {
    const overdueAmount = formatFcfaLabel(dto.financial.overdueAmountXof ?? 0);
    alerts.push({
      id: 'alert-overdue',
      title:
        overdueCount > 1
          ? `${overdueCount} échéances en retard`
          : '1 échéance en retard',
      subtitle: `${overdueAmount} d'impayés à relancer auprès des familles`,
      tone: 'warning',
      route: '/finances',
      actionLabel: 'Voir',
    });
  }

  const unjustifiedAbsences = Math.trunc(dto.attendance?.unjustifiedAbsenceCount ?? 0);
  if (unjustifiedAbsences > 0) {
    alerts.push({
      id: 'alert-attendance',
      title:
        unjustifiedAbsences > 1
          ? `${unjustifiedAbsences} absences non justifiées`
          : '1 absence non justifiée',
      subtitle: 'Suivi et régularisation des présences à vérifier',
      tone: 'info',
      route: '/absences',
      actionLabel: 'Voir',
    });
  }

  const draftCards = Math.trunc(dto.academic?.draftReportCardCount ?? 0);
  if (draftCards > 0) {
    alerts.push({
      id: 'alert-report-cards',
      title:
        draftCards > 1
          ? `${draftCards} bulletins en brouillon`
          : '1 bulletin en brouillon',
      subtitle: 'Validation pédagogique attendue avant publication',
      tone: 'info',
      route: '/grades',
      actionLabel: 'Voir',
    });
  }

  const failedOrErroredImports =
    Math.trunc(dto.operations?.failedImportsCount ?? 0) +
    Math.trunc(dto.operations?.completedWithErrorsImportsCount ?? 0) +
    Math.trunc(dto.operations?.previewReadyImportsCount ?? 0);
  if (failedOrErroredImports > 0) {
    const errorRows = Math.trunc(dto.operations?.totalImportedErrorRows ?? 0);
    alerts.push({
      id: 'alert-imports',
      title:
        failedOrErroredImports > 1
          ? `${failedOrErroredImports} imports à contrôler`
          : '1 import à contrôler',
      subtitle:
        errorRows > 0
          ? `${errorRows} ligne(s) en anomalie détectée(s)`
          : 'Prévisualisation ou validation finale disponible',
      tone: errorRows > 0 ? 'warning' : 'success',
      route: '/import',
      actionLabel: 'Voir',
    });
  }

  return alerts.slice(0, 4);
}

/**
 * Maps the backend `ExecutiveReportView` payload into the strongly typed UI
 * `DashboardSnapshot` without inventing synthetic transactions or client-side numbers.
 */
export function mapExecutiveReportToSnapshot(
  dto: ExecutiveReportViewDto,
  period: DashboardPeriod
): DashboardSnapshot {
  const enrolledStudents = Math.trunc(
    dto.academic?.totalActiveStudentsInSchool ?? dto.academic?.totalEnrolledInScope ?? 0
  );
  const classCount = Math.trunc(dto.academic?.classCount ?? 0);
  const occupancyRate = parseDecimalPercent(dto.academic?.occupancyRatePercent);

  const collectedFcfa = Math.trunc(
    dto.financial?.netCollectedXof ?? dto.financial?.collectedPaymentsXof ?? 0
  );
  const collectionRate = parseDecimalPercent(dto.financial?.collectionRatePercent);
  const overdueFcfa = Math.trunc(dto.financial?.overdueAmountXof ?? 0);
  const overdueCount = Math.trunc(dto.financial?.overdueInstallmentCount ?? 0);
  const totalNetXof = Math.trunc(dto.financial?.totalNetXof ?? 0);
  const totalCumulativeFcfa = Math.trunc(
    dto.financial?.totalInvoicePaidXof ?? dto.financial?.netCollectedXof ?? 0
  );

  const attendanceRatePercent = parseDecimalPercent(dto.attendance?.attendanceRatePercent);
  const sessionCount = Math.trunc(dto.attendance?.sessionCount ?? 0);
  const absentCount = Math.trunc(dto.attendance?.absentCount ?? 0);

  const periodComparisonLabel: Readonly<Record<DashboardPeriod, string>> = {
    today: 'cumul net du jour',
    month: 'cumul net du mois',
    term: 'cumul net du trimestre',
  };

  const monthlyEvolution = buildEvolutionPoints(dto.financial, period);
  const evolutionNote =
    totalNetXof > 0
      ? `Taux de recouvrement : ${PERCENT_FORMATTER.format(collectionRate)} % sur ${formatFcfaLabel(totalNetXof)} facturés`
      : '';

  return {
    period,
    generatedAtUtc: dto.generatedAt || new Date().toISOString(),
    kpis: {
      enrolledStudents,
      enrolledDeltaLabel:
        classCount > 0 ? `${classCount} ${classCount > 1 ? 'classes' : 'classe'}` : '0 classe',
      enrolledComparisonLabel:
        dto.academicYearCode
          ? `Année ${dto.academicYearCode.replace('-', '–')}`
          : occupancyRate > 0
            ? `Occupation ${PERCENT_FORMATTER.format(occupancyRate)} %`
            : 'Effectif actif',
      collectedFcfa,
      collectedTrendLabel: `${PERCENT_FORMATTER.format(collectionRate)} %`,
      collectedComparisonLabel: periodComparisonLabel[period],
      overdueFcfa,
      overdueFamiliesCount: overdueCount,
      overdueSubLabel:
        overdueCount > 1
          ? 'échéances échues'
          : overdueCount === 1
            ? 'échéance échue'
            : 'aucun impayé',
      attendanceRatePercent,
      attendanceTrendLabel:
        sessionCount > 0
          ? `${sessionCount} ${sessionCount > 1 ? 'appels' : 'appel'}`
          : '—',
      absencesTodayCount: absentCount,
    },
    monthlyEvolution,
    evolutionNote,
    totalCumulativeFcfa,
    priorityAlerts: buildPriorityAlerts(dto),
    recentPayments: [],
    totalTransactionsCount: Math.trunc(dto.financial?.collectedPaymentsCount ?? 0),
  };
}
