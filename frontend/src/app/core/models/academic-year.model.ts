export type AcademicYearStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
export type AcademicYearPeriodSystem = 'TRIMESTER' | 'SEMESTER';

/**
 * Strictly typed DTO aligned with backend `com.ecole.saas.academic.api.AcademicYearResponse`.
 */
export interface AcademicYearResponseDto {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly periodSystem: AcademicYearPeriodSystem;
  readonly status: AcademicYearStatus;
  readonly current: boolean;
  readonly closedAt: string | null;
  readonly archivedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/**
 * Strictly typed DTO aligned with backend `com.ecole.saas.academic.api.PageResponse<AcademicYearResponse>`.
 */
export interface AcademicYearPageResponseDto {
  readonly content: readonly AcademicYearResponseDto[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

export interface AcademicYearOption {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly displayLabel: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: AcademicYearStatus;
  readonly current: boolean;
}

export function formatAcademicYearDisplay(code: string, label: string): string {
  const normalizedCode = code.trim();
  if (normalizedCode) {
    return normalizedCode.replace('-', '–');
  }
  return label.trim() || 'Année active';
}

export function mapAcademicYearDtoToOption(dto: AcademicYearResponseDto): AcademicYearOption {
  return {
    id: dto.id,
    code: dto.code,
    label: dto.label,
    displayLabel: formatAcademicYearDisplay(dto.code, dto.label),
    startDate: dto.startDate,
    endDate: dto.endDate,
    status: dto.status,
    current: dto.current,
  };
}
