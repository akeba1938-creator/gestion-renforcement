# Roadmap Produit & Technique — SaaS Scolaire (`ecole-web`)

## 1. État actuel — Socle validé sur `main`

* **Vagues 1 à 8 terminées :** Authentification & MFA (`/login`), Tableau de bord (`/dashboard`), Élèves (`/students`), Finances/Encaissements (`/finances`), Absences (`/absences`), Notes & Bulletins (`/grades`), Import Excel/CSV (`/import`), Paramètres (`/settings`), Documents & Convocations (`/documents`), Portail Parent/Élève & Inbox (`/portal`).
* **Qualité & Performance :** 41 fichiers de tests (**238/238 tests Vitest**), bundle initial **469,68 kB** (budget < 500 kB), `check:prod-bundle` OK (zéro artefact dev/démo).
* **Couverture Backend (44 contrôleurs Spring Boot) :** 2 couverts à 100 %, 12 partiels, 30 non encore exposés en UI.

---

## 2. Vue d'ensemble des chantiers restants

| Priorité | Vague / Chantier | Périmètre principal | Impact Backend |
| :--- | :--- | :--- | :--- |
| **P0** | **Vague 9** | Intégration réelle Spring Boot + Amélioration Cartes Élèves & Convocations | Léger (`STUDENT_CARD`, suivi convocations) |
| **P0/P1** | **Transversal** | Amélioration & factorisation des Tableaux de Données (`DataTable`) | Aucun (`Pageable` déjà prêt) |
| **P1** | **Vague 10** | Facturation complète, Clôture de caisse, Grand livre & Campagnes de relance | Aucun (déjà prêt) |
| **P2** | **Vague 11** | Structure académique (Classes, Matières), Familles, Enseignants & Finitions Pédagogie | Aucun (déjà prêt) |
| **P3** | **Vague 12** | **TD & Ressources pédagogiques**, **Chat interne**, Emploi du temps & Centre de soutien | Nouveau (`resources`, `chat`, `schedule`) |
| **P4** | **Vague 13** | Journal d'audit, Abonnements/Quotas & Back-office plateforme `ADMIN_SAAS` | Aucun (déjà prêt) |

---

## 3. Détail par vague

### P0 — Vague 9 : Intégration réelle Spring Boot & Amélioration Documents
*Passer du mode démo à une application 100 % connectée au backend réel et rendre les documents officiels prêts pour la production.*

* **Intégration réelle & Sécurité**
  * [ ] Valider le flux complet `localhost:8080` ↔ `ng serve` : Login, cookie HttpOnly, `X-XSRF-TOKEN`, MFA TOTP 6 chiffres, `Idempotency-Key` sur les encaissements et imports.
  * [ ] Remplacer `dashboard-mock.api.ts` par `/api/v1/reporting/executive`.
  * [ ] Brancher le sélecteur d'année scolaire du header (`admin-layout.ts`) sur `/api/v1/academic/years`.
* **Amélioration Carte Élève**
  * [ ] **Backend :** ajouter `STUDENT_CARD` dans `DocumentType.java` + génération PDF officielle (logo école, photo, matricule, classe, année active, QR code signé).
  * [ ] **Frontend :** gestion de la photo élève, génération et impression **par lot** (toute une classe en un clic), vérification officielle du QR code via `/schooldocs/verify/{token}`.
* **Amélioration Convocations (`SUMMONS`) & Modèles**
  * [ ] Brancher `DocumentTemplateController` (`/api/v1/schooldocs/templates`) pour personnaliser les modèles (en-tête, tampon/signature, corps de texte) avec prévisualisation.
  * [ ] Ajouter le cycle de vie des convocations (*Envoyée → Lue par le parent → Honorée / Reportée*) avec notification automatique dans l'Inbox parent.

---

### P0/P1 — Chantier Transversal : Amélioration des Tableaux de Données
*Harmoniser et muscler tous les tableaux (`Élèves`, `Finances`, `Absences`, `Notes`, `Documents`, `Import`, `Portail`) avant de construire les Vagues 10 à 13.*

* **Factorisation (`shared/components/data-table/`)**
  * [ ] Extraire un socle léger et réutilisable (en-têtes triables, pagination, sélection multiple, états skeleton/vide) sans dépasser le budget de 500 kB.
