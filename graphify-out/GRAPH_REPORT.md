# Graph Report - fedier  (2026-12-02)

## Corpus Check
- 409 files · ~273,795 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 3827 nodes · 9067 edges · 132 communities (110 shown, 22 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 104 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `79bd8a0c`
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
- $productId.tsx
- purchase.model.ts
- deployments.tsx
- parseRouteId
- userProduct.planner.ts
- Header.tsx
- ticketImage.ts
- run
- index.tsx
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
- @tanstack/react-start
- SITE_NAME
- config.ts
- AdminService
- package.json
- scripts
- SandboxChatForm.tsx
- apiResponse.dto.ts
- .sendOtp
- PurchaseController
- deploymentCommand.ts
- deployment.readiness.ts
- n8n hosting product
- ListPagination.tsx
- sitemap[.]xml.ts
- ticket.route.ts
- UserInterface
- reset-password.tsx
- yaml
- tsconfig.build.json
- ticketImage.ts
- app-config.tsx
- $productId.tsx
- index.tsx
- $ticketId.tsx
- SideDrawer.tsx
- @tanstack/react-devtools
- index.tsx
- pdfkit
- prettier.config.js
- vite.config.ts
- CLAUDE.md
- AGENTS.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 148 edges
2. `ok()` - 93 edges
3. `fail()` - 90 edges
4. `apiFetch()` - 66 edges
5. `UserModel` - 63 edges
6. `Button()` - 57 edges
7. `DeploymentService` - 51 edges
8. `ProductModel` - 46 edges
9. `parseRouteId()` - 41 edges
10. `formatDateTime()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `DeploymentPanel()` --indirect_call--> `run()`  [INFERRED]
  frontend/src/components/forms/deployment/DeploymentPanel.tsx → backend/src/middleware/requireAdmin.test.ts
- `ProductsPlansForm()` --indirect_call--> `run()`  [INFERRED]
  frontend/src/components/forms/profile/ProductsPlansForm.tsx → backend/src/middleware/requireAdmin.test.ts
- `UserMultiSelect()` --indirect_call--> `user()`  [INFERRED]
  frontend/src/components/forms/admin/UserMultiSelect.tsx → backend/src/modules/broadcast/broadcast.test.ts
- `UsersAdminForm()` --indirect_call--> `user()`  [INFERRED]
  frontend/src/components/forms/admin/UsersAdminForm.tsx → backend/src/modules/broadcast/broadcast.test.ts
- `bootstrapAuth()` --indirect_call--> `user()`  [INFERRED]
  frontend/src/context/authContext.tsx → backend/src/modules/broadcast/broadcast.test.ts

## Import Cycles
- None detected.

## Communities (132 total, 22 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.07
Nodes (43): CheckoutForm(), CheckoutLineRow(), LinePatch, State, VariantChoices(), ItemsTable(), UnpaidNotice(), getToken() (+35 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.21
Nodes (14): DeploymentChangeModel, commandBlocker(), builtInsFor(), effectiveOf(), filledValuesOf(), overridesOf(), resetFoldersOf(), updateOf() (+6 more)

### Community 2 - "utils.ts"
Cohesion: 0.11
Nodes (13): FetchLike, itemName(), MidtransConfig, MidtransNotification, MidtransProvider, midtransStatus(), allowAllProvider, ChargeLine (+5 more)

### Community 3 - "index.ts"
Cohesion: 0.08
Nodes (24): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationInDto, SendNotificationResult, UnreadCountOutDto (+16 more)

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
Nodes (60): getRouter(), Register, @tanstack/react-router, Route, Route, AdminAppConfigRoute, AdminDeploymentsRoute, AdminEmailsRoute (+52 more)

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
Cohesion: 0.16
Nodes (11): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), ContactDetailsView(), Row, rowsOf(), ContactDetails (+3 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.06
Nodes (60): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+52 more)

### Community 14 - "package.json"
Cohesion: 0.05
Nodes (29): LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL, Route, Route, Route (+21 more)

### Community 15 - "index.tsx"
Cohesion: 0.14
Nodes (24): BasketLinePatchInDto, CheckoutItemInDto, CheckoutLineOutDto, BasketInterface, BasketItem, basketItemSchema, basketSchema, CHECKOUT_PLACEMENTS (+16 more)

### Community 16 - "index.tsx"
Cohesion: 0.10
Nodes (50): DEPLOYMENT_TYPES, DeploymentCommand, DeploymentDomain, DeploymentType, DeploymentVariable, NOTICE_TONES, NoticeTone, PRODUCT_KINDS (+42 more)

### Community 17 - "route.tsx"
Cohesion: 0.19
Nodes (19): service(), customerFolders, hostPaths(), interpolate(), isInside(), isRecord(), isUnderDataRoot(), mountSources() (+11 more)

### Community 18 - "scan.ts"
Cohesion: 0.16
Nodes (11): CloseTicketOutDto, TicketOutDto, TicketPageOutDto, TicketModel, alreadyClosed(), messageOf(), notFound(), remaining() (+3 more)

### Community 19 - "index.ts"
Cohesion: 0.10
Nodes (29): publicFileUrl(), CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingProductOutDto, PricingVariantOutDto, ProductImageOutDto, ProductOutDto (+21 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.21
Nodes (16): fail(), ok(), TicketController, ticketIdOf(), validate(), ValidationError, cleanBody(), cleanSubject() (+8 more)

### Community 21 - "TopicModel"
Cohesion: 0.14
Nodes (9): DeploymentModel, DeploymentRunModel, UserModel, user(), DeploymentDoc, DeploymentService, messageOf(), RunDoc (+1 more)

### Community 22 - "new.tsx"
Cohesion: 0.18
Nodes (17): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserRole, AppConfigPayload, AdminService (+9 more)

### Community 23 - "login.tsx"
Cohesion: 0.07
Nodes (28): ApiResponseDto, bootstrap(), createApp(), credentialRateLimit, deploymentRateLimit, otpRateLimit, redeemRateLimit, uploadSingleImage() (+20 more)

### Community 24 - "widget.service.ts"
Cohesion: 0.19
Nodes (9): AssignProductDto, UserPlanOutDto, UserProductPeriodModel, AppendPlan, liveFilter(), originFields(), toPeriodLike(), toPeriodOut() (+1 more)

### Community 25 - "register.tsx"
Cohesion: 0.14
Nodes (21): SupportForm(), EditableStatus(), TicketDetail(), CharCount(), ImagePicker(), MessageComposer(), TicketStatusBadge(), TicketThread() (+13 more)

### Community 26 - "Spline 3D"
Cohesion: 0.30
Nodes (6): brand(), color, escapeHtml(), layout(), logo, MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.05
Nodes (85): BroadcastComposeForm(), chipClass(), bulkKey(), changeLine(), DeploymentOverridesForm(), payloadOf(), Row, rowsOf() (+77 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.27
Nodes (4): AuthController, googleCode(), normalizeEmail(), refuse()

### Community 30 - "purchase.model.ts"
Cohesion: 0.13
Nodes (24): CheckoutButton(), ProductStatusBadge(), useProductAccess(), Detail(), State, VariantPicker(), ProductGallery(), ProductImage() (+16 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.17
Nodes (7): AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema, AppConfigService

### Community 33 - "auth.service.test.ts"
Cohesion: 0.08
Nodes (39): after(), at(), Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame(), CORNERS (+31 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.07
Nodes (44): badgeText(), NotificationMenu(), UnreadDot(), AccountMenu(), DashboardMenu(), Header(), ServicesMenu(), LanguageButtons() (+36 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.13
Nodes (10): CheckoutOutDto, PaymentOutDto, PaymentSource, PaymentStatus, UsdQuote, currencyOf(), Deps, PaymentService (+2 more)

### Community 36 - "route.tsx"
Cohesion: 0.17
Nodes (13): ServiceAction(), ServiceCard(), ServiceIcon(), ServiceLogo(), ServicesPage(), jsonLd(), Action, getService() (+5 more)

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.13
Nodes (18): DokployProjectOutDto, dokployUrl(), containersOutcome, ContainersState, deploymentOutcome, DokployCompose, DokployEnvironment, DokployService (+10 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.10
Nodes (34): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOutDto (+26 more)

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
Cohesion: 0.11
Nodes (21): CreateRedeemCodesDialog(), DokployProjectCombobox(), UserMultiSelect(), TourReplay(), ProductPicker(), SupportButton(), useUnreadTickets(), Command() (+13 more)

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcrypt, cors, express, express-rate-limit, jsonwebtoken, mongoose, multer (+17 more)

### Community 47 - "useAuth"
Cohesion: 0.19
Nodes (20): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+12 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.07
Nodes (44): DeploymentSyncDomainOutDto, DeploymentSyncItemOutDto, DeploymentVariantOutDto, ServiceStatusOutDto, VariantRefOutDto, ACTION_LABELS, ActualContainers, allowedActions() (+36 more)

### Community 49 - "auth.route.ts"
Cohesion: 0.50
Nodes (4): AdminLayout(), breadcrumbFor(), NAV_ITEMS, Route

### Community 50 - "$userId.tsx"
Cohesion: 0.10
Nodes (37): State, PaymentsAdminForm(), State, State, STATUS_CLASS, STATUS_LABEL, Filter, TicketsAdminForm() (+29 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.12
Nodes (16): clampQuantity(), lineAmount(), maxQuantity(), mergeDuplicateItems(), totalAmount(), usdCentsToIdr(), CheckoutError, basket (+8 more)

### Community 53 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/jsonwebtoken (+17 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.12
Nodes (12): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmClient, LlmError, LlmErrorCode, LlmMessage, LlmRole (+4 more)

### Community 55 - "index.tsx"
Cohesion: 0.13
Nodes (15): TicketMessageModel, router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply (+7 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.12
Nodes (25): ProductSummaryDto, CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto (+17 more)

### Community 57 - "helmet"
Cohesion: 0.37
Nodes (15): asRecord(), parseAdminInvoiceInDto(), parseApplyVariant(), parseBasketAddInDto(), parseBasketLinePatchInDto(), parseCheckoutInDto(), parseCheckoutQuoteInDto(), parseInvoiceLine() (+7 more)

### Community 58 - "mongoose"
Cohesion: 0.27
Nodes (4): NotificationModel, before(), NotificationService, toNotificationOutDto()

### Community 60 - ".toOut"
Cohesion: 0.10
Nodes (37): isCustomerSet(), isSetOnce(), applyOverrides(), BUILT_IN_VARIABLES, checkDeployment(), DeploymentCheckResult, diffOverrides(), fingerprintOf() (+29 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.40
Nodes (3): DeploymentController, productIdOf(), target()

### Community 62 - "deployment.model.ts"
Cohesion: 0.08
Nodes (45): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES (+37 more)

### Community 63 - "package.json"
Cohesion: 0.22
Nodes (8): imports, name, pnpm, onlyBuiltDependencies, private, type, esbuild, lightningcss

### Community 64 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, check, dev, format, generate-routes, lint, preview (+1 more)

### Community 65 - "purchase.model.ts"
Cohesion: 0.23
Nodes (7): BILLING_REGIONS, UserInterface, userSchema, FakeUser, parseRegion(), Express, Request

### Community 66 - "popover.tsx"
Cohesion: 0.12
Nodes (22): CounterInterface, CounterModel, counterSchema, nextSequence(), PaymentModel, formatInvoiceNumber(), LegacyPayment, migrateLegacyPayments() (+14 more)

### Community 67 - "appConfig.controller.ts"
Cohesion: 0.60
Nodes (3): CheckoutQuoteOutDto, BasketModel, BasketService

### Community 68 - "route.tsx"
Cohesion: 0.12
Nodes (13): GrantPurchaseInDto, PurchaseOutDto, PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, PurchaseModel, purchaseSchema, ProductNotFoundError (+5 more)

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.19
Nodes (20): PaymentCurrency, buildInvoicePdf(), C, formatDate(), formatDateTime(), InvoicePdfInput, statusBadge(), formatIdr() (+12 more)

### Community 70 - "lucide-react"
Cohesion: 0.18
Nodes (16): TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketSummaryOutDto, TICKET_STATUSES, TicketInterface, TicketStatus, ticketSchema (+8 more)

### Community 71 - "react"
Cohesion: 0.14
Nodes (15): AdminInvoiceInDto, AdminInvoiceLineInDto, AdminPaymentListOutDto, BillingRegionInDto, BillingRegionOutDto, CheckoutInDto, CheckoutQuoteInDto, CheckoutSwitchOutDto (+7 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.17
Nodes (8): LegalPage(), LegalSection, SECTIONS_EN, SECTIONS_ID, SECTIONS_EN, SECTIONS_ID, Route, Route

### Community 74 - "react-hot-toast"
Cohesion: 0.09
Nodes (14): PricingGrid(), absoluteUrl(), languageAlternates(), seo(), Route, Route, Route, Route (+6 more)

### Community 75 - "tailwindcss"
Cohesion: 0.09
Nodes (16): requireAdmin(), run(), adminController, broadcastController, deploymentController, dokployController, paymentController, productController (+8 more)

### Community 76 - "register.tsx"
Cohesion: 0.09
Nodes (12): AdminController, NotificationController, PaymentController, regionOut(), sendPdf(), withUser(), ProductController, PurchaseController (+4 more)

### Community 77 - "$productId.tsx"
Cohesion: 0.24
Nodes (9): daysLeft(), defaultDeps, ReminderDeps, reminderText(), remindExpiring(), startExpiryReminderSweep(), NOW, period() (+1 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.26
Nodes (3): BasketController, productIdParam(), parseParam()

### Community 79 - "deployments.tsx"
Cohesion: 0.22
Nodes (6): HASH, mailer, googleOAuth, GoogleProfile, ISSUERS, readIdToken()

### Community 80 - "parseRouteId"
Cohesion: 0.14
Nodes (17): authenticateByToken(), AuthError, readBearer(), requireAuth(), requireUser, basketController, router, notificationController (+9 more)

### Community 81 - "userProduct.planner.ts"
Cohesion: 0.29
Nodes (12): cleanNotificationBody(), cleanNotificationTitle(), firstString(), isObjectId(), isSafeInternalLink(), length(), parseChannels(), parseLastEventId() (+4 more)

### Community 82 - "Header.tsx"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 83 - "ticketImage.ts"
Cohesion: 0.15
Nodes (26): PeriodEndSpec, ProductPeriodOutDto, UserProductRowOutDto, dailyPriceIdr(), activePeriod(), assertDeletable(), assertFree(), byStart() (+18 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.08
Nodes (24): NotificationMailer, SendNotificationOptions, imagePath(), IncomingImage, isUnread(), MessageDoc, Photo, signedImageUrl() (+16 more)

### Community 89 - "router.tsx"
Cohesion: 0.13
Nodes (17): GoogleConfigOutDto, GoogleSignInInDto, GoogleSignInOutDto, LoginInDto, LoginOutDto, RegisterInDto, RegisterOutDto, ResetPasswordInDto (+9 more)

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
Cohesion: 0.08
Nodes (24): api.sh script, Footer(), footerColumns(), FooterLink, FinalCta(), ServicesOverview(), reasons(), WhyUs() (+16 more)

### Community 100 - "AdminService"
Cohesion: 0.38
Nodes (4): ChangeAppLogoInput, ALLOWED_FORMATS, NormalizedImage, normalizeImage()

### Community 101 - "package.json"
Cohesion: 0.25
Nodes (7): author, description, keywords, license, name, type, version

### Community 102 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, format, format:check, start, test, type-check

### Community 103 - "SandboxChatForm.tsx"
Cohesion: 0.06
Nodes (48): UserDetailForm(), UserPatch, GoogleButton(), GoogleMark(), GoogleCallback(), LoginForm(), LoginResponse, RegisterForm() (+40 more)

### Community 105 - ".sendOtp"
Cohesion: 0.23
Nodes (13): ProductDeployment, baseVariantName(), fitVariants(), hasVariants(), removedVariantIds(), ResolvedVariant, sameSources(), DEPLOYMENT (+5 more)

### Community 106 - "PurchaseController"
Cohesion: 0.08
Nodes (34): BroadcastsAdminForm(), ProductsAdminForm(), RedeemCodesAdminForm(), UserCell(), VariantNotice(), ProductsPlansForm(), CloseTicketDialog(), ClosureCard() (+26 more)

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

### Community 111 - "sitemap[.]xml.ts"
Cohesion: 0.10
Nodes (20): connectDatabase(), cloudflareTunnelId(), env, isDevelopmentBuild(), isLocalHost(), jwtSecret(), mediaSigningSecret(), midtransNotificationUrl() (+12 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 113 - "UserInterface"
Cohesion: 0.83
Nodes (3): fetch(), hasOtherLanguageVersions(), preferredLanguageRedirect()

### Community 115 - "yaml"
Cohesion: 0.15
Nodes (14): UserBillingRegionForm(), UserDeploymentsForm(), UserProductsForm(), UserPurchasesForm(), BillingHistory(), Tabs(), TabsContent(), TabsList() (+6 more)

### Community 116 - "tsconfig.build.json"
Cohesion: 0.40
Nodes (4): exclude, extends, src/**/*.test.ts, ./tsconfig.json

### Community 122 - "SideDrawer.tsx"
Cohesion: 0.24
Nodes (8): OtpInterface, OtpPurpose, OtpModel, otpSchema, hashOtp(), OtpCooldownError, OtpService, safeEqual()

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

## Knowledge Gaps
- **1569 isolated node(s):** `api.sh script`, `name`, `version`, `description`, `dev` (+1564 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `user()` connect `TopicModel` to `SandboxChatForm.tsx`, `@types/cors`, `$userId.tsx`, `new.tsx`, `deployment.model.ts`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Why does `UserModel` connect `TopicModel` to `parseApiKeyId`, `index.ts`, `scan.ts`, `new.tsx`, `widget.service.ts`, `normalizeImage`, `ProfileForm.tsx`, `index.tsx`, `$productId.tsx`, `mongoose`, `deployment.model.ts`, `purchase.model.ts`, `popover.tsx`, `route.tsx`, `@getbrevo/brevo`, `register.tsx`, `deployments.tsx`, `parseRouteId`, `ticketImage.ts`, `$productId.tsx`, `router.tsx`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Why does `cn()` connect `purchase.service.ts` to `mcp.service.ts`, `auth.service.test.ts`, `RolesAdminForm.tsx`, `route.tsx`, `SandboxChatForm.tsx`, `PurchaseController`, `apiKeyValidation.ts`, `widget.dto.ts`, `app-config.tsx`, `@types/cors`, `ListPagination.tsx`, `auth.route.ts`, `$userId.tsx`, `register.tsx`, `purchase.model.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **What connects `api.sh script`, `name`, `version` to the rest of the system?**
  _1569 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06753006475485661 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10582010582010581 - nodes in this community are weakly interconnected._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08456659619450317 - nodes in this community are weakly interconnected._