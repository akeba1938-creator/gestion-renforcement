import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { problemDetailInterceptor } from '../../../core/interceptors/problem-detail.interceptor';
import { ProblemDetailError } from '../../../core/models/problem-detail.model';
import {
  BackendPageResponse,
  DocumentTemplateDto,
  DocumentVerificationDto,
  IssuedDocumentDto,
  SchoolDocsSummaryDto,
} from '../models/documents.model';
import { DocumentsApiService } from './documents-api.service';
import { DOCUMENTS_DEMO_FALLBACK } from './documents-demo-fallback.token';
import { DocumentsDevFallbackService } from './documents-dev-fallback.service';

const SAMPLE_TEMPLATE_DTO: DocumentTemplateDto = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'CERT-SCOL-FR',
  name: 'Certificat de scolarité standard',
  description: 'Modèle officiel',
  documentType: 'SCHOOLING_CERTIFICATE',
  language: 'fr',
  titleTemplate: 'Certificat de scolarité',
  bodyTemplate: 'Certifie que {{studentFullName}} est inscrit(e).',
  footerTemplate: 'Fait à Dakar.',
  defaultValidityDays: 180,
  feeAmountXof: 1000,
  active: true,
  declaredVariables: ['studentFullName'],
  createdAt: '2026-09-01T08:00:00Z',
  updatedAt: '2026-09-01T08:00:00Z',
};

const SAMPLE_DOCUMENT_DTO: IssuedDocumentDto = {
  id: '22222222-2222-4222-8222-222222222222',
  documentNumber: 'DOC-2026-0048',
  verificationToken: 'verif-tok-0048',
  templateId: SAMPLE_TEMPLATE_DTO.id,
  templateCode: SAMPLE_TEMPLATE_DTO.code,
  documentType: 'SCHOOLING_CERTIFICATE',
  status: 'ISSUED',
  validityStatus: 'VALID',
  originalDocumentId: null,
  editionNumber: 1,
  duplicate: false,
  reissueReason: null,
  studentId: '33333333-3333-4333-8333-333333333333',
  studentFullName: 'Aminata Diallo',
  studentMatricule: '2026-0001',
  enrollmentId: '44444444-4444-4444-8444-444444444444',
  guardianId: null,
  guardianFullName: 'Mamadou Diallo',
  academicYearId: '55555555-5555-4555-8555-555555555555',
  academicYearCode: '2026-2027',
  academicYearLabel: '2026–2027',
  classRoomId: '66666666-6666-4666-8666-666666666666',
  classRoomCode: 'TS2',
  classRoomName: 'Terminale S2',
  title: 'Certificat de scolarité — 2026–2027',
  renderedBody: 'Certifie que Aminata Diallo est régulièrement inscrite.',
  renderedFooter: 'Fait à Dakar.',
  contentType: 'application/pdf',
  fileName: 'DOC-2026-0048.pdf',
  fileSizeBytes: 42180,
  contentSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  feeAmountXof: 1000,
  issuedAt: '2026-11-26T10:15:00Z',
  issuedBy: '77777777-7777-4777-8777-777777777777',
  validUntil: '2027-05-25T10:15:00Z',
  revokedAt: null,
  revokedBy: null,
  revocationReason: null,
};

const SAMPLE_SUMMARY_DTO: SchoolDocsSummaryDto = {
  activeTemplates: 4,
  inactiveTemplates: 0,
  totalDocuments: 25,
  validDocuments: 21,
  expiredDocuments: 1,
  revokedDocuments: 3,
  duplicateDocuments: 2,
  totalStorageBytes: 1048576,
  totalStorageMiB: 1,
  totalFeeAmountXof: 15000,
  documentsByType: {
    SCHOOLING_CERTIFICATE: 12,
    SUMMONS: 6,
    ENROLLMENT_ATTESTATION: 5,
    CUSTOM_ADMINISTRATIVE: 2,
  },
};