* **Tri, Pagination & Export**
  * [ ] Tri cliquable par colonne (`?sort=name,asc`) synchronisé dans l'URL et compatible Spring Data `Pageable`.
  * [ ] Sélecteur de taille de page (`10 / 25 / 50 / 100`) avec compteur exact (`Affichage 1–25 sur 340`, `tabular-nums`).
  * [ ] Export CSV / Excel respectant les filtres actifs.
* **Actions groupées (Bulk Actions)**
  * [ ] Cases à cocher par ligne + « Tout sélectionner » avec barre d'actions contextuelle :
    * *Élèves :* imprimer les cartes du lot, changer de classe, exporter.
    * *Absences :* justifier un lot d'absences.
    * *Documents :* télécharger en lot (ZIP) ou révoquer.
    * *Finances :* relancer les impayés sélectionnés.
* **Ergonomie & Lisibilité**
  * [ ] En-tête figé (`sticky top-0`), bascule de densité (*Compact* / *Confortable*), colonnes `table-fixed` (0 débordement dès `1280px`), infobulles sur textes tronqués et bascule propre en cartes empilées sous `768px`.

---

### P1 — Vague 10 : Finances avancées & Campagnes de communication
*Couvrir l'intégralité du cycle comptable du caissier/directeur et remplacer les relances simulées.*

