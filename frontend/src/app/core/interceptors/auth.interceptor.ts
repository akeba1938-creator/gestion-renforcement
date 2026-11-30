import { DOCUMENT } from '@angular/common';
import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { DEFAULT_POST_LOGIN_URL, sanitizeReturnUrl } from '../auth/return-url.util';
import { API_BASE_URL } from '../config/api.config';
import { ProblemDetailError } from '../models/problem-detail.model';

const IS_AUTH_RETRY = new HttpContextToken<boolean>(() => false);
const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';
const MUTATING_HTTP_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const AUTH_BYPASS_SEGMENTS: readonly string[] = [
  '/auth/login',
  '/auth/platform/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/csrf',
  '/auth/mfa/verify',
  '/auth/mfa/enroll',
];

function resolveRequestUrl(requestUrl: string, appOrigin: string): URL | null {
  try {
    const resolvedOrigin = appOrigin && appOrigin !== 'null' ? appOrigin : 'http://localhost';
    return new URL(requestUrl, resolvedOrigin);
  } catch {
    return null;
  }
}

function isOwnApiRequest(requestUrl: string, apiBaseUrl: string, appOrigin: string): boolean {
  const apiUrl = resolveRequestUrl(apiBaseUrl, appOrigin);
  const targetUrl = resolveRequestUrl(requestUrl, appOrigin);
  if (!apiUrl || !targetUrl) {
    return false;
  }

  if (targetUrl.origin !== apiUrl.origin) {
    return false;
  }

  const normalizedApiPath = apiUrl.pathname.replace(/\/+$/, '');
  if (normalizedApiPath === '') {
    return true;
  }

  return (
    targetUrl.pathname === normalizedApiPath ||
    targetUrl.pathname.startsWith(`${normalizedApiPath}/`)
  );
}

function isAuthBypassEndpoint(requestUrl: string, apiBaseUrl: string, appOrigin: string): boolean {
  const apiUrl = resolveRequestUrl(apiBaseUrl, appOrigin);
  const targetUrl = resolveRequestUrl(requestUrl, appOrigin);
  if (!apiUrl || !targetUrl) {
    return false;
  }

  const normalizedApiPath = apiUrl.pathname.replace(/\/+$/, '');
  const relativePath = targetUrl.pathname.slice(normalizedApiPath.length);
  return AUTH_BYPASS_SEGMENTS.some(
    (segment) => relativePath === segment || relativePath.startsWith(`${segment}/`)
  );
}

function isMutatingMethod(method: string): boolean {
  return MUTATING_HTTP_METHODS.has(method.toUpperCase());
}

function readCookie(document: Document, name: string): string | null {
  const cookieString = document?.cookie ?? '';
  if (!cookieString) {
    return null;
  }

  const prefix = `${name}=`;
  for (const part of cookieString.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const value = trimmed.slice(prefix.length).trim();
      if (!value) {
        return null;
      }
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }

  return null;
}

function isUnauthorizedError(error: unknown): boolean {
  if (error instanceof HttpErrorResponse) {
    return error.status === 401;
  }
  if (error instanceof ProblemDetailError) {
    return error.problem.status === 401;
  }
  return false;
}

function redirectToLogin(router: Router | null): void {
  if (!router) {
    return;
  }
  const currentUrl = router.url;
  if (currentUrl.startsWith('/login')) {
    return;
  }
  const safeReturnUrl = sanitizeReturnUrl(currentUrl);
  const queryParams =
    safeReturnUrl !== DEFAULT_POST_LOGIN_URL ? { returnUrl: safeReturnUrl } : undefined;
  void router.navigate(['/login'], { queryParams });
}

/**
 * Secures outbound HTTP requests targeting our own API (`API_BASE_URL` exact origin + segment):
 * - Always enables `withCredentials: true` for `HttpOnly` refresh cookies and CSRF cookie exchange.
 * - Propagates the `X-XSRF-TOKEN` header from the `XSRF-TOKEN` cookie on mutating requests
 *   (`POST`, `PUT`, `PATCH`, `DELETE`) without ever reading or writing `localStorage`.
 * - Attaches the in-memory Bearer access token only to protected API endpoints (never to
 *   third-party origins or auth bypass endpoints).
 * - Never attaches a client-chosen tenant header: the server resolves the tenant strictly from
 *   the verified JWT.
 * - On `401 Unauthorized` for authenticated API requests, performs a single-flight cookie-backed
 *   refresh via `AuthService.refresh()`, retries the original request once, or clears the session
 *   and redirects to `/login` on failure.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const apiBaseUrl = inject(API_BASE_URL);
  const document = inject(DOCUMENT);
  const router = inject(Router, { optional: true });
  const appOrigin = document.location?.origin ?? 'http://localhost';

  if (!isOwnApiRequest(req.url, apiBaseUrl, appOrigin)) {
    return next(req);
  }

  const bypassAuth = isAuthBypassEndpoint(req.url, apiBaseUrl, appOrigin);
  const token = bypassAuth ? null : authService.token();

  const headersToSet: Record<string, string> = {};
  if (token && !req.headers.has('Authorization')) {
    headersToSet['Authorization'] = `Bearer ${token}`;
  }
  if (isMutatingMethod(req.method) && !req.headers.has(CSRF_HEADER_NAME)) {
    const xsrfToken = readCookie(document, CSRF_COOKIE_NAME);
    if (xsrfToken) {
      headersToSet[CSRF_HEADER_NAME] = xsrfToken;
    }
  }

  const hasHeadersToSet = Object.keys(headersToSet).length > 0;
  const outboundRequest =
    !req.withCredentials || hasHeadersToSet
      ? req.clone({
          withCredentials: true,
          ...(hasHeadersToSet ? { setHeaders: headersToSet } : {}),
        })
      : req;

  if (bypassAuth) {
    return next(outboundRequest);
  }

  return next(outboundRequest).pipe(
    catchError((error: unknown) => {
      if (!isUnauthorizedError(error) || !token || req.context.get(IS_AUTH_RETRY)) {
        return throwError(() => error);
      }

      return authService.refresh().pipe(
        switchMap(() => {
          const refreshedToken = authService.token();
          if (!refreshedToken) {
            authService.clearSession();
            redirectToLogin(router);
            return throwError(() => error);
          }

          const retryHeaders: Record<string, string> = {
            Authorization: `Bearer ${refreshedToken}`,
          };
          if (isMutatingMethod(req.method) && !req.headers.has(CSRF_HEADER_NAME)) {
            const xsrfToken = readCookie(document, CSRF_COOKIE_NAME);
            if (xsrfToken) {
              retryHeaders[CSRF_HEADER_NAME] = xsrfToken;
            }
          }

          const retriedRequest = req.clone({
            withCredentials: true,
            context: req.context.set(IS_AUTH_RETRY, true),
            setHeaders: retryHeaders,
          });
          return next(retriedRequest);
        }),
        catchError((refreshError: unknown) => {
          authService.clearSession();
          redirectToLogin(router);
          return throwError(() => refreshError);
        })
      );
    })
  );
};
