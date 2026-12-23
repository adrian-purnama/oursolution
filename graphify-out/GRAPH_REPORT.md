# Graph Report - fedier  (2026-12-23)

## Corpus Check
- 594 files · ~731,140 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 5208 nodes · 13431 edges · 192 communities (166 shown, 26 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 148 edges (avg confidence: 0.64)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2605431f`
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
- ticket.dto.ts
- entitlement.service.ts
- Instatic website
- CLAUDE.md
- pdfkit
- .updateContact
- $productId.tsx
- callback.tsx
- pricing.tsx
- ticket.close.test.ts
- auto-renewals.tsx
- @tanstack/react-router-devtools
- index.tsx
- deploymentFolders.ts
- template.ts
- autoRenewal.service.ts
- autoRenewal.service.test.ts
- autoRenewal.rules.ts
- savedCard.ts
- normalizeImage
- route.tsx
- websiteTemplate.service.ts
- AGENTS.md
- broadcast.test.ts
- callback.tsx
- pdfkit
- PanelTour.tsx
- WebsitePluginSync
- logger.ts
- new.tsx
- normalizeImage
- ticketImage.ts
- yaml
- exchangeRate.ts
- callback.tsx
- pricing.tsx
- index.tsx
- app-config.tsx
- autoRenewal.rules.ts
- broadcast.test.ts
- index.tsx
- autoRenewal.service.test.ts
- $productId.tsx
- index.tsx
- CREDITS.md
- notification.test.ts
- scenes.js
- redirect.ts
- customApp.ts
- yaml
- TemplateDemoService
- product.templates.test.ts
- ticket.summary.ts
- .post
- websitePluginState.model.ts
- callback.tsx
- ticketImage.ts
- helmet

## God Nodes (most connected - your core abstractions)
1. `cn()` - 191 edges
2. `ok()` - 147 edges
3. `fail()` - 145 edges
4. `apiFetch()` - 108 edges
5. `ProductModel` - 85 edges
6. `Button()` - 85 edges
7. `DeploymentService` - 84 edges
8. `UserModel` - 77 edges
9. `parseRouteId()` - 64 edges
10. `DeploymentModel` - 60 edges

## Surprising Connections (you probably didn't know these)
- `dropUnusedMedia()` --indirect_call--> `stem()`  [INFERRED]
  backend/src/utils/siteBundle.ts → templates/florist-elegan/render/scenes.js
- `TemplateEditorForm()` --indirect_call--> `checked()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → backend/src/modules/customApp/customApp.service.test.ts
- `DeploymentPanel()` --indirect_call--> `host()`  [INFERRED]
  frontend/src/components/forms/deployment/DeploymentPanel.tsx → backend/src/modules/product/product.variants.test.ts
- `ProductEditorForm()` --indirect_call--> `at()`  [INFERRED]
  frontend/src/components/forms/admin/ProductEditorForm.tsx → backend/src/modules/userProduct/userProduct.planner.test.ts
- `useWizardSite()` --indirect_call--> `site()`  [INFERRED]
  frontend/src/components/forms/website/WebsiteWizard.tsx → backend/src/modules/websiteTemplate/websitePayment.test.ts

## Import Cycles
- None detected.

## Communities (192 total, 26 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.08
Nodes (35): UserDetailForm(), UserPurchasesForm(), GoogleButton(), GoogleMark(), LoginForm(), LoginResponse, RegisterForm(), ContactDetailsForm() (+27 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.10
Nodes (33): changeLine(), DeploymentOverridesForm(), payloadOf(), Row, rowsOf(), TicketsAdminForm(), CloseTicketDialog(), EditableStatus() (+25 more)

### Community 2 - "utils.ts"
Cohesion: 0.06
Nodes (30): FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransNotification, MidtransProvider, midtransStatus(), savedCardOf() (+22 more)

### Community 3 - "index.ts"
Cohesion: 0.10
Nodes (39): DeploymentChangeModel, isCustomerSet(), isSetOnce(), builtInsFor(), DeploymentDoc, effectiveOf(), filledValuesOf(), overridesOf() (+31 more)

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
Nodes (70): Route, Route, DISALLOW, Route, Route, Route, AdminAppConfigRoute, AdminAutoRenewalsRoute (+62 more)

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
Cohesion: 0.07
Nodes (37): AudienceType, BroadcastComposeForm(), chipClass(), Counter(), Preview, ProductMatch, DokployProjectCombobox(), UserMultiSelect() (+29 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.04
Nodes (81): AdminRenewalList(), AutoRenewalsAdminForm(), detailLine(), FILTERS, State, State, UserAutoRenewalsForm(), AutoRenewalsForm() (+73 more)

### Community 14 - "package.json"
Cohesion: 0.08
Nodes (37): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, SubscriptionRenewalOutDto, AUTO_RENEWAL_FAILURE_KINDS (+29 more)

### Community 15 - "index.tsx"
Cohesion: 0.06
Nodes (11): AdminController, CustomAppController, NotificationController, PaymentController, ProductController, PurchaseController, TemplateCategoryController, UserProductController (+3 more)

### Community 16 - "index.tsx"
Cohesion: 0.17
Nodes (10): CheckDeploymentInDto, CheckDeploymentOutDto, PricingVariantOutDto, ProductTemplateDemoOutDto, ProductTemplateFileOutDto, ProductTemplateOutDto, ReorderProductImagesDto, TemplateDemoInfoOutDto (+2 more)

### Community 17 - "route.tsx"
Cohesion: 0.18
Nodes (23): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+15 more)

### Community 18 - "scan.ts"
Cohesion: 0.19
Nodes (8): TicketOutDto, TicketPageOutDto, TicketModel, TicketMessageModel, messageOf(), notFound(), remaining(), TicketService

### Community 19 - "index.ts"
Cohesion: 0.09
Nodes (26): publicFileUrl(), deleteTemplateFile(), BillingRegionInDto, BillingRegionOutDto, AdminProductOutDto, PricingProductOutDto, ProductOutDto, BillingRegion (+18 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.21
Nodes (16): fail(), ok(), TicketController, ticketIdOf(), validate(), ValidationError, cleanBody(), cleanSubject() (+8 more)

### Community 21 - "TopicModel"
Cohesion: 0.20
Nodes (6): AdminCustomAppOutDto, CustomAppOutDto, CustomAppModel, CustomAppService, messageOf(), paid()

### Community 22 - "new.tsx"
Cohesion: 0.12
Nodes (23): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, BILLING_REGIONS, USER_ROLES, UserInterface, UserRole (+15 more)

### Community 23 - "login.tsx"
Cohesion: 0.21
Nodes (7): deletePluginFile(), deletePublicFile(), WebsitePluginOutDto, WebsitePluginModel, WebsitePluginStateModel, itemsOf(), WebsitePluginService

### Community 24 - "widget.service.ts"
Cohesion: 0.15
Nodes (11): AssignProductDto, UserPlanOutDto, UserProductPeriodModel, paidPeriod(), AppendPlan, liveFilter(), originFields(), periodKey() (+3 more)

### Community 26 - "Spline 3D"
Cohesion: 0.30
Nodes (6): brand(), color, escapeHtml(), layout(), logo, MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.04
Nodes (97): ExtendLink(), BULK_ICONS, BULK_RULES, BulkDeploymentActions(), bulkKey(), BulkResult(), BulkTarget, MAIN_ACTIONS (+89 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.06
Nodes (61): CreateRedeemCodesDialog(), TourReplay(), PluginSettingsDialog(), GalleryCard(), NO_CATEGORIES, priceText(), State, TemplateCard() (+53 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.09
Nodes (22): 1. Shared base: catalog and install, 2. Analytics, 3. Translation, 4. Web store, 5. Spam protection, Decisions needed, First milestone, Google Analytics: second (+14 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.09
Nodes (23): DeploymentOutDto, SetWebsiteTemplateOutDto, DeploymentModel, ProductModel, UserModel, DeploymentService, isDuplicateKeyError(), messageOf() (+15 more)

### Community 33 - "auth.service.test.ts"
Cohesion: 0.08
Nodes (65): CreateProductDto, DEPLOYMENT_TYPES, DeploymentCommand, DeploymentDomain, DeploymentType, DeploymentVariable, NOTICE_TONES, NoticeTone (+57 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.07
Nodes (44): badgeText(), NotificationMenu(), UnreadDot(), AccountMenu(), DashboardMenu(), Header(), ServicesMenu(), LanguageButtons() (+36 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.09
Nodes (12): CheckoutOutDto, clampQuantity(), lineAmount(), maxQuantity(), mergeDuplicateItems(), totalAmount(), SavedCardInfo, PaymentService (+4 more)

### Community 36 - "route.tsx"
Cohesion: 0.11
Nodes (17): PurchaseOutDto, PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, PurchaseModel, purchaseSchema, isDuplicateKeyError(), PurchaseService (+9 more)

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.07
Nodes (48): BroadcastsAdminForm(), State, RedeemCodesAdminForm(), State, STATUS_CLASS, STATUS_LABEL, UserCell(), Filter (+40 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.21
Nodes (14): ProductDeployment, ProductVariant, RunContext, baseVariantName(), fitVariants(), removedVariantIds(), ResolvedVariant, sameSources() (+6 more)

### Community 41 - "$productId.tsx"
Cohesion: 0.05
Nodes (37): Direction, Find the subject, Opening screen, Pictures, The rest of the page, Type, Words, Banned (+29 more)

### Community 42 - "route.tsx"
Cohesion: 0.08
Nodes (24): ServiceBeatOutDto, ServiceCheckState, isRecord(), Json, messageOf(), monitorPayload(), MonitorStatus, STATES (+16 more)

### Community 43 - "pricing.tsx"
Cohesion: 0.16
Nodes (8): AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema, AppConfigService, answering()

### Community 44 - "multer"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 45 - "@types/cors"
Cohesion: 0.07
Nodes (51): AdminInvoiceInDto, AdminInvoiceLineInDto, AdminPaymentListOutDto, BasketLinePatchInDto, CheckoutInDto, CheckoutItemInDto, CheckoutLineOutDto, CheckoutQuoteInDto (+43 more)

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcrypt, cors, express, express-rate-limit, jsonwebtoken, mongoose, multer (+17 more)

### Community 47 - "useAuth"
Cohesion: 0.19
Nodes (3): AutoRenewalInterface, AutoRenewalService, AutoRenewalStore

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 49 - "auth.route.ts"
Cohesion: 0.09
Nodes (38): Cover(), StatePill(), RegisterResponse, readOnlyInputClassName, CheckoutButton(), ProductStatusBadge(), useProductAccess(), Detail() (+30 more)

### Community 50 - "$userId.tsx"
Cohesion: 0.12
Nodes (29): PeriodEndSpec, ProductPeriodOutDto, UserProductRowOutDto, dailyPriceIdr(), VariantHost, activePeriod(), assertDeletable(), assertFree() (+21 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.14
Nodes (24): SetWebsiteTemplateInDto, ProductImageOutDto, CreateTemplateCategoryDto, GalleryTemplateOutDto, TemplateCategoryOutDto, UpdateTemplateCategoryDto, TEMPLATE_TARGETS, TEMPLATE_CATEGORY_KINDS (+16 more)

### Community 53 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/jsonwebtoken (+17 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.11
Nodes (12): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmClient, LlmError, LlmErrorCode, LlmMessage, LlmRole (+4 more)

### Community 55 - "index.tsx"
Cohesion: 0.16
Nodes (11): PluginSettingValue, SitePluginDto, InstaticSite, isBootstrapResult(), isInvitation(), jsonContent(), follow(), installOn() (+3 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.12
Nodes (25): ProductSummaryDto, CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto (+17 more)

### Community 57 - "helmet"
Cohesion: 0.13
Nodes (26): CustomAppsAdminForm(), paidText(), CustomAppCard(), CustomAppPanel(), quietLine(), ResourceCard(), AppMark(), CustomAppPending() (+18 more)

### Community 58 - "mongoose"
Cohesion: 0.11
Nodes (19): ACCOUNT_STATES, Content, DEFAULT_RETRY, InstaticAccountState, InstaticBootstrapResult, InstaticCustomerState, InstaticCustomerStatus, InstaticLoginLink (+11 more)

### Community 60 - ".toOut"
Cohesion: 0.11
Nodes (30): AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto, UpdateCustomAppInDto, DokployProjectOutDto (+22 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.05
Nodes (78): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+70 more)

### Community 62 - "deployment.model.ts"
Cohesion: 0.12
Nodes (26): PluginCheckOutDto, PluginManifestDto, PluginSettingFieldDto, SitePluginItemOutDto, SitePluginsOutDto, UpdatePluginInDto, UploadPluginInDto, WebsitePluginInterface (+18 more)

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
Cohesion: 0.26
Nodes (3): BasketController, productIdParam(), parseParam()

### Community 67 - "appConfig.controller.ts"
Cohesion: 0.19
Nodes (32): C, A, b, s(), t0, w, along(), ball() (+24 more)

### Community 68 - "route.tsx"
Cohesion: 0.45
Nodes (8): PluginSettingsDto, isRecord(), toChangedPlugin(), toField(), toPluginSettings(), toSitePlugin(), toSitePlugins(), unexpected()

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.18
Nodes (20): findPublicFile(), openPublicDownload(), router, buildInvoicePdf(), formatDate(), formatDateTime(), InvoicePdfInput, statusBadge() (+12 more)

### Community 70 - "lucide-react"
Cohesion: 0.60
Nodes (3): CheckoutQuoteOutDto, BasketModel, BasketService

### Community 71 - "react"
Cohesion: 0.10
Nodes (24): CareBand(), OfferingActions(), OfferingDetail(), OfferingLink(), G, PRODUCTS, ServiceAction(), ServiceCard() (+16 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.11
Nodes (26): UserBillingRegionForm(), canExtend(), isLive(), PlanFilter, ProductsPlansForm(), chartWindow(), describePeriod(), joins() (+18 more)

### Community 74 - "react-hot-toast"
Cohesion: 0.03
Nodes (42): LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL, isWebsiteStep(), isWebsiteTab(), Route (+34 more)

### Community 75 - "tailwindcss"
Cohesion: 0.06
Nodes (31): ApiResponseDto, requireAdmin(), run(), uploadSingleFile(), uploadSingleImage(), adminController, autoRenewalController, broadcastController (+23 more)

### Community 76 - "register.tsx"
Cohesion: 0.12
Nodes (19): authenticateByToken(), AuthError, readBearer(), requireAuth(), basketController, router, regionForRequest(), regionHint() (+11 more)

### Community 77 - "env.ts"
Cohesion: 0.17
Nodes (10): cloudflareTunnelId(), dokployStage, dokployUrl(), isDevelopmentBuild(), isLocalHost(), jwtSecret(), mediaSigningSecret(), midtransNotificationUrl() (+2 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.60
Nodes (4): answered(), answers(), sleep(), waitUntilAnswering()

### Community 79 - "deployments.tsx"
Cohesion: 0.17
Nodes (17): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BroadcastProductMatch, BroadcastStatus (+9 more)

### Community 80 - "env"
Cohesion: 0.26
Nodes (7): CloudflareService, DnsRecord, IngressRule, isRecord(), Json, withoutRoute(), withRoute()

### Community 81 - "notification.ts"
Cohesion: 0.08
Nodes (29): big, bracket(), canals, canine, chamber, chart(), digits, draw() (+21 more)

### Community 82 - "Header.tsx"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 83 - "ticketImage.ts"
Cohesion: 0.18
Nodes (14): DEPLOYMENT_STATES, DeploymentMonitor, DeploymentOverrides, DeploymentTemplate, DeploymentValue, DokployLink, PushedFingerprint, deploymentSchema (+6 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 85 - "UserError"
Cohesion: 0.06
Nodes (44): after(), at(), api.sh script, Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame() (+36 more)

### Community 87 - "index.tsx"
Cohesion: 0.14
Nodes (13): DeploymentRunModel, OutsideStageError, original, settled(), browser, code, here, [out, ...names] (+5 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.12
Nodes (16): [dir, out, ...pairs], end, entries, head(), index, list, local(), media (+8 more)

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
Cohesion: 0.29
Nodes (12): cleanNotificationBody(), cleanNotificationTitle(), firstString(), isObjectId(), isSafeInternalLink(), length(), parseChannels(), parseLastEventId() (+4 more)

### Community 99 - "config.ts"
Cohesion: 0.23
Nodes (14): leaf(), leaf runs along x; midrib at y=mid*H; half = half width in H. rot in degrees for, ayam(), hijau(), lalap(), mix(), nasi(), noise() (+6 more)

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
Cohesion: 0.29
Nodes (8): parseRegion(), regionOut(), sendPdf(), withUser(), listAllPayments(), listPayments(), pagePayments(), toPaymentOut()

### Community 104 - "NotificationService"
Cohesion: 0.11
Nodes (20): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationInDto, SendNotificationResult, UnreadCountOutDto (+12 more)

### Community 105 - ".sendOtp"
Cohesion: 0.16
Nodes (11): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), ContactDetailsView(), Row, rowsOf(), ContactDetails (+3 more)

### Community 106 - ".updateContact"
Cohesion: 0.12
Nodes (14): age, burger, calm, child, clinic, cut, details, head (+6 more)

### Community 107 - "deploymentCommand.ts"
Cohesion: 0.32
Nodes (4): commandComposeFile(), literal(), SCRIPT, CommandService

### Community 108 - "payment.ts"
Cohesion: 0.35
Nodes (15): asRecord(), parseAdminInvoiceInDto(), parseApplyVariant(), parseBasketAddInDto(), parseBasketLinePatchInDto(), parseCheckoutInDto(), parseCheckoutQuoteInDto(), parseInvoiceLine() (+7 more)

### Community 109 - "n8n hosting product"
Cohesion: 0.33
Nodes (5): Data and deletion, Deployment, Limits per customer, n8n hosting product, Variables

### Community 110 - "ListPagination.tsx"
Cohesion: 0.08
Nodes (54): CreateInvoiceDialog(), InvoiceLineEditor(), Line, lineTotal(), maxQuantity(), toWhole(), EndChoice, CustomAppDialog() (+46 more)

### Community 111 - "HeroSection.tsx"
Cohesion: 0.22
Nodes (8): isOlder(), numbersOf(), installed(), PERMISSIONS, plugin(), PretendSite, websites(), zipOf()

### Community 112 - "ticket.route.ts"
Cohesion: 0.05
Nodes (82): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOverridesOutDto (+74 more)

### Community 113 - "UserInterface"
Cohesion: 0.83
Nodes (3): fetch(), hasOtherLanguageVersions(), preferredLanguageRedirect()

### Community 115 - "shots.mjs"
Cohesion: 0.15
Nodes (8): burger, calm, details, head, open, picture, place, week

### Community 116 - "tsconfig.build.json"
Cohesion: 0.33
Nodes (5): exclude, extends, src/**/*.fixture.ts, src/**/*.test.ts, ./tsconfig.json

### Community 118 - "refuse"
Cohesion: 0.26
Nodes (4): AuthController, googleCode(), normalizeEmail(), refuse()

### Community 122 - "deployment.controller.ts"
Cohesion: 0.30
Nodes (5): DeploymentController, productIdOf(), slotOfRequest(), target(), parseSlot()

### Community 123 - "broadcast.test.ts"
Cohesion: 0.14
Nodes (11): PaymentModel, COMPOSE, markRunning(), realProduct(), statusOf(), unpaidInvoice(), websiteProduct(), EntitlementService (+3 more)

### Community 124 - "helmet"
Cohesion: 0.19
Nodes (18): containersOutcome, ContainersState, deploymentOutcome, DokployCompose, DokployUnreachableError, isInStage(), isRecord(), isTesting() (+10 more)

### Community 125 - "migrateVariants.ts"
Cohesion: 0.18
Nodes (16): checkDockerCompose(), checkEnvFile(), closest(), closingBrace(), ComposeIssue, ComposeIssueSeverity, editDistance(), Entry (+8 more)

### Community 126 - "payment.scheduler.ts"
Cohesion: 0.14
Nodes (23): REGION_LABELS, UserPatch, EndChoice, Mode, Scheduled, Stopping, UserProductsForm(), websiteName() (+15 more)

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 129 - "ticket.dto.ts"
Cohesion: 0.09
Nodes (31): CloseTicketOutDto, TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketSummaryOutDto, TICKET_STATUSES, TicketInterface, TicketStatus (+23 more)

### Community 131 - "entitlement.service.ts"
Cohesion: 0.16
Nodes (22): saveDemoFile(), ProductTemplateDemo, cleanPath(), DemoFileKind, isAssetPath(), kindOf(), linksIn(), moveBelow() (+14 more)

### Community 132 - "Instatic website"
Cohesion: 0.33
Nodes (5): Before the first sale, Data, Instatic website, Several websites per customer, What a deploy does

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

### Community 135 - ".updateContact"
Cohesion: 0.27
Nodes (4): NotificationModel, before(), NotificationService, toNotificationOutDto()

### Community 136 - "$productId.tsx"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 137 - "callback.tsx"
Cohesion: 0.33
Nodes (4): A, b, t0, w

### Community 138 - "pricing.tsx"
Cohesion: 0.12
Nodes (13): PricingGrid(), absoluteUrl(), jsonLd(), languageAlternates(), seo(), Route, Route, Route (+5 more)

### Community 139 - "ticket.close.test.ts"
Cohesion: 0.15
Nodes (9): router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply, Sent (+1 more)

### Community 140 - "auto-renewals.tsx"
Cohesion: 0.47
Nodes (5): imports, layout, loops(), read(), safe()

### Community 141 - "@tanstack/react-router-devtools"
Cohesion: 0.70
Nodes (4): asRecord(), block(), line(), parseContactDetails()

### Community 144 - "deploymentFolders.ts"
Cohesion: 0.20
Nodes (18): customerFolders, hostPaths(), interpolate(), isInside(), isRecord(), isUnderDataRoot(), mountSources(), mountVariables() (+10 more)

### Community 145 - "template.ts"
Cohesion: 0.24
Nodes (7): AutoRenewalController, autoRenewalController, router, autoRenewalsOf(), listAllAutoRenewals(), myAutoRenewals(), toAutoRenewalOuts()

### Community 147 - "autoRenewal.service.test.ts"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 148 - "autoRenewal.rules.ts"
Cohesion: 0.16
Nodes (8): signedImageUrl(), CLOSE_PLAIN, makeUser(), quietDeps, TICKET_ERROR_CODES, signature(), signLink(), verifyLink()

### Community 149 - "savedCard.ts"
Cohesion: 0.10
Nodes (19): Footer(), footerColumns(), FooterLink, NotFound(), TemplateDemo(), bootstrapBranding(), Branding, BrandingContext (+11 more)

### Community 150 - "normalizeImage"
Cohesion: 0.23
Nodes (11): AutoRenewalModel, daysLeft(), defaultDeps, formatDate(), ReminderDeps, reminderText(), remindExpiring(), renewsText() (+3 more)

### Community 151 - "route.tsx"
Cohesion: 0.25
Nodes (3): ExchangeRates, FetchLike, usdCentsToIdr()

### Community 152 - "websiteTemplate.service.ts"
Cohesion: 0.28
Nodes (3): InstagramMark(), MarkProps, WhatsAppMark()

### Community 155 - "broadcast.test.ts"
Cohesion: 0.25
Nodes (5): ResetPasswordForm(), decodeResetToken(), ResetTokenPayload, ResetPasswordSearch, Route

### Community 156 - "callback.tsx"
Cohesion: 0.29
Nodes (6): cloudflare, Fallback, LookupCallback, lookupVia(), publicLookup, Resolve4

### Community 157 - "pdfkit"
Cohesion: 0.22
Nodes (5): InstaticRefusal, Call, quick, RESULT, TOKEN

### Community 158 - "PanelTour.tsx"
Cohesion: 0.38
Nodes (4): ChangeAppLogoInput, ALLOWED_FORMATS, NormalizedImage, normalizeImage()

### Community 159 - "WebsitePluginSync"
Cohesion: 0.48
Nodes (3): messageOf(), WebsitePluginSync, site()

### Community 160 - "logger.ts"
Cohesion: 0.07
Nodes (38): bootstrap(), createApp(), format(), location(), logger, credentialRateLimit, deploymentRateLimit, otpRateLimit (+30 more)

### Community 161 - "new.tsx"
Cohesion: 0.19
Nodes (9): env, HASH, mailer, googleOAuth, GoogleProfile, ISSUERS, readIdToken(), AccessTokenPayload (+1 more)

### Community 162 - "normalizeImage"
Cohesion: 0.18
Nodes (8): burger, details, head, now, open, picture, shop, week

### Community 163 - "ticketImage.ts"
Cohesion: 0.14
Nodes (28): template(), deployed(), finished(), original, own(), stub(), template(), turnedOn() (+20 more)

### Community 165 - "exchangeRate.ts"
Cohesion: 0.09
Nodes (15): TemplateGalleryOutDto, DeploymentBusyError, DeploymentLimitError, ChargeFailedError, imagesOf(), ProductNotFoundError, WebsiteHostingTakenError, AlreadyOwnedError (+7 more)

### Community 166 - "callback.tsx"
Cohesion: 0.21
Nodes (11): isAuth(), isSupport(), supportOrigin(), trackSupportOrigin(), getRouter(), Register, @tanstack/react-router, Route (+3 more)

### Community 168 - "index.tsx"
Cohesion: 0.23
Nodes (9): connectDatabase(), main(), STYLES, Change, changes, main(), missing, collections (+1 more)

### Community 170 - "autoRenewal.rules.ts"
Cohesion: 0.30
Nodes (4): siteOf(), WebsitePluginController, zipOf(), parsePluginKey()

### Community 171 - "broadcast.test.ts"
Cohesion: 0.35
Nodes (8): now, user(), length(), line(), objectId(), paragraphs(), parseBroadcastAudience(), parseSendBroadcastInDto()

### Community 174 - "autoRenewal.service.test.ts"
Cohesion: 0.21
Nodes (11): AutoRenewalRecord, LastRenewal, activeOne(), inDays(), now, paidCheckout(), PAY, setup() (+3 more)

### Community 179 - "notification.test.ts"
Cohesion: 0.18
Nodes (6): router, makeUser(), SseEvent, TestUser, signAccessToken(), NotificationInputError

### Community 180 - "scenes.js"
Cohesion: 0.18
Nodes (7): BUKET, layers, scenes, spike, stem(), TIE, VIEW

### Community 181 - "redirect.ts"
Cohesion: 0.27
Nodes (5): AuthSearch, safeRedirect(), validateAuthSearch(), Route, Route

### Community 182 - "customApp.ts"
Cohesion: 0.24
Nodes (8): FinalCta(), HeavyLifting(), items(), ServicesOverview(), wantsHome(), DEFAULT_KEYWORDS, HomePage(), Route

### Community 183 - "yaml"
Cohesion: 0.31
Nodes (8): BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES, BROADCAST_STATUSES, BroadcastAudience, BroadcastAudienceType, BroadcastInterface, audienceSchema, broadcastSchema

### Community 184 - "TemplateDemoService"
Cohesion: 0.28
Nodes (3): FRAME_ANCESTORS, router, TemplateDemoService

### Community 185 - "product.templates.test.ts"
Cohesion: 0.25
Nodes (4): BODY, create(), SITE, RenderedFile

### Community 186 - "ticket.summary.ts"
Cohesion: 0.43
Nodes (6): buildSummaryPrompt(), chars(), cut(), redact(), sanitizeSummary(), SummaryInput

### Community 187 - ".post"
Cohesion: 0.48
Nodes (4): open(), publish(), refused(), Session

### Community 188 - "websitePluginState.model.ts"
Cohesion: 0.47
Nodes (4): WebsitePluginStateInterface, WebsitePluginStateItem, itemSchema, websitePluginStateSchema

### Community 189 - "callback.tsx"
Cohesion: 0.33
Nodes (3): GoogleCallback(), GoogleCallbackSearch, Route

### Community 190 - "ticketImage.ts"
Cohesion: 0.50
Nodes (4): Format, processTicketImage(), sniffImage(), TicketImageError

## Knowledge Gaps
- **1875 isolated node(s):** `api.sh script`, `head`, `burger`, `calm`, `shop` (+1870 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `DeploymentPanel()` connect `purchase.service.ts` to `index.ts`, `brandingContext.tsx`, `apiKeyValidation.ts`, `auth.route.ts`, `index.tsx`, `AuthController`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `cn()` connect `auth.route.ts` to `mcp.service.ts`, `parseApiKeyId`, `RolesAdminForm.tsx`, `brandingContext.tsx`, `react`, `.sendOtp`, `react-dom`, `apiKeyValidation.ts`, `widget.dto.ts`, `app-config.tsx`, `ListPagination.tsx`, `AuthController`, `UserError`, `savedCard.ts`, `helmet`, `purchase.service.ts`, `deployment.controller.ts`, `payment.scheduler.ts`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Why does `apiFetch()` connect `AuthController` to `mcp.service.ts`, `parseApiKeyId`, `RolesAdminForm.tsx`, `brandingContext.tsx`, `.sendOtp`, `react-dom`, `pricing.tsx`, `widget.dto.ts`, `app-config.tsx`, `ListPagination.tsx`, `auth.route.ts`, `savedCard.ts`, `helmet`, `purchase.service.ts`, `deployment.controller.ts`, `payment.scheduler.ts`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **What connects `api.sh script`, `head`, `burger` to the rest of the system?**
  _1875 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07729468599033816 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.10077519379844961 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06431372549019608 - nodes in this community are weakly interconnected._