import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/**
 * Development-only demo login page.
 * Exposed exclusively via `app.dev-routes.ts` (/dev-login) and completely excluded
 * from production builds via `fileReplacements` in `angular.json`.
 */
@Component({
  selector: 'app-dev-login-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div class="card w-full max-w-md border border-base-300 bg-base-100 shadow-sm">
        <div class="card-body gap-4">
          <h1 class="card-title text-xl">Connexion de démonstration (Dev uniquement)</h1>
          <p class="text-sm text-base-content/75">
            Ouvre une session simulée en mémoire pour explorer l'interface en développement local.
          </p>
          <button type="button" class="btn btn-primary w-full rounded-lg" (click)="signInDemo('DIRECTOR')">
            Accéder en mode démonstration (Directeur)
          </button>
          <button type="button" class="btn btn-outline w-full rounded-lg" (click)="signInDemo('TEACHER')">
            Accéder en mode démonstration (Enseignant)
          </button>
          <button type="button" class="btn btn-outline w-full rounded-lg" (click)="signInDemo('CASHIER')">
            Accéder en mode démonstration (Caissier)
          </button>
          <div class="divider my-0 text-xs text-base-content/60">Portail Famille &amp; Élève</div>
          <button type="button" class="btn btn-outline w-full rounded-lg" (click)="signInDemo('PARENT')">
            Accéder en mode démonstration (Parent)
          </button>
          <button type="button" class="btn btn-outline w-full rounded-lg" (click)="signInDemo('STUDENT')">
            Accéder en mode démonstration (Élève)
          </button>
        </div>
      </div>
    </section>
  `,
})
export class DevLoginPageComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected signInDemo(
    role: 'DIRECTOR' | 'CASHIER' | 'TEACHER' | 'PARENT' | 'STUDENT' = 'DIRECTOR'
  ): void {
    const profileMap = {
      DIRECTOR: {
        id: 'usr-demo-director',
        fullName: 'Direction Démo',
        email: 'direction@ecole-demo.invalid',
        targetRoute: '/dashboard',
      },
      CASHIER: {
        id: 'usr-demo-cashier',
        fullName: 'Caisse Démo',
        email: 'caisse@ecole-demo.invalid',
        targetRoute: '/finances',
      },
      TEACHER: {
        id: 'usr-demo-teacher',
        fullName: 'Enseignant Démo',
        email: 'enseignant@ecole-demo.invalid',
        targetRoute: '/absences',
      },
      PARENT: {
        id: 'usr-demo-parent',
        fullName: 'Aminata Diallo (Parent Démo)',
        email: 'parent@ecole-demo.invalid',
        targetRoute: '/portal',
      },
      STUDENT: {
        id: 'usr-demo-student',
        fullName: 'Moussa Diallo-Démo',
        email: 'eleve@ecole-demo.invalid',
        targetRoute: '/portal',
      },
    } as const;
    const profile = profileMap[role];
    this.authService.setSession('demo-memory-token', {
      id: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      role,
      tenantId: 'tenant-demo-01',
      tenantName: 'Groupe Scolaire Démo',
    });
    void this.router.navigate([profile.targetRoute]);
  }
}
