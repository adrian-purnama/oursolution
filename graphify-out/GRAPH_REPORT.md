# Graph Report - fedier  (2026-12-23)

## Corpus Check
- 590 files · ~729,347 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 5185 nodes · 13350 edges · 176 communities (150 shown, 26 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 144 edges (avg confidence: 0.64)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1d22a499`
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
- index.tsx
- $productId.tsx
- index.tsx
- CREDITS.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 186 edges
2. `ok()` - 147 edges
3. `fail()` - 145 edges
4. `apiFetch()` - 108 edges
5. `ProductModel` - 85 edges
6. `DeploymentService` - 84 edges
7. `Button()` - 83 edges
8. `UserModel` - 77 edges
9. `parseRouteId()` - 64 edges
10. `DeploymentModel` - 60 edges

## Surprising Connections (you probably didn't know these)
- `TemplateEditorForm()` --indirect_call--> `checked()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → backend/src/modules/customApp/customApp.service.test.ts
- `DeploymentPanel()` --indirect_call--> `host()`  [INFERRED]
  frontend/src/components/forms/deployment/DeploymentPanel.tsx → backend/src/modules/product/product.variants.test.ts
- `ProductEditorForm()` --indirect_call--> `at()`  [INFERRED]
  frontend/src/components/forms/admin/ProductEditorForm.tsx → backend/src/modules/userProduct/userProduct.planner.test.ts
- `useWizardSite()` --indirect_call--> `site()`  [INFERRED]
  frontend/src/components/forms/website/WebsiteWizard.tsx → backend/src/modules/websiteTemplate/websitePayment.test.ts
- `dropUnusedMedia()` --indirect_call--> `stem()`  [INFERRED]
  backend/src/utils/siteBundle.ts → templates/florist-elegan/render/scenes.js

## Import Cycles
- None detected.

## Communities (176 total, 26 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.04
Nodes (81): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), DokployProjectCombobox(), Cover(), StatePill(), REGION_LABELS (+73 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.08
Nodes (19): clampQuantity(), maxQuantity(), totalAmount(), BillingProfiles, CheckoutError, PaymentRecord, basket, ONE (+11 more)

### Community 2 - "utils.ts"
Cohesion: 0.10
Nodes (17): FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransNotification, MidtransProvider, midtransStatus(), savedCardOf() (+9 more)

### Community 3 - "index.ts"
Cohesion: 0.08
Nodes (43): DeploymentVariable, isCustomerSet(), isSetOnce(), applyOverrides(), BUILT_IN_VARIABLES, BuiltInVariable, checkDeployment(), DeploymentCheckResult (+35 more)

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
Nodes (74): getRouter(), Register, @tanstack/react-router, GoogleCallbackSearch, Route, Route, Route, Route (+66 more)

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
Cohesion: 0.11
Nodes (26): GalleryCard(), NO_CATEGORIES, priceText(), State, TemplateCard(), TemplateGallery(), Command(), CommandEmpty() (+18 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.04
Nodes (97): AdminRenewalList(), AutoRenewalsAdminForm(), detailLine(), FILTERS, State, State, UserAutoRenewalsForm(), AutoRenewalsForm() (+89 more)

### Community 14 - "package.json"
Cohesion: 0.05
Nodes (55): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, SubscriptionRenewalOutDto, AUTO_RENEWAL_FAILURE_KINDS (+47 more)

### Community 15 - "index.tsx"
Cohesion: 0.06
Nodes (18): AdminController, AppConfigController, AutoRenewalController, BroadcastController, CustomAppController, NotificationController, regionForRequest(), ProductController (+10 more)

### Community 16 - "index.tsx"
Cohesion: 0.18
Nodes (10): GrantPurchaseInDto, PurchaseOutDto, PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, PurchaseModel, purchaseSchema, toProductSummary() (+2 more)

### Community 17 - "route.tsx"
Cohesion: 0.17
Nodes (24): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+16 more)

### Community 18 - "scan.ts"
Cohesion: 0.18
Nodes (8): TicketOutDto, TicketPageOutDto, TicketModel, TicketMessageModel, messageOf(), notFound(), remaining(), TicketService

### Community 19 - "index.ts"
Cohesion: 0.08
Nodes (35): deletePublicFile(), publicFileUrl(), AdminProductOutDto, CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingProductOutDto, PricingVariantOutDto (+27 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.21
Nodes (16): fail(), ok(), TicketController, ticketIdOf(), validate(), ValidationError, cleanBody(), cleanSubject() (+8 more)

### Community 21 - "TopicModel"
Cohesion: 0.11
Nodes (19): DeploymentOutDto, SetWebsiteTemplateOutDto, DeploymentInterface, DeploymentChangeModel, UserModel, DeploymentDoc, isDuplicateKeyError(), newTemplateChoice() (+11 more)

### Community 22 - "new.tsx"
Cohesion: 0.18
Nodes (17): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserRole, AppConfigPayload, AdminService (+9 more)

### Community 23 - "login.tsx"
Cohesion: 0.20
Nodes (8): deletePluginFile(), PluginCheckOutDto, PluginManifestDto, WebsitePluginOutDto, WebsitePluginModel, WebsitePluginStateModel, itemsOf(), WebsitePluginService

### Community 24 - "widget.service.ts"
Cohesion: 0.15
Nodes (12): AssignProductDto, UserPlanOutDto, UserProductPeriodModel, paidPeriod(), VariantHost, AppendPlan, liveFilter(), originFields() (+4 more)

### Community 25 - "register.tsx"
Cohesion: 0.09
Nodes (28): AudienceType, BroadcastComposeForm(), chipClass(), Counter(), Preview, ProductMatch, UserBillingRegionForm(), UserPurchasesForm() (+20 more)

### Community 26 - "Spline 3D"
Cohesion: 0.30
Nodes (6): brand(), color, escapeHtml(), layout(), logo, MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.04
Nodes (98): BULK_ICONS, BULK_RULES, BulkDeploymentActions(), bulkKey(), BulkResult(), BulkTarget, MAIN_ACTIONS, MORE_ACTIONS (+90 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.07
Nodes (44): CreateRedeemCodesDialog(), StateBadge(), TourReplay(), PluginSettingsDialog(), PasswordSection(), SetupChecklist(), SiteStatus, TABS (+36 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.09
Nodes (22): 1. Shared base: catalog and install, 2. Analytics, 3. Translation, 4. Web store, 5. Spam protection, Decisions needed, First milestone, Google Analytics: second (+14 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.10
Nodes (15): DeploymentModel, DeploymentRunModel, ProductModel, DeploymentService, instaticSiteOf(), messageOf(), OutsideStageError, RunDoc (+7 more)

### Community 33 - "auth.service.test.ts"
Cohesion: 0.09
Nodes (57): DEPLOYMENT_TYPES, DeploymentCommand, DeploymentDomain, DeploymentType, NOTICE_TONES, NoticeTone, PRODUCT_KINDS, ProductTemplateFile (+49 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.07
Nodes (44): badgeText(), NotificationMenu(), UnreadDot(), AccountMenu(), DashboardMenu(), ServicesMenu(), LanguageButtons(), LanguageMenu() (+36 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.13
Nodes (4): lineAmount(), mergeDuplicateItems(), PaymentService, PaymentStore

### Community 36 - "route.tsx"
Cohesion: 0.09
Nodes (25): BODY, create(), SITE, checkout(), closed, items(), original, own() (+17 more)

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.05
Nodes (77): BroadcastsAdminForm(), State, PaymentsAdminForm(), State, ProductsAdminForm(), RedeemCodesAdminForm(), State, STATUS_CLASS (+69 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.23
Nodes (13): ProductDeployment, ProductVariant, baseVariantName(), fitVariants(), hasVariants(), lineName(), removedVariantIds(), sameSources() (+5 more)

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
Cohesion: 0.08
Nodes (32): AdminInvoiceInDto, AdminInvoiceLineInDto, AdminPaymentListOutDto, BillingRegionInDto, BillingRegionOutDto, CheckoutInDto, CheckoutOutDto, CheckoutQuoteInDto (+24 more)

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcrypt, cors, express, express-rate-limit, jsonwebtoken, mongoose, multer (+17 more)

### Community 47 - "useAuth"
Cohesion: 0.11
Nodes (34): ACTION_LABELS, ActualContainers, allowedActions(), bulkPlan(), BUSY_STATES, commandBlocker(), DomainCheck, domainIssue() (+26 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 49 - "auth.route.ts"
Cohesion: 0.11
Nodes (27): CustomAppsAdminForm(), paidText(), CustomAppCard(), CustomAppPanel(), quietLine(), ResourceCard(), AppMark(), CustomAppPending() (+19 more)

### Community 50 - "$userId.tsx"
Cohesion: 0.14
Nodes (28): ProductSummaryDto, PeriodEndSpec, ProductPeriodOutDto, UserProductRowOutDto, dailyPriceIdr(), variantIdOf(), activePeriod(), assertDeletable() (+20 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.09
Nodes (32): SetWebsiteTemplateInDto, ProductImageOutDto, CreateTemplateCategoryDto, GalleryTemplateOutDto, TemplateCategoryOutDto, TemplateGalleryOutDto, UpdateTemplateCategoryDto, TEMPLATE_TARGETS (+24 more)

### Community 53 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/jsonwebtoken (+17 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.11
Nodes (12): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmClient, LlmError, LlmErrorCode, LlmMessage, LlmRole (+4 more)

### Community 55 - "index.tsx"
Cohesion: 0.26
Nodes (7): SitePluginDto, InstaticSite, follow(), installOn(), isFinal(), PluginDoc, removeFrom()

### Community 56 - "$productId.tsx"
Cohesion: 0.13
Nodes (24): CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto, REDEEM_ACTIVATIONS (+16 more)

### Community 57 - "helmet"
Cohesion: 0.14
Nodes (18): BasketInterface, BasketItem, basketItemSchema, basketSchema, CHECKOUT_PLACEMENTS, PAYMENT_CURRENCIES, PAYMENT_ITEM_KINDS, PAYMENT_SOURCES (+10 more)

### Community 58 - "mongoose"
Cohesion: 0.09
Nodes (23): PluginSettingValue, ACCOUNT_STATES, Content, DEFAULT_RETRY, InstaticAccountState, InstaticBootstrapResult, InstaticCustomerState, InstaticCustomerStatus (+15 more)

### Community 60 - ".toOut"
Cohesion: 0.05
Nodes (56): AdminCustomAppOutDto, AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppOutDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto (+48 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.05
Nodes (73): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+65 more)

### Community 62 - "deployment.model.ts"
Cohesion: 0.20
Nodes (17): PluginSettingFieldDto, SitePluginItemOutDto, SitePluginsOutDto, UpdatePluginInDto, UploadPluginInDto, endRecordAt(), find(), readZipEntry() (+9 more)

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
Cohesion: 0.14
Nodes (5): BasketController, productIdParam(), UserProductController, parseSlot(), parseParam()

### Community 67 - "appConfig.controller.ts"
Cohesion: 0.19
Nodes (32): C, A, b, s(), t0, w, along(), ball() (+24 more)

### Community 68 - "route.tsx"
Cohesion: 0.45
Nodes (8): PluginSettingsDto, isRecord(), toChangedPlugin(), toField(), toPluginSettings(), toSitePlugin(), toSitePlugins(), unexpected()

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.20
Nodes (19): findPublicFile(), openPublicDownload(), buildInvoicePdf(), formatDate(), formatDateTime(), InvoicePdfInput, statusBadge(), formatIdr() (+11 more)

### Community 70 - "lucide-react"
Cohesion: 0.25
Nodes (12): DeploymentVariantOutDto, BasketLinePatchInDto, CheckoutItemInDto, CheckoutLineOutDto, CheckoutQuoteOutDto, BasketModel, CheckoutPlacement, VariantApplyMode (+4 more)

### Community 71 - "react"
Cohesion: 0.10
Nodes (24): CareBand(), OfferingActions(), OfferingDetail(), OfferingLink(), G, PRODUCTS, ServiceAction(), ServiceCard() (+16 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.17
Nodes (8): LegalPage(), LegalSection, SECTIONS_EN, SECTIONS_ID, SECTIONS_EN, SECTIONS_ID, Route, Route

### Community 74 - "react-hot-toast"
Cohesion: 0.03
Nodes (43): LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL, isWebsiteTab(), WebsiteTab, Route (+35 more)

### Community 75 - "tailwindcss"
Cohesion: 0.07
Nodes (26): ApiResponseDto, requireAdmin(), run(), uploadSingleFile(), uploadSingleImage(), adminController, autoRenewalController, broadcastController (+18 more)

### Community 76 - "register.tsx"
Cohesion: 0.08
Nodes (27): authenticateByToken(), AuthError, credentialRateLimit, deploymentRateLimit, otpRateLimit, redeemRateLimit, readBearer(), requireAuth() (+19 more)

### Community 77 - "env.ts"
Cohesion: 0.09
Nodes (22): connectDatabase(), cloudflareTunnelId(), dokployStage, dokployUrl(), env, isDevelopmentBuild(), isLocalHost(), jwtSecret() (+14 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.60
Nodes (4): answered(), answers(), sleep(), waitUntilAnswering()

### Community 79 - "deployments.tsx"
Cohesion: 0.11
Nodes (28): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES (+20 more)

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
Cohesion: 0.19
Nodes (13): DeploymentMonitor, DeploymentOverrides, DeploymentTemplate, DeploymentValue, DokployLink, PushedFingerprint, deploymentSchema, dokploySchema (+5 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 85 - "UserError"
Cohesion: 0.08
Nodes (37): after(), at(), Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame(), CORNERS (+29 more)

### Community 87 - "index.tsx"
Cohesion: 0.22
Nodes (9): browser, code, here, [out, ...names], profile, run(), send(), wait (+1 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.12
Nodes (16): [dir, out, ...pairs], end, entries, head(), index, list, local(), media (+8 more)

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

### Community 97 - ".sendOtp"
Cohesion: 0.20
Nodes (18): length(), line(), objectId(), paragraphs(), parseBroadcastAudience(), parseSendBroadcastInDto(), cleanNotificationBody(), cleanNotificationTitle() (+10 more)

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
Cohesion: 0.12
Nodes (10): parseRegion(), PaymentController, regionOut(), sendPdf(), withUser(), listAllPayments(), listPayments(), pagePayments() (+2 more)

### Community 104 - "NotificationService"
Cohesion: 0.07
Nodes (29): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationInDto, SendNotificationResult, UnreadCountOutDto (+21 more)

### Community 105 - ".sendOtp"
Cohesion: 0.29
Nodes (6): ContactDetailsView(), Row, rowsOf(), ContactDetails, EMPTY_CONTACT, Route

### Community 106 - ".updateContact"
Cohesion: 0.12
Nodes (14): age, burger, calm, child, clinic, cut, details, head (+6 more)

### Community 107 - "deploymentCommand.ts"
Cohesion: 0.38
Nodes (4): commandComposeFile(), literal(), SCRIPT, CommandService

### Community 108 - "payment.ts"
Cohesion: 0.35
Nodes (15): asRecord(), parseAdminInvoiceInDto(), parseApplyVariant(), parseBasketAddInDto(), parseBasketLinePatchInDto(), parseCheckoutInDto(), parseCheckoutQuoteInDto(), parseInvoiceLine() (+7 more)

### Community 109 - "n8n hosting product"
Cohesion: 0.33
Nodes (5): Data and deletion, Deployment, Limits per customer, n8n hosting product, Variables

### Community 110 - "ListPagination.tsx"
Cohesion: 0.07
Nodes (65): CreateInvoiceDialog(), InvoiceLineEditor(), Line, lineTotal(), maxQuantity(), toWhole(), EndChoice, CustomAppDialog() (+57 more)

### Community 111 - "HeroSection.tsx"
Cohesion: 0.12
Nodes (16): uploadPluginFile(), WebsitePluginInterface, websitePluginSchema, DeploymentView, isOlder(), numbersOf(), PluginDoc, samePermissions() (+8 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.08
Nodes (41): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOverridesOutDto (+33 more)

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
Cohesion: 0.24
Nodes (4): AuthController, googleCode(), normalizeEmail(), refuse()

### Community 122 - "deployment.controller.ts"
Cohesion: 0.26
Nodes (4): DeploymentController, productIdOf(), slotOfRequest(), target()

### Community 123 - "broadcast.test.ts"
Cohesion: 0.18
Nodes (9): PaymentModel, COMPOSE, markRunning(), statusOf(), unpaidInvoice(), websiteProduct(), EntitlementService, statusOf() (+1 more)

### Community 125 - "migrateVariants.ts"
Cohesion: 0.25
Nodes (15): builtInsFor(), effectiveOf(), filledValuesOf(), overridesOf(), resetFoldersOf(), toRunOut(), updateOf(), valuesOf() (+7 more)

### Community 126 - "payment.scheduler.ts"
Cohesion: 0.11
Nodes (10): BroadcastError, DeploymentBusyError, DeploymentLimitError, NotificationNotFoundError, ChargeFailedError, ProductNotFoundError, WebsiteHostingTakenError, AlreadyOwnedError (+2 more)

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 129 - "ticket.dto.ts"
Cohesion: 0.17
Nodes (17): CloseTicketOutDto, TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketSummaryOutDto, TICKET_STATUSES, TicketInterface, TicketStatus (+9 more)

### Community 131 - "entitlement.service.ts"
Cohesion: 0.11
Nodes (27): ProductTemplateDemo, cleanPath(), DemoFileKind, isAssetPath(), kindOf(), linksIn(), moveBelow(), inTurn() (+19 more)

### Community 132 - "Instatic website"
Cohesion: 0.33
Nodes (5): Before the first sale, Data, Instatic website, Several websites per customer, What a deploy does

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

### Community 135 - ".updateContact"
Cohesion: 0.21
Nodes (13): ProductsPlansForm(), chartWindow(), describePeriod(), joins(), percent(), PlanGantt(), Range, rowStatus() (+5 more)

### Community 136 - "$productId.tsx"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 137 - "callback.tsx"
Cohesion: 0.33
Nodes (4): A, b, t0, w

### Community 138 - "pricing.tsx"
Cohesion: 0.09
Nodes (17): PricingGrid(), ServicesPage(), TemplateDemoInfo, absoluteUrl(), languageAlternates(), seo(), Route, Route (+9 more)

### Community 139 - "ticket.close.test.ts"
Cohesion: 0.14
Nodes (14): router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply, Sent (+6 more)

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
Cohesion: 0.25
Nodes (6): BILLING_REGIONS, UserInterface, userSchema, FakeUser, Express, Request

### Community 147 - "autoRenewal.service.test.ts"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 148 - "autoRenewal.rules.ts"
Cohesion: 0.07
Nodes (27): NotificationMailer, SendNotificationOptions, alreadyClosed(), imagePath(), IncomingImage, isUnread(), MessageDoc, Photo (+19 more)

### Community 149 - "savedCard.ts"
Cohesion: 0.08
Nodes (26): api.sh script, Footer(), footerColumns(), FooterLink, FinalCta(), HeavyLifting(), items(), ServicesOverview() (+18 more)

### Community 150 - "normalizeImage"
Cohesion: 0.21
Nodes (11): daysLeft(), defaultDeps, formatDate(), ReminderDeps, reminderText(), remindExpiring(), renewsText(), startExpiryReminderSweep() (+3 more)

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
Cohesion: 0.25
Nodes (7): cloudflare, Fallback, LookupCallback, lookupVia(), publicFetch(), publicLookup, Resolve4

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
Cohesion: 0.08
Nodes (33): bootstrap(), createApp(), format(), location(), CounterInterface, CounterModel, counterSchema, nextSequence() (+25 more)

### Community 161 - "new.tsx"
Cohesion: 0.22
Nodes (6): HASH, mailer, googleOAuth, GoogleProfile, ISSUERS, readIdToken()

### Community 162 - "normalizeImage"
Cohesion: 0.18
Nodes (8): burger, details, head, now, open, picture, shop, week

### Community 163 - "ticketImage.ts"
Cohesion: 0.13
Nodes (22): draftEntries(), dropUnusedMedia(), hiddenFromSearch(), Json, liveVersions(), manifestEntry(), readDirectory(), readManifest() (+14 more)

### Community 165 - "exchangeRate.ts"
Cohesion: 0.47
Nodes (4): WebsitePluginStateInterface, WebsitePluginStateItem, itemSchema, websitePluginStateSchema

### Community 166 - "callback.tsx"
Cohesion: 0.33
Nodes (4): isWebsiteStep(), WebsiteStep, Route, WebsiteWizardSearch

## Knowledge Gaps
- **1872 isolated node(s):** `api.sh script`, `head`, `burger`, `calm`, `shop` (+1867 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `DeploymentPanel()` connect `purchase.service.ts` to `mcp.service.ts`, `brandingContext.tsx`, `apiKeyValidation.ts`, `migrateVariants.ts`, `index.tsx`, `AuthController`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Why does `cn()` connect `mcp.service.ts` to `RolesAdminForm.tsx`, `brandingContext.tsx`, `.updateContact`, `react`, `apiKeyValidation.ts`, `widget.dto.ts`, `app-config.tsx`, `ListPagination.tsx`, `auth.route.ts`, `AuthController`, `UserError`, `savedCard.ts`, `register.tsx`, `purchase.service.ts`, `deployment.controller.ts`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Why does `apiFetch()` connect `AuthController` to `mcp.service.ts`, `RolesAdminForm.tsx`, `brandingContext.tsx`, `.updateContact`, `.sendOtp`, `pricing.tsx`, `widget.dto.ts`, `app-config.tsx`, `ListPagination.tsx`, `auth.route.ts`, `savedCard.ts`, `register.tsx`, `purchase.service.ts`, `deployment.controller.ts`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **What connects `api.sh script`, `head`, `burger` to the rest of the system?**
  _1872 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.042702251876563804 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.07881773399014778 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10227272727272728 - nodes in this community are weakly interconnected._