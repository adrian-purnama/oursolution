# Graph Report - fedier  (2026-12-12)

## Corpus Check
- 453 files · ~304,999 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 4150 nodes · 10194 edges · 128 communities (107 shown, 21 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 108 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c763ea9d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- mcp.service.ts
- parseApiKeyId
- utils.ts
- index.ts
- contentReferences.ts
- authContext.tsx
- article.ts
- cn
- routeTree.gen.ts
- SandboxOcrForm.tsx
- apiKeyValidation.ts
- ProjectSidebar.tsx
- widget.dto.ts
- app-config.tsx
- package.json
- index.tsx
- index.tsx
- route.tsx
- scan.ts
- index.ts
- Stitch to Remotion Walkthrough Videos
- TopicModel
- new.tsx
- login.tsx
- widget.service.ts
- register.tsx
- Spline 3D
- purchase.service.ts
- compilerOptions
- AuthController
- purchase.model.ts
- devDependencies
- normalizeImage
- auth.service.test.ts
- RolesAdminForm.tsx
- app-config.tsx
- route.tsx
- purchase.model.ts
- dependencies
- brandingContext.tsx
- pricing.tsx
- $productId.tsx
- route.tsx
- pricing.tsx
- multer
- @types/cors
- dependencies
- useAuth
- ProfileForm.tsx
- auth.route.ts
- $userId.tsx
- components.json
- route.tsx
- devDependencies
- UsersAdminForm.tsx
- index.tsx
- $productId.tsx
- helmet
- mongoose
- typescript
- .toOut
- deployment.controller.ts
- deployment.model.ts
- package.json
- scripts
- purchase.model.ts
- popover.tsx
- appConfig.controller.ts
- route.tsx
- @getbrevo/brevo
- lucide-react
- react
- tsconfig.json
- react-dom
- react-hot-toast
- tailwindcss
- register.tsx
- purchase.model.ts
- deployments.tsx
- notification.ts
- Header.tsx
- ticketImage.ts
- run
- index.tsx
- index.tsx
- $productId.tsx
- router.tsx
- route.tsx
- $paymentId.tsx
- multer
- remark-gfm
- Fedier template
- @types/qrcode
- @tanstack/react-router
- SITE_NAME
- config.ts
- otp.service.ts
- package.json
- scripts
- SandboxChatForm.tsx
- .sendOtp
- deploymentCommand.ts
- deployment.readiness.ts
- n8n hosting product
- ListPagination.tsx
- ticket.route.ts
- UserInterface
- reset-password.tsx
- yaml
- tsconfig.build.json
- ticketImage.ts
- refuse
- $productId.tsx
- index.tsx
- $ticketId.tsx
- deployment.controller.ts
- @tanstack/react-devtools
- route.tsx
- NotificationService
- payment.scheduler.ts
- prettier.config.js
- vite.config.ts
- entitlement.service.ts
- CLAUDE.md
- pdfkit
- AGENTS.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 169 edges
2. `ok()` - 110 edges
3. `fail()` - 107 edges
4. `apiFetch()` - 77 edges
5. `UserModel` - 69 edges
6. `Button()` - 65 edges
7. `ProductModel` - 55 edges
8. `DeploymentService` - 51 edges
9. `parseRouteId()` - 51 edges
10. `FileRoutesByPath` - 45 edges

## Surprising Connections (you probably didn't know these)
- `DeploymentPanel()` --indirect_call--> `run()`  [INFERRED]
  frontend/src/components/forms/deployment/DeploymentPanel.tsx → backend/src/middleware/requireAdmin.test.ts
- `ProductsPlansForm()` --indirect_call--> `run()`  [INFERRED]
  frontend/src/components/forms/profile/ProductsPlansForm.tsx → backend/src/middleware/requireAdmin.test.ts
- `DeploymentPanel()` --indirect_call--> `host()`  [INFERRED]
  frontend/src/components/forms/deployment/DeploymentPanel.tsx → backend/src/modules/product/product.variants.test.ts
- `ProductEditorForm()` --indirect_call--> `at()`  [INFERRED]
  frontend/src/components/forms/admin/ProductEditorForm.tsx → backend/src/modules/userProduct/userProduct.planner.test.ts
- `RevealScope()` --indirect_call--> `main()`  [INFERRED]
  frontend/src/components/home/RevealScope.tsx → backend/src/scripts/migrateVariants.ts

## Import Cycles
- None detected.

## Communities (128 total, 21 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.10
Nodes (37): State, PaymentsAdminForm(), State, Filter, TicketsAdminForm(), UserMultiSelect(), State, UsersAdminForm() (+29 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.10
Nodes (18): GoogleButton(), GoogleMark(), GoogleCallback(), LoginResponse, RegisterResponse, PasswordInput(), PasswordInputProps, GoogleIntent (+10 more)

### Community 2 - "utils.ts"
Cohesion: 0.07
Nodes (28): usdCentsToIdr(), FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransProvider, midtransStatus(), savedCardOf() (+20 more)

### Community 3 - "index.ts"
Cohesion: 0.10
Nodes (15): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationResult, UnreadCountOutDto, NotificationServiceDeps (+7 more)

### Community 4 - "contentReferences.ts"
Cohesion: 0.22
Nodes (8): Boundaries, Intensity, Output, Persistence, Ponytail, Rules, The ladder, When NOT to be lazy

### Community 5 - "authContext.tsx"
Cohesion: 0.25
Nodes (7): Configure Default Mode, Deactivate, Levels, More, Ponytail Help, Skills, Update

### Community 6 - "article.ts"
Cohesion: 0.40
Nodes (4): Boundaries, Honesty boundary, Ponytail Gain, Scoreboard

### Community 7 - "cn"
Cohesion: 0.40
Nodes (4): Boundaries, Hunt, Output, Tags

### Community 8 - "routeTree.gen.ts"
Cohesion: 0.03
Nodes (64): getRouter(), Register, @tanstack/react-router, Route, Route, AdminAppConfigRoute, AdminAutoRenewalsRoute, AdminCustomAppsRoute (+56 more)

### Community 9 - "SandboxOcrForm.tsx"
Cohesion: 0.40
Nodes (4): Boundaries, Examples, Format, Scoring

### Community 10 - "apiKeyValidation.ts"
Cohesion: 0.14
Nodes (21): DashboardTours(), openMobileMenu(), PROFILE_TARGETS, welcomeSteps(), fireConfetti(), palette(), Piece, findTarget() (+13 more)

### Community 11 - "ProjectSidebar.tsx"
Cohesion: 0.50
Nodes (3): Boundaries, Output, Scan

### Community 12 - "widget.dto.ts"
Cohesion: 0.05
Nodes (55): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, SubscriptionRenewalOutDto, AUTO_RENEWAL_FAILURE_KINDS (+47 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.06
Nodes (62): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+54 more)

### Community 14 - "package.json"
Cohesion: 0.04
Nodes (36): LOCALE_NAMES, LOCALE_SHORT, OG_LOCALE, LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL (+28 more)

### Community 15 - "index.tsx"
Cohesion: 0.18
Nodes (3): NotificationController, ProductController, ok()

### Community 16 - "index.tsx"
Cohesion: 0.33
Nodes (5): ProductSummaryDto, GrantPurchaseInDto, PeriodEndSpec, ProductPeriodOutDto, UserProductRowOutDto

### Community 17 - "route.tsx"
Cohesion: 0.20
Nodes (18): customerFolders, hostPaths(), interpolate(), isInside(), isRecord(), isUnderDataRoot(), mountSources(), mountVariables() (+10 more)

### Community 18 - "scan.ts"
Cohesion: 0.19
Nodes (8): TicketOutDto, TicketSummaryOutDto, TicketModel, TicketMessageModel, messageOf(), notFound(), remaining(), TicketService

### Community 19 - "index.ts"
Cohesion: 0.05
Nodes (83): deletePublicFile(), publicFileUrl(), AdminProductOutDto, CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingProductOutDto, PricingVariantOutDto (+75 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.21
Nodes (16): fail(), ok(), TicketController, ticketIdOf(), validate(), ValidationError, cleanBody(), cleanSubject() (+8 more)

### Community 21 - "TopicModel"
Cohesion: 0.11
Nodes (16): DeploymentBulkOutDto, DeploymentOutDto, run(), DeploymentInterface, DeploymentModel, DeploymentChangeModel, DeploymentRunModel, DeploymentCommand (+8 more)

### Community 22 - "new.tsx"
Cohesion: 0.12
Nodes (22): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserInterface, UserRole, AppConfigPayload (+14 more)

### Community 23 - "login.tsx"
Cohesion: 0.05
Nodes (54): connectDatabase(), cloudflareTunnelId(), env, isDevelopmentBuild(), isLocalHost(), jwtSecret(), mediaSigningSecret(), midtransNotificationUrl() (+46 more)

### Community 24 - "widget.service.ts"
Cohesion: 0.19
Nodes (8): AssignProductDto, UserPlanOutDto, UserProductPeriodModel, AppendPlan, liveFilter(), originFields(), toPeriodLike(), UserProductService

### Community 25 - "register.tsx"
Cohesion: 0.08
Nodes (37): DokployProjectCombobox(), CloseTicketDialog(), ProductPicker(), SupportForm(), EditableStatus(), TicketDetail(), CharCount(), ClosureCard() (+29 more)

### Community 26 - "Spline 3D"
Cohesion: 0.39
Nodes (4): brand(), escapeHtml(), layout(), MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.04
Nodes (99): bulkKey(), CustomAppsAdminForm(), paidText(), State, CHECK_TEXT, DeploymentRow(), DeploymentsAdminForm(), Field() (+91 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.04
Nodes (66): AdminRenewalList(), AutoRenewalsAdminForm(), detailLine(), FILTERS, State, State, UserAutoRenewalsForm(), AutoRenewalsForm() (+58 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.23
Nodes (4): PurchaseController, UserProductController, parseParam(), parseRouteId()

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.09
Nodes (15): ApiResponseDto, uploadSingleImage(), AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema (+7 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.06
Nodes (53): BroadcastComposeForm(), chipClass(), UserDetailForm(), LoginForm(), RegisterForm(), CheckoutButton(), ProductStatusBadge(), useProductAccess() (+45 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.10
Nodes (13): AdminInvoiceInDto, CheckoutInDto, clampQuantity(), lineAmount(), maxQuantity(), mergeDuplicateItems(), totalAmount(), MidtransNotification (+5 more)

### Community 36 - "route.tsx"
Cohesion: 0.11
Nodes (21): FinalCta(), HeavyLifting(), items(), ServicesOverview(), ServiceAction(), ServiceCard(), ServiceIcon(), ServiceLogo() (+13 more)

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.05
Nodes (57): AdminCustomAppOutDto, AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppOutDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto (+49 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.09
Nodes (36): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOverridesOutDto, DeploymentRunOutDto (+28 more)

### Community 41 - "$productId.tsx"
Cohesion: 0.70
Nodes (4): asRecord(), block(), line(), parseContactDetails()

### Community 42 - "route.tsx"
Cohesion: 0.18
Nodes (11): ServiceBeatOutDto, ServiceCheckState, isRecord(), Json, messageOf(), monitorPayload(), MonitorStatus, STATES (+3 more)

### Community 43 - "pricing.tsx"
Cohesion: 0.26
Nodes (7): CloudflareService, DnsRecord, IngressRule, isRecord(), Json, withoutRoute(), withRoute()

### Community 44 - "multer"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 45 - "@types/cors"
Cohesion: 0.06
Nodes (64): AdminInvoiceLineInDto, AdminPaymentListOutDto, BasketLinePatchInDto, BillingRegionInDto, BillingRegionOutDto, CheckoutItemInDto, CheckoutLineOutDto, CheckoutOutDto (+56 more)

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcrypt, cors, express, express-rate-limit, jsonwebtoken, mongoose, multer (+17 more)

### Community 47 - "useAuth"
Cohesion: 0.18
Nodes (21): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+13 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.10
Nodes (34): ACTION_LABELS, ActualContainers, allowedActions(), bulkPlan(), BUSY_STATES, commandBlocker(), DomainCheck, domainIssue() (+26 more)

### Community 49 - "auth.route.ts"
Cohesion: 0.37
Nodes (15): asRecord(), parseAdminInvoiceInDto(), parseApplyVariant(), parseBasketAddInDto(), parseBasketLinePatchInDto(), parseCheckoutInDto(), parseCheckoutQuoteInDto(), parseInvoiceLine() (+7 more)

### Community 50 - "$userId.tsx"
Cohesion: 0.13
Nodes (4): PaymentController, regionOut(), sendPdf(), parsePageQuery()

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.18
Nodes (16): checkDockerCompose(), checkEnvFile(), closest(), closingBrace(), ComposeIssue, ComposeIssueSeverity, editDistance(), Entry (+8 more)

### Community 53 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/jsonwebtoken (+17 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.11
Nodes (13): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmClient, LlmError, LlmErrorCode, LlmMessage, LlmRole (+5 more)

### Community 55 - "index.tsx"
Cohesion: 0.14
Nodes (14): router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply, Sent (+6 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.12
Nodes (25): CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto, REDEEM_ACTIVATIONS (+17 more)

### Community 57 - "helmet"
Cohesion: 0.12
Nodes (14): ADR 0001: Auto-renewal is charged by us, on a saved card, Consequences, Context, Decision, Risks and open questions, Rules, Terms, Getting a reusable card token (Snap) (+6 more)

### Community 60 - ".toOut"
Cohesion: 0.12
Nodes (36): isCustomerSet(), isSetOnce(), builtInsFor(), effectiveOf(), filledValuesOf(), overridesOf(), resetFoldersOf(), toRunOut() (+28 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.05
Nodes (55): BroadcastsAdminForm(), changeLine(), DeploymentOverridesForm(), payloadOf(), Row, rowsOf(), RedeemCodesAdminForm(), State (+47 more)

### Community 62 - "deployment.model.ts"
Cohesion: 0.19
Nodes (16): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BroadcastProductMatch, BroadcastStatus (+8 more)

### Community 63 - "package.json"
Cohesion: 0.22
Nodes (8): imports, name, pnpm, onlyBuiltDependencies, private, type, esbuild, lightningcss

### Community 64 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, check, dev, format, generate-routes, lint, preview (+1 more)

### Community 65 - "purchase.model.ts"
Cohesion: 0.47
Nodes (4): PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, purchaseSchema

### Community 67 - "appConfig.controller.ts"
Cohesion: 0.60
Nodes (3): CheckoutQuoteOutDto, BasketModel, BasketService

### Community 68 - "route.tsx"
Cohesion: 0.32
Nodes (5): PurchaseOutDto, PurchaseModel, toProductSummary(), isDuplicateKeyError(), PurchaseService

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.22
Nodes (17): buildInvoicePdf(), C, formatDate(), formatDateTime(), InvoicePdfInput, statusBadge(), formatIdr(), formatMoney() (+9 more)

### Community 70 - "lucide-react"
Cohesion: 0.16
Nodes (17): CloseTicketOutDto, TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketPageOutDto, TICKET_STATUSES, TicketInterface, TicketStatus (+9 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.14
Nodes (9): api.sh script, LegalPage(), LegalSection, SECTIONS_EN, SECTIONS_ID, SECTIONS_EN, SECTIONS_ID, Route (+1 more)

### Community 74 - "react-hot-toast"
Cohesion: 0.13
Nodes (13): PricingGrid(), absoluteUrl(), languageAlternates(), seo(), Route, Route, DISALLOW, Route (+5 more)

### Community 75 - "tailwindcss"
Cohesion: 0.09
Nodes (15): requireAdmin(), adminController, autoRenewalController, broadcastController, customAppController, deploymentController, dokployController, paymentController (+7 more)

### Community 76 - "register.tsx"
Cohesion: 0.16
Nodes (4): AutoRenewalController, CustomAppController, RedeemCodeController, fail()

### Community 78 - "purchase.model.ts"
Cohesion: 0.07
Nodes (33): authenticateByToken(), AuthError, credentialRateLimit, deploymentRateLimit, otpRateLimit, redeemRateLimit, readBearer(), requireAuth() (+25 more)

### Community 79 - "deployments.tsx"
Cohesion: 0.13
Nodes (21): BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES, BROADCAST_STATUSES, BroadcastAudience, BroadcastAudienceType, BroadcastInterface, audienceSchema, broadcastSchema (+13 more)

### Community 81 - "notification.ts"
Cohesion: 0.18
Nodes (18): SendNotificationInDto, NOTIFICATION_CHANNELS, NotificationChannels, NotificationInterface, notificationSchema, cleanNotificationBody(), cleanNotificationTitle(), firstString() (+10 more)

### Community 82 - "Header.tsx"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 83 - "ticketImage.ts"
Cohesion: 0.14
Nodes (24): EntitlementService, dailyPriceIdr(), VariantHost, activePeriod(), assertDeletable(), assertFree(), byStart(), liveSchedule() (+16 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.07
Nodes (27): NotificationMailer, SendNotificationOptions, alreadyClosed(), imagePath(), IncomingImage, isUnread(), MessageDoc, Photo (+19 more)

### Community 89 - "router.tsx"
Cohesion: 0.09
Nodes (24): GoogleConfigOutDto, GoogleSignInInDto, GoogleSignInOutDto, LoginInDto, LoginOutDto, RegisterInDto, RegisterOutDto, ResetPasswordInDto (+16 more)

### Community 90 - "route.tsx"
Cohesion: 0.20
Nodes (9): 1. Product fields, 2. Deployment, 3. Built-in variables and template syntax, 4. Variables and visibility, 5. Compose file rules, 6. Domains and commands, 7. Variants, Contents (+1 more)

### Community 91 - "$paymentId.tsx"
Cohesion: 0.25
Nodes (7): 1. Pick a mode, 2. Gather the details, 3. Draft the deployment (subscriptions), 4. Check, 5. Confirm, then save, 6. Report, Create a Fedier product

### Community 94 - "Fedier template"
Cohesion: 0.14
Nodes (12): Frontend, Closing a ticket (with an optional AI summary), Commands, Contact page and support tickets, Environment, Fedier template, Layout, Notifications (+4 more)

### Community 99 - "config.ts"
Cohesion: 0.13
Nodes (16): Footer(), footerColumns(), FooterLink, NotFound(), bootstrapBranding(), Branding, BrandingContext, BrandingContextValue (+8 more)

### Community 100 - "otp.service.ts"
Cohesion: 0.12
Nodes (13): OtpInterface, OtpPurpose, OtpModel, otpSchema, NotificationNotFoundError, hashOtp(), OtpCooldownError, OtpService (+5 more)

### Community 101 - "package.json"
Cohesion: 0.25
Nodes (7): author, description, keywords, license, name, type, version

### Community 102 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, format, format:check, start, test, type-check

### Community 103 - "SandboxChatForm.tsx"
Cohesion: 0.17
Nodes (10): readOnlyInputClassName, ResetPasswordForm(), PasswordChecklist(), PASSWORD_RULES, passwordProblem(), PasswordRule, decodeResetToken(), ResetTokenPayload (+2 more)

### Community 105 - ".sendOtp"
Cohesion: 0.25
Nodes (12): baseVariantName(), fitVariants(), hasVariants(), lineName(), removedVariantIds(), sameSources(), DEPLOYMENT, variableKeysOf() (+4 more)

### Community 107 - "deploymentCommand.ts"
Cohesion: 0.38
Nodes (4): commandComposeFile(), literal(), SCRIPT, CommandService

### Community 108 - "deployment.readiness.ts"
Cohesion: 0.60
Nodes (4): answered(), answers(), sleep(), waitUntilAnswering()

### Community 109 - "n8n hosting product"
Cohesion: 0.33
Nodes (5): Data and deletion, Deployment, Limits per customer, n8n hosting product, Variables

### Community 110 - "ListPagination.tsx"
Cohesion: 0.07
Nodes (61): AudienceType, Counter(), Preview, ProductMatch, BULK_ICONS, BULK_RULES, BulkDeploymentActions(), BulkResult() (+53 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 113 - "UserInterface"
Cohesion: 0.83
Nodes (3): fetch(), hasOtherLanguageVersions(), preferredLanguageRedirect()

### Community 115 - "yaml"
Cohesion: 0.05
Nodes (58): after(), at(), badgeText(), NotificationMenu(), Builder, BuilderCursor(), BUILDERS, BuildFrame() (+50 more)

### Community 116 - "tsconfig.build.json"
Cohesion: 0.40
Nodes (4): exclude, extends, src/**/*.test.ts, ./tsconfig.json

### Community 118 - "refuse"
Cohesion: 0.20
Nodes (4): AuthController, googleCode(), normalizeEmail(), refuse()

### Community 122 - "deployment.controller.ts"
Cohesion: 0.30
Nodes (3): DeploymentController, productIdOf(), target()

### Community 124 - "route.tsx"
Cohesion: 0.12
Nodes (21): UserPatch, AuthContext, AuthContextValue, AuthProvider(), AuthUser, bootstrapAuth(), clearToken(), fetchValidatedUser() (+13 more)

### Community 125 - "NotificationService"
Cohesion: 0.27
Nodes (4): NotificationModel, before(), NotificationService, toNotificationOutDto()

### Community 126 - "payment.scheduler.ts"
Cohesion: 0.35
Nodes (8): now, user(), length(), line(), objectId(), paragraphs(), parseBroadcastAudience(), parseSendBroadcastInDto()

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 131 - "entitlement.service.ts"
Cohesion: 0.08
Nodes (30): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), CreateRedeemCodesDialog(), ContactDetailsView(), Row, rowsOf() (+22 more)

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

## Knowledge Gaps
- **1615 isolated node(s):** `api.sh script`, `name`, `version`, `description`, `dev` (+1610 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `RolesAdminForm.tsx` to `mcp.service.ts`, `parseApiKeyId`, `entitlement.service.ts`, `route.tsx`, `SandboxChatForm.tsx`, `apiKeyValidation.ts`, `app-config.tsx`, `ListPagination.tsx`, `AuthController`, `yaml`, `register.tsx`, `purchase.service.ts`, `route.tsx`, `deployment.controller.ts`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Why does `DeploymentPanel()` connect `purchase.service.ts` to `apiKeyValidation.ts`, `deployment.controller.ts`, `RolesAdminForm.tsx`, `TopicModel`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Why does `run()` connect `TopicModel` to `purchase.service.ts`, `tailwindcss`, `.toOut`, `deployment.controller.ts`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **What connects `api.sh script`, `name`, `version` to the rest of the system?**
  _1615 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09740259740259741 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.1028225806451613 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06802721088435375 - nodes in this community are weakly interconnected._