describe('DocumentsApiService', () => {
  describe('production mode (no dev fallback provider)', () => {
    let service: DocumentsApiService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([problemDetailInterceptor])),
          provideHttpClientTesting(),
        ],
      });
      service = TestBed.inject(DocumentsApiService);
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      httpMock.verify();
    });

    it('requests GET /api/v1/schooldocs/documents, /summary, and /templates with exact backend params and zero tenantId', async () => {
      const promise = firstValueFrom(
        service.listDocuments({
          page: 1,
          size: 8,
          typeFilter: 'SCHOOLING_CERTIFICATE',
          statusFilter: 'REVOKED',
          sortBy: 'issuedAt',
          direction: 'DESC',
        })
      );

      const docsReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/documents');
      expect(docsReq.request.method).toBe('GET');
      expect(docsReq.request.params.get('page')).toBe('1');
      expect(docsReq.request.params.get('size')).toBe('8');
      expect(docsReq.request.params.get('documentType')).toBe('SCHOOLING_CERTIFICATE');
      expect(docsReq.request.params.get('status')).toBe('REVOKED');
      expect(docsReq.request.params.has('tenantId')).toBe(false);
      expect(docsReq.request.headers.has('X-Tenant-Id')).toBe(false);

      const summaryReq = httpMock.expectOne('/api/v1/schooldocs/summary');
      expect(summaryReq.request.method).toBe('GET');
      expect(summaryReq.request.params.has('tenantId')).toBe(false);

      const templatesReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/templates');
      expect(templatesReq.request.method).toBe('GET');
      expect(templatesReq.request.params.get('active')).toBe('true');

      const docsPage: BackendPageResponse<IssuedDocumentDto> = {
        content: [SAMPLE_DOCUMENT_DTO],
        page: 1,
        size: 8,
        totalElements: 9,
        totalPages: 2,
        first: false,
        last: true,
      };
      const templatesPage: BackendPageResponse<DocumentTemplateDto> = {
        content: [SAMPLE_TEMPLATE_DTO],
        page: 0,
        size: 50,
        totalElements: 1,
        totalPages: 1,
        first: true,
        last: true,
      };

      docsReq.flush(docsPage);
      summaryReq.flush(SAMPLE_SUMMARY_DTO);
      templatesReq.flush(templatesPage);

      const result = await promise;
      expect(result.page).toBe(1);
      expect(result.totalElements).toBe(9);
      expect(result.content.length).toBe(1);
      expect(result.content[0]?.documentNumber).toBe('DOC-2026-0048');
      expect(result.content[0]?.studentInitials).toBe('AD');
      expect(result.kpis.totalDocuments).toBe(25);
      expect(result.kpis.schoolingCertificates).toBe(12);
      expect(result.kpis.summonsCount).toBe(6);
      expect(result.kpis.revokedDocuments).toBe(3);
      expect(result.templates.length).toBe(1);
    });

    it('issues a document via POST /api/v1/schooldocs/documents with Idempotency-Key and summons variables', async () => {
      const promise = firstValueFrom(
        service.issueDocument({
          studentId: SAMPLE_DOCUMENT_DTO.studentId,
          documentType: 'SUMMONS',
          summonsReason: 'Entretien disciplinaire',
          summonsDateTimeDakar: '2026-12-03T10:30',
          note: 'Présence du tuteur souhaitée',
          idempotencyKey: 'doc-issue-fixed-01',
        })
      );

      const req = httpMock.expectOne('/api/v1/schooldocs/documents');
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Idempotency-Key')).toBe('doc-issue-fixed-01');
      expect(req.request.headers.has('X-Tenant-Id')).toBe(false);
      expect(req.request.body).toEqual(
        expect.objectContaining({
          documentType: 'SUMMONS',
          studentId: SAMPLE_DOCUMENT_DTO.studentId,
          idempotencyKey: 'doc-issue-fixed-01',
          variables: {
            note: 'Présence du tuteur souhaitée',
            summonsReason: 'Entretien disciplinaire',
            summonsDateTimeDakar: '2026-12-03T10:30',
          },
        })
      );

      req.flush({ ...SAMPLE_DOCUMENT_DTO, documentType: 'SUMMONS' }, { status: 201, statusText: 'Created' });

      const created = await promise;
      expect(created.documentNumber).toBe('DOC-2026-0048');
      expect(created.documentType).toBe('SUMMONS');
    });

    it('downloads PDF via GET /api/v1/schooldocs/documents/{id}/download and extracts Content-Disposition filename', async () => {
      const promise = firstValueFrom(service.downloadDocument(SAMPLE_DOCUMENT_DTO.id));

      const req = httpMock.expectOne(
        `/api/v1/schooldocs/documents/${SAMPLE_DOCUMENT_DTO.id}/download`
      );
      expect(req.request.method).toBe('GET');
      expect(req.request.responseType).toBe('blob');

      req.flush(new Blob(['%PDF-1.4 demo'], { type: 'application/pdf' }), {
        headers: {
          'Content-Disposition': 'attachment; filename="DOC-2026-0048.pdf"',
          'X-Document-Number': 'DOC-2026-0048',
          'X-Document-Sha256': SAMPLE_DOCUMENT_DTO.contentSha256,
        },
      });

      const download = await promise;
      expect(download.fileName).toBe('DOC-2026-0048.pdf');
      expect(download.documentNumber).toBe('DOC-2026-0048');
      expect(download.blob.size).toBeGreaterThan(0);
    });

    it('reissues a duplicate via POST /api/v1/schooldocs/documents/{id}/reissue with Idempotency-Key', async () => {
      const promise = firstValueFrom(
        service.reissueDocument(SAMPLE_DOCUMENT_DTO.id, {
          reason: "Perte de l'exemplaire original",
          idempotencyKey: 'doc-reissue-fixed-01',
        })
      );

      const req = httpMock.expectOne(
        `/api/v1/schooldocs/documents/${SAMPLE_DOCUMENT_DTO.id}/reissue`
      );
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Idempotency-Key')).toBe('doc-reissue-fixed-01');
      expect(req.request.body).toEqual({
        reason: "Perte de l'exemplaire original",
        idempotencyKey: 'doc-reissue-fixed-01',
      });

      req.flush(
        {
          ...SAMPLE_DOCUMENT_DTO,
          documentNumber: 'DOC-2026-0049',
          duplicate: true,
          editionNumber: 2,
        },
        { status: 201, statusText: 'Created' }
      );

      const duplicate = await promise;
      expect(duplicate.duplicate).toBe(true);
      expect(duplicate.editionNumber).toBe(2);
    });

    it('revokes a document via POST /api/v1/schooldocs/documents/{id}/revoke', async () => {
      const promise = firstValueFrom(
        service.revokeDocument(SAMPLE_DOCUMENT_DTO.id, {
          reason: 'Erreur sur le matricule',
        })
      );

      const req = httpMock.expectOne(
        `/api/v1/schooldocs/documents/${SAMPLE_DOCUMENT_DTO.id}/revoke`
      );
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ reason: 'Erreur sur le matricule' });

      req.flush({
        ...SAMPLE_DOCUMENT_DTO,
        status: 'REVOKED',
        validityStatus: 'REVOKED',
        revokedAt: '2026-11-26T12:00:00Z',
        revocationReason: 'Erreur sur le matricule',
      });

      const revoked = await promise;
      expect(revoked.status).toBe('REVOKED');
      expect(revoked.revocationReason).toBe('Erreur sur le matricule');
    });

    it('verifies authenticity via GET /api/v1/schooldocs/verify/{token}', async () => {
      const promise = firstValueFrom(service.verifyDocument('verif-tok-0048'));

      const req = httpMock.expectOne('/api/v1/schooldocs/verify/verif-tok-0048');
      expect(req.request.method).toBe('GET');

      const dto: DocumentVerificationDto = {
        documentId: SAMPLE_DOCUMENT_DTO.id,
        documentNumber: 'DOC-2026-0048',
        documentType: 'SCHOOLING_CERTIFICATE',
        status: 'ISSUED',
        validityStatus: 'VALID',
        authentic: true,
        integrityVerified: true,
        duplicate: false,
        editionNumber: 1,
        originalDocumentId: null,
        originalDocumentNumber: null,
        reissueReason: null,
        schoolCode: 'LYC-DKR',
        schoolName: 'Lycée Démo',
        studentFullName: 'Aminata Diallo',
        studentMatricule: '2026-0001',
        academicYearCode: '2026-2027',
        title: 'Certificat de scolarité',
        contentSha256: SAMPLE_DOCUMENT_DTO.contentSha256,
        issuedAt: '2026-11-26T10:15:00Z',
        validUntil: '2027-05-25T10:15:00Z',
        revokedAt: null,
        revocationReason: null,
      };
      req.flush(dto);

      const result = await promise;
      expect(result.authentic).toBe(true);
      expect(result.integrityVerified).toBe(true);
      expect(result.documentNumber).toBe('DOC-2026-0048');
    });

    it('propagates RFC 9457 ProblemDetailError when backend returns an error in production', async () => {
      const promise = firstValueFrom(service.listDocuments({ page: 0, size: 8 }));

      const docsReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/documents');
      const summaryReq = httpMock.expectOne('/api/v1/schooldocs/summary');
      const templatesReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/templates');

      docsReq.flush(
        {
          type: 'urn:ecole:problem:service-unavailable',
          title: 'Service documents indisponible',
          status: 503,
          detail: 'Le registre des documents est momentanément indisponible.',
          requestId: 'req-doc-prod-503',
        },
        { status: 503, statusText: 'Service Unavailable' }
      );
      if (!summaryReq.cancelled) {
        summaryReq.flush(SAMPLE_SUMMARY_DTO);
      }
      if (!templatesReq.cancelled) {
        templatesReq.flush({
          content: [],
          page: 0,
          size: 50,
          totalElements: 0,
          totalPages: 0,
          first: true,
          last: true,
        });
      }

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
      try {
        await promise;
      } catch (err) {
        const problem = (err as ProblemDetailError).problem;
        expect(problem.status).toBe(503);
        expect(problem.requestId).toBe('req-doc-prod-503');
      }
    });
  });

  describe('development fallback guard', () => {
    let service: DocumentsApiService;
    let httpMock: HttpTestingController;
    let authService: AuthService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([problemDetailInterceptor])),
          provideHttpClientTesting(),
          { provide: DOCUMENTS_DEMO_FALLBACK, useExisting: DocumentsDevFallbackService },
        ],
      });
      service = TestBed.inject(DocumentsApiService);
      httpMock = TestBed.inject(HttpTestingController);
      authService = TestBed.inject(AuthService);
    });

    afterEach(() => {
      authService.clearSession();
      httpMock.verify();
    });

    it('falls back to demo dataset ONLY when dev demo session is active and backend is unreachable', async () => {
      authService.setSession('demo-memory-token', {
        id: 'usr-demo',
        fullName: 'Direction Démo',
        email: 'direction@ecole-demo.invalid',
        role: 'DIRECTOR',
        tenantId: 'tenant-demo-01',
        tenantName: 'Groupe Scolaire Démo',
      });

      const listPromise = firstValueFrom(service.listDocuments({ page: 0, size: 8 }));
      const docsReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/documents');
      const summaryReq = httpMock.expectOne('/api/v1/schooldocs/summary');
      const templatesReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/templates');

      docsReq.error(new ProgressEvent('error'));
      if (!summaryReq.cancelled) {
        summaryReq.error(new ProgressEvent('error'));
      }
      if (!templatesReq.cancelled) {
        templatesReq.error(new ProgressEvent('error'));
      }

      const result = await listPromise;
      expect(result.totalElements).toBeGreaterThan(0);
      expect(result.kpis.totalDocuments).toBeGreaterThan(0);
      expect(result.templates.length).toBeGreaterThan(0);

      // Issue document in demo fallback
      const issuePromise = firstValueFrom(
        service.issueDocument({
          studentId: 'stu-demo-001',
          documentType: 'SCHOOLING_CERTIFICATE',
          note: 'Test certificat démo',
        })
      );
      const postReq = httpMock.expectOne('/api/v1/schooldocs/documents');
      postReq.flush('Not Found', { status: 404, statusText: 'Not Found' });

      const created = await issuePromise;
      expect(created.documentNumber).toMatch(/^DOC-2026-/);

      // Verify newly created token in demo fallback
      const verifyPromise = firstValueFrom(service.verifyDocument(created.verificationToken));
      const verifyReq = httpMock.expectOne(`/api/v1/schooldocs/verify/${created.verificationToken}`);
      verifyReq.flush('Not Found', { status: 404, statusText: 'Not Found' });

      const verification = await verifyPromise;
      expect(verification.authentic).toBe(true);
      expect(verification.documentNumber).toBe(created.documentNumber);
    });

    it('does NOT fall back when authenticated with a real user token', async () => {
      authService.setSession('real-jwt-access-token', {
        id: 'usr-real',
        fullName: 'Secrétaire Réelle',
        email: 'secretariat@lycee.sn',
        role: 'SECRETARY',
        tenantId: 'tenant-01',
        tenantName: 'Lycée Test',
      });

      const promise = firstValueFrom(service.listDocuments({ page: 0, size: 8 }));
      const docsReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/documents');
      const summaryReq = httpMock.expectOne('/api/v1/schooldocs/summary');
      const templatesReq = httpMock.expectOne((req) => req.url === '/api/v1/schooldocs/templates');

      docsReq.error(new ProgressEvent('error'));
      if (!summaryReq.cancelled) {
        summaryReq.error(new ProgressEvent('error'));
      }
      if (!templatesReq.cancelled) {
        templatesReq.error(new ProgressEvent('error'));
      }

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
    });

    it('does NOT swallow structured RFC 9457 business errors with requestId even in demo session', async () => {
      authService.setSession('demo-memory-token', {
        id: 'usr-demo',
        fullName: 'Direction Démo',
        email: 'direction@ecole-demo.invalid',
        role: 'DIRECTOR',
        tenantId: 'tenant-demo-01',
        tenantName: 'Groupe Scolaire Démo',
      });

      const promise = firstValueFrom(
        service.revokeDocument('doc-01', { reason: 'Motif déjà révoqué' })
      );

      const req = httpMock.expectOne('/api/v1/schooldocs/documents/doc-01/revoke');
      req.flush(
        {
          type: 'urn:ecole:problem:document-already-revoked',
          title: 'Document déjà révoqué',
          status: 409,
          detail: 'Ce document a déjà été révoqué.',
          requestId: 'req-doc-revoke-409',
        },
        { status: 409, statusText: 'Conflict' }
      );

      await expect(promise).rejects.toBeInstanceOf(ProblemDetailError);
    });
  });
});
