import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideInbox,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMoon,
  LucideSun,
  LucideWifi,
  LucideWifiOff,
  provideLucideConfig,
} from '@lucide/angular';
import { AuthService } from '../../core/auth/auth.service';
import { NetworkStatusService } from '../../core/services/network-status.service';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Clean, calm institutional portal shell dedicated to PARENT and STUDENT roles.
 */
@Component({
  selector: 'app-parent-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideLucideConfig({ strokeWidth: 1.75 })],
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideInbox,
    LucideLayoutDashboard,
    LucideLogOut,
    LucideMoon,
    LucideSun,
    LucideWifi,
    LucideWifiOff,
  ],
  templateUrl: './parent-layout.html',
})
export class ParentLayoutComponent {
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly networkStatus = inject(NetworkStatusService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly spaceSubtitle = computed<string>(() =>
    this.authService.role() === 'STUDENT' ? 'Espace Élève' : 'Espace Famille'
  );

  protected readonly roleLabel = computed<string>(() =>
    this.authService.role() === 'STUDENT' ? 'Élève' : 'Parent'
  );

  protected readonly userInitials = computed<string>(() => {
    const fullName = this.authService.user()?.fullName?.trim();
    if (!fullName) {
      return 'PF';
    }
    const parts = fullName.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
  });

  protected logout(): void {
    this.authService
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        void this.router.navigate(['/login']);
      });
  }
}