* **Facturation & Grille tarifaire**
  * [ ] `FeeItemController` : paramétrage des postes de frais (inscription, mensualités, cantine, transport).
  * [ ] `StudentInvoiceController` : écran dédié aux factures (création brouillon, génération d'échéanciers, émission, annulation).
  * [ ] `FeeAdjustmentController` : gestion des bourses, remises et ajustements (demande caissier/secrétaire + approbation direction).
* **Contrôle de caisse & Comptabilité**
  * [ ] `CashClosingController` : clôture de caisse journalière (soumission par le caissier, validation par la direction).
  * [ ] `PaymentReversalController` : demande et approbation d'annulation/contre-passation de paiement.
  * [ ] `LedgerAndAccountController` & `/finance/receipts` : grand livre, synthèse compte élève/famille et téléchargement PDF officiel des reçus.
* **Campagnes de relance & Modèles de messages**
  * [ ] `CommunicationCampaignController` & `MessageTemplateController` : création, prévisualisation et envoi de campagnes ciblées (impayés FCFA, absences, annonces) via In-App, SMS, WhatsApp et E-mail, avec suivi des livraisons et relance des échecs (`/retry-failed`).

---

### P2 — Vague 11 : Structure académique, Familles, Enseignants & Finitions Pédagogie
*Rendre l'établissement totalement autonome sur son paramétrage et compléter les écrans partiels.*

* **Structure académique**
  * [ ] `GradeLevelController`, `SubjectController`, `ClassRoomController` : CRUD complet des cycles/niveaux, du catalogue des matières, des classes et des coefficients par classe.
  * [ ] Compléter `AcademicYearController` & `EvaluationPeriodController` (création d'année, génération standard des trimestres/semestres, clôture, réouverture et verrouillage).
* **Élèves, Inscriptions & Familles**
  * [ ] `StudentController` & `StudentEnrollmentController` : édition complète (`PUT`), transitions de statut (`transfer`, `graduate`, `withdraw`, `archive`, `reactivate`), inscriptions annuelles et changements de classe.
  * [ ] `FamilyController`, `GuardianController`, `StudentGuardianController` : gestion des dossiers familles et liaison multi-enfants / tuteurs.
* **Enseignants & Finitions Pédagogie**
  * [ ] `TeacherController` & `TeacherAssignmentController` : gestion back-office des enseignants, spécialités, affectations aux classes et vue personnelle `/teachers/me`.
  * [ ] Compléter `EvaluationController`, `ReportCardController` & `AttendanceController` : appréciations par matière et générales sur les bulletins, workflow `validate` / `lock` / `cancel`, synthèses d'absences (`/summaries`) et export PDF officiel des bulletins.
  * [ ] Compléter `SchoolImportController` : historique des imports (`GET /jobs`), journal d'événements et résumé global.

---

### P3 — Vague 12 : Ressources Pédagogiques (TD), Chat Interne, Emploi du temps & Centre
*Déployer les outils quotidiens de collaboration entre direction, enseignants, élèves et parents.*

* **Partage de TD, Cours & Documents (`PDF`, `DOCX`, `XLSX`, `PPTX`, images)**
  * [ ] **Backend :** nouveau module `/api/v1/resources` (upload multipart sécurisé, validation MIME et taille max 10–20 Mo, stockage isolé par tenant, scoping `@PreAuthorize` par classe/matière).
  * [ ] **Frontend Enseignant & Direction (`/resources`) :** dépôt drag & drop ciblé par classe/matière, catégorie (`TD`, `Cours`, `Devoir`, `Correction`), consignes et date limite optionnelle.
  * [ ] **Frontend Portail Élève & Parent (`/portal?tab=resources`) :** filtrage par matière, aperçu rapide (image/PDF), téléchargement en un clic et notification automatique dans l'Inbox.
* **Messagerie Directe / Chat Interne**
  * [ ] **Backend :** nouveau module `/api/v1/chat` (`Conversation`, `ChatMessage`, pièces jointes, statuts *Envoyé / Lu*) + temps réel via **WebSocket (STOMP)** ou **SSE**.
  * [ ] **Permissions :** Direction / Administration (`PROMOTER`, `DIRECTOR`, `CENTER_MANAGER`, `CENSOR`, `SECRETARY`) peuvent initier un chat avec **n'importe quel utilisateur** ; Enseignants, Parents, Élèves et Caissiers répondent aux fils ouverts (et initient selon la politique de l'école).
  * [ ] **Frontend :** interface 2 colonnes responsive (`/messages` en back-office et `/portal?tab=chat` en portail), badge de non lus dans le header et raccourci *« Envoyer un message »* depuis les fiches élève/parent/enseignant.
* **Emploi du temps & Centre de soutien**
  * [ ] **Emploi du temps école (Backend + Frontend) :** création de créneaux par classe, matière, enseignant et salle, affichés dans tous les espaces.
  * [ ] **Module Centre de soutien (optionnel) :** `CenterGroupController`, `CenterPackController`, `CenterSessionController`, `CenterSummaryController` (groupes, packs d'heures, planning, séances et charge tuteurs).
  * [ ] **Reporting avancé :** `ReportSnapshotController`, `/reporting/exports` et vue `/reporting/operations`.

---

### P4 — Vague 13 : Gouvernance, Abonnements & Back-office `ADMIN_SAAS`
*Industrialiser l'exploitation multi-établissements de la plateforme.*

* **Espace Établissement (dans `/settings`)**
  * [ ] `TenantSubscriptionController` & `SubscriptionPlanController` : plan actif, suivi des quotas (élèves, SMS, stockage) et historique d'abonnement.
  * [ ] `TenantAuditController` : journal d'audit interne (modifications de notes, annulations de paiements, révocations de documents).
* **Back-office Plateforme (`ADMIN_SAAS`)**
  * [ ] `PlatformSchoolController` : création, activation, suspension et archivage des établissements clients.
  * [ ] `PlatformSubscriptionController` & `PlatformSubscriptionPlanController` : catalogue des offres, essais gratuits, renouvellements, changements de plan et gestion des impayés (`past-due` / `suspend`).
  * [ ] `PlatformAuditController` : supervision globale des logs d'audit multi-tenants.

---

## 4. Garde-fous techniques maintenus sur toutes les vagues

* **Architecture Angular 22 :** 100 % standalone, zoneless, `OnPush`, Signals, `@if`/`@for` (`track`), lazy-loading obligatoire par module, zéro `any`, zéro `.subscribe()` nu (`takeUntilDestroyed`).
* **Performance & Sécurité :** bundle initial strictement **< 500 kB**, zéro `tenantId` côté client, zéro token en `localStorage`, fallback démo isolé dans `app.dev-providers.ts`, vérification systématique `npm run check:prod-bundle`.
* **Conventions & UX :** devise `FCFA` (`FcfaPipe`, encre neutre, `tabular-nums`), fuseau `Africa/Dakar` (`DakarDatePipe`), téléphones `+221` E.164, erreurs RFC 9457 (`requestId` copiable), 100 % tokens OKLCH clair/sombre, 6 états UI obligatoires, tests Vitest + audit visuel Chrome (1440×900, 1280×800, 390×844).
