# Graph Report - fedier  (2026-12-22)

## Corpus Check
- 529 files · ~428,113 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 4739 nodes · 12232 edges · 159 communities (136 shown, 23 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 133 edges (avg confidence: 0.63)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `48cc5901`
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
- deployment.websites.test.ts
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
- env.ts
- purchase.model.ts
- deployments.tsx
- env
- notification.ts
- Header.tsx
- ticketImage.ts
- run
- UserError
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
- .sendOtp
- SITE_NAME
- config.ts
- otp.service.ts
- package.json
- scripts
- templateCategory.service.ts
- NotificationService
- .sendOtp
- .updateContact
- deploymentCommand.ts
- payment.ts
- n8n hosting product
- ListPagination.tsx
- HeroSection.tsx
- ticket.route.ts
- UserInterface
- cmdk
- shots.mjs
- tsconfig.build.json
- ticketImage.ts
- refuse
- $productId.tsx
- index.tsx
- $ticketId.tsx
- deployment.controller.ts
- broadcast.test.ts
- helmet
- migrateVariants.ts
- payment.scheduler.ts
- prettier.config.js
- vite.config.ts
- normalizeImage
- entitlement.service.ts
- Instatic website
- CLAUDE.md
- pdfkit
- .updateContact
- $productId.tsx
- callback.tsx
- pricing.tsx
- yaml
- auto-renewals.tsx
- @tanstack/react-router-devtools
- index.tsx
- deployment.readiness.ts
- ticket.controller.ts
- autoRenewal.service.ts
- autoRenewal.service.test.ts
- autoRenewal.rules.ts
- savedCard.ts
- normalizeImage
- websiteTemplate.controller.ts
- logger.ts
- AGENTS.md
- route.tsx
- callback.tsx
- pdfkit
- lucide-react

## God Nodes (most connected - your core abstractions)
1. `cn()` - 181 edges
2. `ok()` - 132 edges
3. `fail()` - 130 edges
4. `apiFetch()` - 99 edges
5. `ProductModel` - 82 edges
6. `DeploymentService` - 80 edges
7. `Button()` - 78 edges
8. `UserModel` - 77 edges
9. `DeploymentModel` - 57 edges
10. `parseRouteId()` - 57 edges

## Surprising Connections (you probably didn't know these)
- `useWizardSite()` --indirect_call--> `site()`  [INFERRED]
  frontend/src/components/forms/website/WebsiteWizard.tsx → backend/src/modules/websiteTemplate/websitePayment.test.ts
- `DeploymentPanel()` --indirect_call--> `run()`  [INFERRED]
  frontend/src/components/forms/deployment/DeploymentPanel.tsx → backend/src/middleware/requireAdmin.test.ts
- `ProductsPlansForm()` --indirect_call--> `run()`  [INFERRED]
  frontend/src/components/forms/profile/ProductsPlansForm.tsx → backend/src/middleware/requireAdmin.test.ts
- `TemplateEditorForm()` --indirect_call--> `checked()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → backend/src/modules/customApp/customApp.service.test.ts
- `playScene()` --indirect_call--> `after()`  [INFERRED]
  frontend/src/components/home/HeroVisual.tsx → backend/src/modules/notification/notification.service.ts

## Import Cycles
- None detected.

## Communities (159 total, 23 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.08
Nodes (44): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), BroadcastComposeForm(), chipClass(), Field(), TemplateCategoriesForm() (+36 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.06
Nodes (55): BroadcastsAdminForm(), changeLine(), DeploymentOverridesForm(), payloadOf(), Row, rowsOf(), RedeemCodesAdminForm(), UserCell() (+47 more)

### Community 2 - "utils.ts"
Cohesion: 0.10
Nodes (17): FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransNotification, MidtransProvider, midtransStatus(), savedCardOf() (+9 more)

### Community 3 - "index.ts"
Cohesion: 0.10
Nodes (42): DeploymentChangeModel, DeploymentDomain, DeploymentVariable, isCustomerSet(), isSetOnce(), builtInsFor(), DeploymentDoc, effectiveOf() (+34 more)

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
Nodes (74): isWebsiteStep(), getRouter(), Register, @tanstack/react-router, Route, Route, WebsiteWizardSearch, Route (+66 more)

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
Cohesion: 0.04
Nodes (91): AdminRenewalList(), AutoRenewalsAdminForm(), detailLine(), FILTERS, State, State, State, UserAutoRenewalsForm() (+83 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.12
Nodes (8): NotificationServiceDeps, NotificationStreamHub, SseClient, makeUser(), SseEvent, TestUser, signAccessToken(), NotificationInputError

### Community 14 - "package.json"
Cohesion: 0.18
Nodes (3): endedNotice(), AutoRenewalService, AutoRenewalStore

### Community 15 - "index.tsx"
Cohesion: 0.11
Nodes (10): AutoRenewalController, regionForRequest(), ProductController, PurchaseController, UserProductController, ok(), parseRouteId(), parseAssignProductDto() (+2 more)

### Community 16 - "index.tsx"
Cohesion: 0.07
Nodes (20): clampQuantity(), formatInvoiceNumber(), maxQuantity(), ExchangeRates, FetchLike, usdCentsToIdr(), CheckoutError, PaymentRecord (+12 more)

### Community 17 - "route.tsx"
Cohesion: 0.20
Nodes (18): customerFolders, hostPaths(), interpolate(), isInside(), isRecord(), isUnderDataRoot(), mountSources(), mountVariables() (+10 more)

### Community 18 - "scan.ts"
Cohesion: 0.16
Nodes (11): TicketOutDto, TicketSummaryOutDto, TicketStatus, TicketModel, alreadyClosed(), messageOf(), notFound(), remaining() (+3 more)

### Community 19 - "index.ts"
Cohesion: 0.10
Nodes (24): publicFileUrl(), deleteTemplateFile(), AdminProductOutDto, PricingProductOutDto, ProductOutDto, UpdateProductDto, assertTemplateReady(), coverUrl() (+16 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.37
Nodes (5): fail(), ok(), TicketController, ticketIdOf(), validate()

### Community 21 - "TopicModel"
Cohesion: 0.10
Nodes (22): DeploymentOutDto, SetWebsiteTemplateOutDto, run(), DeploymentModel, DeploymentRunModel, ProductModel, UserModel, DeploymentService (+14 more)

### Community 22 - "new.tsx"
Cohesion: 0.13
Nodes (20): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserInterface, UserRole, userSchema (+12 more)

### Community 23 - "login.tsx"
Cohesion: 0.12
Nodes (26): CustomAppsAdminForm(), paidText(), State, CustomAppCard(), CustomAppPanel(), quietLine(), ResourceCard(), AppMark() (+18 more)

### Community 24 - "widget.service.ts"
Cohesion: 0.09
Nodes (35): AssignProductDto, PeriodEndSpec, ProductPeriodOutDto, UserPlanOutDto, UserProductRowOutDto, UserProductPeriodModel, VariantHost, activePeriod() (+27 more)

### Community 25 - "register.tsx"
Cohesion: 0.17
Nodes (13): UserBillingRegionForm(), BillingHistory(), Tabs(), TabsContent(), TabsList(), tabsListVariants, TabsTrigger(), Route (+5 more)

### Community 26 - "Spline 3D"
Cohesion: 0.20
Nodes (9): now, user(), brand(), color, escapeHtml(), layout(), logo, mailer (+1 more)

### Community 27 - "purchase.service.ts"
Cohesion: 0.04
Nodes (95): BULK_ICONS, BULK_RULES, BulkDeploymentActions(), bulkKey(), BulkResult(), BulkTarget, CHECK_TEXT, DeploymentRow() (+87 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.06
Nodes (59): CreateRedeemCodesDialog(), UserPurchasesForm(), TourReplay(), GalleryCard(), priceText(), State, TemplateCard(), TemplateGallery() (+51 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.08
Nodes (33): CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingVariantOutDto, ProductSummaryDto, ProductTemplateDemoOutDto, ProductTemplateFileOutDto, ProductTemplateOutDto (+25 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.17
Nodes (7): AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema, AppConfigService

### Community 33 - "auth.service.test.ts"
Cohesion: 0.16
Nodes (36): DEPLOYMENT_TYPES, NOTICE_TONES, PRODUCT_KINDS, SITE_SETUPS, VARIABLE_VISIBILITIES, asRecord(), parseBoolean(), parseColor() (+28 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.07
Nodes (44): badgeText(), NotificationMenu(), UnreadDot(), AccountMenu(), DashboardMenu(), ServicesMenu(), LanguageButtons(), LanguageMenu() (+36 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.10
Nodes (12): CheckoutOutDto, PaymentOutDto, PaymentSource, PaymentStatus, UsdQuote, lineAmount(), mergeDuplicateItems(), totalAmount() (+4 more)

### Community 36 - "route.tsx"
Cohesion: 0.09
Nodes (7): AdminController, BasketController, BroadcastController, NotificationController, RedeemCodeController, fail(), parseEmailSearchQuery()

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.12
Nodes (27): AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto, UpdateCustomAppInDto, ServiceStatusOutDto (+19 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.05
Nodes (70): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOverridesOutDto (+62 more)

### Community 41 - "$productId.tsx"
Cohesion: 0.05
Nodes (35): Direction, Find the subject, Opening screen, Pictures, The rest of the page, Type, Words, Banned (+27 more)

### Community 42 - "route.tsx"
Cohesion: 0.07
Nodes (31): ServiceBeatOutDto, ServiceCheckState, cloudflare, Fallback, LookupCallback, lookupVia(), publicFetch(), publicLookup (+23 more)

### Community 43 - "pricing.tsx"
Cohesion: 0.26
Nodes (7): CloudflareService, DnsRecord, IngressRule, isRecord(), Json, withoutRoute(), withRoute()

### Community 44 - "multer"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 45 - "@types/cors"
Cohesion: 0.09
Nodes (27): AdminInvoiceInDto, AdminInvoiceLineInDto, AdminPaymentListOutDto, BillingRegionInDto, BillingRegionOutDto, CheckoutInDto, CheckoutQuoteInDto, CheckoutSwitchOutDto (+19 more)

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcrypt, cors, express, express-rate-limit, jsonwebtoken, mongoose, multer (+17 more)

### Community 47 - "useAuth"
Cohesion: 0.16
Nodes (15): DokployProjectCombobox(), PaymentsAdminForm(), UserMultiSelect(), ProductPicker(), Command(), CommandEmpty(), CommandGroup(), CommandInput() (+7 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 49 - "auth.route.ts"
Cohesion: 0.10
Nodes (32): State, State, STATUS_CLASS, STATUS_LABEL, UsersAdminForm(), InvoiceDetail(), isConfirming(), metaLine() (+24 more)

### Community 50 - "$userId.tsx"
Cohesion: 0.18
Nodes (16): checkDockerCompose(), checkEnvFile(), closest(), closingBrace(), ComposeIssue, ComposeIssueSeverity, editDistance(), Entry (+8 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.11
Nodes (24): BODY, create(), SITE, template(), deployed(), finished(), original, own() (+16 more)

### Community 53 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/jsonwebtoken (+17 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.12
Nodes (11): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmError, LlmErrorCode, LlmMessage, LlmRole, LlmService (+3 more)

### Community 55 - "index.tsx"
Cohesion: 0.13
Nodes (15): TicketMessageModel, router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply (+7 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.12
Nodes (24): CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto, REDEEM_ACTIVATIONS (+16 more)

### Community 57 - "helmet"
Cohesion: 0.12
Nodes (27): DeploymentVariantOutDto, BasketLinePatchInDto, CheckoutItemInDto, CheckoutLineOutDto, BasketInterface, BasketItem, basketItemSchema, basketSchema (+19 more)

### Community 58 - "mongoose"
Cohesion: 0.07
Nodes (30): instaticSiteOf(), siteOwnerEmail(), ACCOUNT_STATES, DEFAULT_RETRY, InstaticAccountState, InstaticBootstrapResult, InstaticCustomerState, InstaticCustomerStatus (+22 more)

### Community 60 - ".toOut"
Cohesion: 0.20
Nodes (6): AdminCustomAppOutDto, CustomAppOutDto, CustomAppModel, CustomAppService, messageOf(), paid()

### Community 61 - "deployment.controller.ts"
Cohesion: 0.05
Nodes (77): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+69 more)

### Community 63 - "package.json"
Cohesion: 0.22
Nodes (8): imports, name, pnpm, onlyBuiltDependencies, private, type, esbuild, lightningcss

### Community 64 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, check, dev, format, generate-routes, lint, preview (+1 more)

### Community 65 - "purchase.model.ts"
Cohesion: 0.40
Nodes (4): Development, Production, Template demos, What a demo cannot do

### Community 66 - "deployment.websites.test.ts"
Cohesion: 0.16
Nodes (8): COMPOSE, markRunning(), paidPeriod(), realProduct(), websiteProduct(), EntitlementService, firstFreeSlot(), siteNameOf()

### Community 67 - "appConfig.controller.ts"
Cohesion: 0.19
Nodes (19): containersOutcome, ContainersState, deploymentOutcome, DokployCompose, DokployEnvironment, DokployUnreachableError, isInStage(), isRecord() (+11 more)

### Community 68 - "route.tsx"
Cohesion: 0.12
Nodes (17): PaymentModel, PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, purchaseSchema, statusOf(), unpaidInvoice(), checkout() (+9 more)

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.20
Nodes (19): findPublicFile(), openPublicDownload(), buildInvoicePdf(), C, formatDate(), formatDateTime(), InvoicePdfInput, statusBadge() (+11 more)

### Community 70 - "lucide-react"
Cohesion: 0.26
Nodes (9): TICKET_STATUSES, TicketInterface, ticketSchema, SENDER_ROLES, TICKET_ENTRY_KINDS, TicketAttachment, TicketMessageInterface, attachmentSchema (+1 more)

### Community 71 - "react"
Cohesion: 0.12
Nodes (19): CareBand(), OfferingActions(), OfferingDetail(), OfferingLink(), G, ServiceAction(), ServiceDetail(), ServiceIcon() (+11 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.17
Nodes (8): LegalPage(), LegalSection, SECTIONS_EN, SECTIONS_ID, SECTIONS_EN, SECTIONS_ID, Route, Route

### Community 74 - "react-hot-toast"
Cohesion: 0.03
Nodes (39): LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL, isWebsiteTab(), Route, Route (+31 more)

### Community 75 - "tailwindcss"
Cohesion: 0.12
Nodes (17): AppConfigPayload, adminController, autoRenewalController, broadcastController, customAppController, deploymentController, dokployController, paymentController (+9 more)

### Community 76 - "register.tsx"
Cohesion: 0.13
Nodes (15): credentialRateLimit, deploymentRateLimit, otpRateLimit, redeemRateLimit, requireUser, authController, router, customAppController (+7 more)

### Community 77 - "env.ts"
Cohesion: 0.12
Nodes (14): cloudflareTunnelId(), dokployStage, dokployUrl(), env, isDevelopmentBuild(), isLocalHost(), jwtSecret(), mediaSigningSecret() (+6 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.21
Nodes (11): daysLeft(), defaultDeps, formatDate(), ReminderDeps, reminderText(), remindExpiring(), renewsText(), startExpiryReminderSweep() (+3 more)

### Community 79 - "deployments.tsx"
Cohesion: 0.13
Nodes (25): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES (+17 more)

### Community 80 - "env"
Cohesion: 0.25
Nodes (14): asRecord(), block(), line(), parseContactDetails(), cleanBody(), cleanSubject(), first(), length() (+6 more)

### Community 81 - "notification.ts"
Cohesion: 0.06
Nodes (46): UserDetailForm(), GoogleButton(), GoogleMark(), GoogleCallback(), LoginForm(), LoginResponse, RegisterForm(), RegisterResponse (+38 more)

### Community 82 - "Header.tsx"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 83 - "ticketImage.ts"
Cohesion: 0.28
Nodes (5): HASH, googleOAuth, GoogleProfile, ISSUERS, readIdToken()

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 85 - "UserError"
Cohesion: 0.08
Nodes (36): at(), Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame(), CORNERS, MOVE (+28 more)

### Community 87 - "index.tsx"
Cohesion: 0.12
Nodes (21): bootstrap(), createApp(), CounterInterface, CounterModel, counterSchema, nextSequence(), autoRenewalController, router (+13 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.09
Nodes (21): LlmClient, NotificationMailer, SendNotificationOptions, imagePath(), IncomingImage, isUnread(), MessageDoc, Photo (+13 more)

### Community 89 - "router.tsx"
Cohesion: 0.10
Nodes (18): GoogleConfigOutDto, GoogleSignInInDto, GoogleSignInOutDto, LoginInDto, LoginOutDto, RegisterInDto, RegisterOutDto, ResetPasswordInDto (+10 more)

### Community 90 - "route.tsx"
Cohesion: 0.20
Nodes (9): 1. Product fields, 2. Deployment, 3. Built-in variables and template syntax, 4. Variables and visibility, 5. Compose file rules, 6. Domains and commands, 7. Variants, Contents (+1 more)

### Community 91 - "$paymentId.tsx"
Cohesion: 0.25
Nodes (7): 1. Pick a mode, 2. Gather the details, 3. Draft the deployment (subscriptions), 4. Check, 5. Confirm, then save, 6. Report, Create a Fedier product

### Community 94 - "Fedier template"
Cohesion: 0.14
Nodes (12): Frontend, Closing a ticket (with an optional AI summary), Commands, Contact page and support tickets, Environment, Fedier template, Layout, Notifications (+4 more)

### Community 97 - ".sendOtp"
Cohesion: 0.18
Nodes (16): SendNotificationInDto, NOTIFICATION_CHANNELS, NotificationChannels, NotificationInterface, notificationSchema, cleanNotificationBody(), cleanNotificationTitle(), firstString() (+8 more)

### Community 99 - "config.ts"
Cohesion: 0.07
Nodes (32): api.sh script, Footer(), footerColumns(), FooterLink, FinalCta(), HeavyLifting(), items(), ServicesOverview() (+24 more)

### Community 100 - "otp.service.ts"
Cohesion: 0.24
Nodes (8): OtpInterface, OtpPurpose, OtpModel, otpSchema, hashOtp(), OtpCooldownError, OtpService, safeEqual()

### Community 101 - "package.json"
Cohesion: 0.25
Nodes (7): author, description, keywords, license, name, type, version

### Community 102 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, format, format:check, start, test, type-check

### Community 103 - "templateCategory.service.ts"
Cohesion: 0.12
Nodes (19): ProductImageOutDto, CreateTemplateCategoryDto, GalleryTemplateOutDto, TemplateCategoryOutDto, TemplateGalleryOutDto, UpdateTemplateCategoryDto, PaymentCurrency, ProductInterface (+11 more)

### Community 104 - "NotificationService"
Cohesion: 0.14
Nodes (18): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationResult, UnreadCountOutDto, NotificationModel (+10 more)

### Community 105 - ".sendOtp"
Cohesion: 0.29
Nodes (6): ContactDetailsView(), Row, rowsOf(), ContactDetails, EMPTY_CONTACT, Route

### Community 106 - ".updateContact"
Cohesion: 0.09
Nodes (14): PurchaseOutDto, PurchaseModel, DeploymentBusyError, DeploymentLimitError, templateBranchName(), ChargeFailedError, ProductNotFoundError, WebsiteHostingTakenError (+6 more)

### Community 107 - "deploymentCommand.ts"
Cohesion: 0.13
Nodes (9): answered(), answers(), sleep(), waitUntilAnswering(), templateProblemFor(), commandComposeFile(), literal(), SCRIPT (+1 more)

### Community 108 - "payment.ts"
Cohesion: 0.35
Nodes (15): asRecord(), parseAdminInvoiceInDto(), parseApplyVariant(), parseBasketAddInDto(), parseBasketLinePatchInDto(), parseCheckoutInDto(), parseCheckoutQuoteInDto(), parseInvoiceLine() (+7 more)

### Community 109 - "n8n hosting product"
Cohesion: 0.33
Nodes (5): Data and deletion, Deployment, Limits per customer, n8n hosting product, Variables

### Community 110 - "ListPagination.tsx"
Cohesion: 0.08
Nodes (58): AudienceType, Counter(), Preview, ProductMatch, CreateInvoiceDialog(), InvoiceLineEditor(), Line, lineTotal() (+50 more)

### Community 111 - "HeroSection.tsx"
Cohesion: 0.18
Nodes (14): DeploymentInterface, DeploymentMonitor, DeploymentOverrides, DeploymentTemplate, DeploymentValue, DokployLink, PushedFingerprint, deploymentSchema (+6 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.23
Nodes (11): SetWebsiteTemplateInDto, TEMPLATE_TARGETS, TemplateCategoryController, asRecord(), parseCreateTemplateCategoryDto(), parseIsActive(), parseName(), parseSetWebsiteTemplateInDto() (+3 more)

### Community 113 - "UserInterface"
Cohesion: 0.83
Nodes (3): fetch(), hasOtherLanguageVersions(), preferredLanguageRedirect()

### Community 115 - "shots.mjs"
Cohesion: 0.14
Nodes (11): BILLING_REGIONS, parseRegion(), PaymentController, regionOut(), sendPdf(), withUser(), listAllPayments(), listPayments() (+3 more)

### Community 116 - "tsconfig.build.json"
Cohesion: 0.33
Nodes (5): exclude, extends, src/**/*.fixture.ts, src/**/*.test.ts, ./tsconfig.json

### Community 118 - "refuse"
Cohesion: 0.18
Nodes (4): AuthController, googleCode(), normalizeEmail(), refuse()

### Community 122 - "deployment.controller.ts"
Cohesion: 0.19
Nodes (12): BULK_ACTIONS, DeploymentController, productIdOf(), slotOfRequest(), target(), DeploymentView, parseSlot(), asRecord() (+4 more)

### Community 123 - "broadcast.test.ts"
Cohesion: 0.54
Nodes (7): length(), line(), objectId(), paragraphs(), parseBroadcastAudience(), parseSendBroadcastInDto(), parseNotificationLink()

### Community 125 - "migrateVariants.ts"
Cohesion: 0.29
Nodes (7): connectDatabase(), Change, changes, main(), missing, collections, main()

### Community 126 - "payment.scheduler.ts"
Cohesion: 0.16
Nodes (18): CheckoutQuoteOutDto, BasketModel, BasketService, baseVariantName(), dailyPriceIdr(), fitVariants(), hasVariants(), lineName() (+10 more)

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 129 - "normalizeImage"
Cohesion: 0.17
Nodes (7): CustomAppController, DokployController, asRecord(), parseCreateCustomAppInDto(), parseDokployId(), parseSetResourceInDto(), parseUpdateCustomAppInDto()

### Community 131 - "entitlement.service.ts"
Cohesion: 0.07
Nodes (45): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+37 more)

### Community 132 - "Instatic website"
Cohesion: 0.33
Nodes (5): Before the first sale, Data, Instatic website, Several websites per customer, What a deploy does

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

### Community 135 - ".updateContact"
Cohesion: 0.19
Nodes (15): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, SubscriptionRenewalOutDto, AUTO_RENEWAL_FAILURE_KINDS (+7 more)

### Community 136 - "$productId.tsx"
Cohesion: 0.22
Nodes (6): calm, details, open, picture, shop, week

### Community 137 - "callback.tsx"
Cohesion: 0.33
Nodes (4): A, b, t0, w

### Community 138 - "pricing.tsx"
Cohesion: 0.08
Nodes (16): PricingGrid(), absoluteUrl(), jsonLd(), languageAlternates(), seo(), Route, Route, Route (+8 more)

### Community 139 - "yaml"
Cohesion: 0.17
Nodes (14): authenticateByToken(), AuthError, readBearer(), requireAuth(), basketController, router, regionHint(), regionHintOf() (+6 more)

### Community 144 - "deployment.readiness.ts"
Cohesion: 0.14
Nodes (10): ApiResponseDto, requireAdmin(), uploadSingleFile(), uploadSingleImage(), AppConfigController, appConfigController, router, router (+2 more)

### Community 145 - "ticket.controller.ts"
Cohesion: 0.20
Nodes (12): CloseTicketOutDto, TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketPageOutDto, SenderRole, TicketEntryKind, ValidationError (+4 more)

### Community 146 - "autoRenewal.service.ts"
Cohesion: 0.21
Nodes (12): AutoRenewalModel, RenewalState, autoRenewalsOf(), cardOutOf(), Deps, GrantedPayment, lastRenewalOf(), listAllAutoRenewals() (+4 more)

### Community 147 - "autoRenewal.service.test.ts"
Cohesion: 0.21
Nodes (11): AutoRenewalRecord, LastRenewal, activeOne(), inDays(), now, paidCheckout(), PAY, setup() (+3 more)

### Community 148 - "autoRenewal.rules.ts"
Cohesion: 0.33
Nodes (8): afterFailure(), chargeAtOf(), chargeTiming(), decide(), failureNotice(), RenewalDecision, renewalStateOf(), now

### Community 149 - "savedCard.ts"
Cohesion: 0.33
Nodes (6): SavedCardInterface, SavedCardModel, savedCardSchema, forgetSavedCard(), mongoSavedCards, savedCardOf()

### Community 150 - "normalizeImage"
Cohesion: 0.38
Nodes (4): ChangeAppLogoInput, ALLOWED_FORMATS, NormalizedImage, normalizeImage()

### Community 151 - "websiteTemplate.controller.ts"
Cohesion: 0.38
Nodes (4): visitorOf(), productController, websiteTemplateController, WebsiteTemplateController

### Community 152 - "logger.ts"
Cohesion: 0.60
Nodes (3): format(), location(), logger

### Community 155 - "route.tsx"
Cohesion: 0.50
Nodes (4): AdminLayout(), breadcrumbFor(), NAV_ITEMS, Route

## Knowledge Gaps
- **1742 isolated node(s):** `api.sh script`, `calm`, `shop`, `picture`, `week` (+1737 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `siteManifest()` connect `route.tsx` to `pricing.tsx`, `route.tsx`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `seo()` connect `pricing.tsx` to `config.ts`, `react`, `.sendOtp`, `react-hot-toast`, `react-dom`, `route.tsx`, `deployment.controller.ts`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `DeploymentPanel()` connect `purchase.service.ts` to `mcp.service.ts`, `parseApiKeyId`, `apiKeyValidation.ts`, `TopicModel`, `AuthController`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **What connects `api.sh script`, `calm`, `shop` to the rest of the system?**
  _1742 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08287961282516637 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.061057692307692306 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10416666666666667 - nodes in this community are weakly interconnected._