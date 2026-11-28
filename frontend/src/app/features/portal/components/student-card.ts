import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideShieldCheck } from '@lucide/angular';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge';
import { DakarDatePipe } from '../../../shared/pipes/dakar-date.pipe';
import { PortalOverviewData, buildInitials } from '../models/portal.model';

/**
 * Printable institutional digital Student ID card using semantic daisyUI 5 OKLCH tokens.
 */
@Component({
  selector: 'app-student-card',
  standalone: true,
  imports: [DakarDatePipe, StatusBadgeComponent, LucideShieldCheck],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="overflow-hidden rounded-xl border border-base-300/80 bg-base-100 shadow-xs"
      data-testid="digital-student-card"
    >
      <!-- Institutional header band -->
      <div class="flex items-center justify-between gap-3 bg-neutral px-4 py-3 text-neutral-content sm:px-5">
        <div class="flex min-w-0 items-center gap-2.5">
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-sm font-bold text-primary-content"
            aria-hidden="true"
          >
            E
          </span>
          <div class="min-w-0">
            <p class="truncate font-display text-sm font-bold tracking-tight" [title]="overview().report.schoolName">
              {{ overview().report.schoolName }}
            </p>
            <p class="truncate text-[11px] tracking-wider text-neutral-content/75 uppercase">
              Carte d’élève numérique
            </p>
          </div>
        </div>
        <span class="shrink-0 rounded-lg border border-neutral-content/20 bg-neutral-content/10 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums">
          {{ overview().report.academicYearCode ?? '2026–2027' }}
        </span>
      </div>

      <!-- Card body -->
      <div class="p-4 sm:p-5">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="flex min-w-0 items-start gap-3.5">
            <div
              class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 font-display text-lg font-bold text-primary"
              aria-hidden="true"
            >
              {{ initials() }}
            </div>

            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3
                  class="truncate font-display text-base font-bold tracking-tight text-base-content"
                  [title]="fullName()"
                >
                  {{ fullName() }}
                </h3>
                <app-status-badge
                  [label]="statusLabel()"
                  [tone]="statusTone()"
                />
              </div>

              <p class="text-sm font-medium text-base-content/80">
                {{ overview().report.classRoomName ?? 'Classe en cours' }}
              </p>

              <p class="font-mono text-xs text-base-content/60 tabular-nums">
                Matricule : <span class="font-semibold text-base-content">{{ overview().report.studentMatricule }}</span>
              </p>
            </div>
          </div>

          <!-- Compact deterministic verification code block (high-contrast quiet zone in both themes) -->
          <div class="flex items-center gap-3 self-start rounded-lg border border-base-300/80 bg-neutral-content p-2 text-neutral sm:flex-col sm:gap-1">
            <svg
              viewBox="0 0 29 29"
              class="h-14 w-14 shrink-0 text-neutral"
              role="img"
              [attr.aria-label]="'Code de vérification carte ' + overview().cardNumber"
            >
              <rect x="1" y="1" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2" />
              <rect x="3" y="3" width="3" height="3" fill="currentColor" />
              <rect x="21" y="1" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2" />
              <rect x="23" y="3" width="3" height="3" fill="currentColor" />
              <rect x="1" y="21" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2" />
              <rect x="3" y="23" width="3" height="3" fill="currentColor" />
              <rect x="11" y="2" width="2" height="2" fill="currentColor" />
              <rect x="15" y="2" width="2" height="4" fill="currentColor" />
              <rect x="11" y="6" width="4" height="2" fill="currentColor" />
              <rect x="2" y="11" width="4" height="2" fill="currentColor" />
              <rect x="8" y="11" width="4" height="4" fill="currentColor" />
              <rect x="14" y="11" width="3" height="2" fill="currentColor" />
              <rect x="19" y="11" width="4" height="2" fill="currentColor" />
              <rect x="25" y="11" width="3" height="4" fill="currentColor" />
              <rect x="2" y="15" width="3" height="3" fill="currentColor" />
              <rect x="14" y="15" width="4" height="4" fill="currentColor" />
              <rect x="20" y="16" width="3" height="3" fill="currentColor" />
              <rect x="11" y="21" width="3" height="3" fill="currentColor" />
              <rect x="16" y="21" width="4" height="2" fill="currentColor" />
              <rect x="22" y="21" width="6" height="2" fill="currentColor" />
              <rect x="11" y="26" width="5" height="2" fill="currentColor" />
              <rect x="18" y="25" width="3" height="3" fill="currentColor" />
              <rect x="24" y="25" width="4" height="3" fill="currentColor" />
            </svg>
            <span class="font-mono text-[10px] font-semibold text-neutral/80 tabular-nums">
              {{ overview().cardNumber }}
            </span>
          </div>
        </div>

        <dl class="mt-4 grid grid-cols-1 gap-3 border-t border-base-300/80 pt-3.5 text-xs sm:grid-cols-2">
          <div>
            <dt class="text-base-content/60">Date de naissance</dt>
            <dd class="mt-0.5 font-medium text-base-content tabular-nums">
              {{ overview().birthDateIso ? (overview().birthDateIso | dakarDate: 'date') : 'Non renseignée' }}
            </dd>
          </div>
          <div>
            <dt class="text-base-content/60">Validité de la carte</dt>
            <dd class="mt-0.5 font-medium text-base-content tabular-nums">
              Jusqu’au {{ overview().cardValidUntilIso | dakarDate: 'date' }}
            </dd>
          </div>
          @if (overview().guardianName) {
            <div>
              <dt class="text-base-content/60">Responsable légal</dt>
              <dd class="mt-0.5 truncate font-medium text-base-content" [title]="overview().guardianName ?? ''">
                {{ overview().guardianName }}
              </dd>
            </div>
          }
          @if (overview().guardianPhone) {
            <div>
              <dt class="text-base-content/60">Contact d’urgence</dt>
              <dd class="mt-0.5 font-mono font-medium text-base-content tabular-nums">
                {{ overview().guardianPhone }}
              </dd>
            </div>
          }
        </dl>

        <div class="mt-4 flex items-center gap-2 rounded-lg border border-base-300/80 bg-base-200/60 px-3 py-2 text-xs text-base-content/70">
          <svg lucideShieldCheck [strokeWidth]="1.75" class="h-4 w-4 shrink-0 text-secondary" aria-hidden="true"></svg>
          <span>Carte officielle délivrée par l’établissement ({{ overview().report.schoolCode }}).</span>
        </div>
      </div>
    </article>
  `,
})
export class StudentCardComponent {
  readonly overview = input.required<PortalOverviewData>();

  protected readonly fullName = computed<string>(() => {
    const { studentFirstName, studentLastName } = this.overview().report;
    return `${studentFirstName} ${studentLastName}`.trim();
  });

  protected readonly initials = computed<string>(() => buildInitials(this.fullName()));

  protected readonly statusLabel = computed<string>(() => {
    const status = this.overview().report.studentStatus.toUpperCase();
    if (status === 'ACTIVE' || status === 'ENROLLED') {
      return 'Inscrit';
    }
    if (status === 'SUSPENDED') {
      return 'Suspendu';
    }
    return status;
  });

  protected readonly statusTone = computed<'success' | 'warning' | 'neutral'>(() => {
    const status = this.overview().report.studentStatus.toUpperCase();
    if (status === 'ACTIVE' || status === 'ENROLLED') {
      return 'success';
    }
    if (status === 'SUSPENDED') {
      return 'warning';
    }
    return 'neutral';
  });
}
