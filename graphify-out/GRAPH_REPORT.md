# Graph Report - fedier  (2026-12-24)

## Corpus Check
- 615 files · ~888,787 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 5261 nodes · 13574 edges · 185 communities (156 shown, 29 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 172 edges (avg confidence: 0.66)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `265c6019`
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
- UserError
- index.tsx
- deploymentFolders.ts
- template.ts
- autoRenewal.service.ts
- autoRenewal.service.test.ts
- autoRenewal.rules.ts
- savedCard.ts
- UserError
- route.tsx
- websiteTemplate.service.ts
- AGENTS.md
- product.controller.ts
- callback.tsx
- userProduct.service.ts
- customApp.controller.ts
- WebsitePluginSync
- logger.ts
- product.variants.ts
- normalizeImage
- ticketImage.ts
- yaml
- app.js
- callback.tsx
- pricing.tsx
- index.tsx
- app-config.tsx
- autoRenewal.rules.ts
- instaticSite.test.ts
- index.tsx
- new.tsx
- $productId.tsx
- index.tsx
- CREDITS.md
- run.mjs
- scenes.js
- normalizeImage
- UserInterface
- remark-breaks
- helmet

## God Nodes (most connected - your core abstractions)
1. `cn()` - 193 edges
2. `ok()` - 148 edges
3. `fail()` - 146 edges
4. `apiFetch()` - 108 edges
5. `Button()` - 87 edges
6. `ProductModel` - 85 edges
7. `DeploymentService` - 84 edges
8. `UserModel` - 77 edges
9. `DeploymentModel` - 64 edges
10. `parseRouteId()` - 64 edges

## Surprising Connections (you probably didn't know these)
- `ZipField()` --indirect_call--> `files()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → .claude/skills/create-template/scripts/pack.mjs
- `dropUnusedMedia()` --indirect_call--> `stem()`  [INFERRED]
  backend/src/utils/siteBundle.ts → templates/florist-elegan/render/scenes.js
- `toAutoRenewalOuts()` --indirect_call--> `p()`  [INFERRED]
  backend/src/modules/autoRenewal/autoRenewal.service.ts → sites/kelas-nota/render/sampul.mjs
- `TemplateEditorForm()` --indirect_call--> `checked()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → backend/src/modules/customApp/customApp.service.test.ts
- `halamanKelas()` --indirect_call--> `seed()`  [INFERRED]
  sites/motion-format/app.js → backend/src/modules/notification/notification.test.ts

## Import Cycles
- None detected.

## Communities (185 total, 29 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.05
Nodes (53): UserDetailForm(), UserPatch, UserProductsForm(), websiteName(), UserPurchasesForm(), GoogleButton(), GoogleCallback(), LoginForm() (+45 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.07
Nodes (46): ACTION_LABELS, ActualContainers, allowedActions(), bulkPlan(), BUSY_STATES, commandBlocker(), DomainCheck, domainIssue() (+38 more)

### Community 2 - "utils.ts"
Cohesion: 0.07
Nodes (29): FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransProvider, midtransStatus(), savedCardOf(), SNAP_METHODS (+21 more)

### Community 3 - "index.ts"
Cohesion: 0.12
Nodes (36): DeploymentChangeModel, isCustomerSet(), isSetOnce(), builtInsFor(), DeploymentDoc, effectiveOf(), filledValuesOf(), overridesOf() (+28 more)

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
Nodes (73): isWebsiteTab(), WebsiteTab, GoogleCallbackSearch, Route, Route, Route, DISALLOW, Route (+65 more)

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
Cohesion: 0.13
Nodes (22): ContactDetailsForm(), GROUP_CLASSES, PhoneInput(), Command(), CommandEmpty(), CommandGroup(), CommandInput(), CommandItem() (+14 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.04
Nodes (97): AdminRenewalList(), AutoRenewalsAdminForm(), detailLine(), FILTERS, State, State, PaymentsAdminForm(), State (+89 more)

### Community 14 - "package.json"
Cohesion: 0.08
Nodes (36): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, SubscriptionRenewalOutDto, AUTO_RENEWAL_FAILURE_KINDS (+28 more)

### Community 15 - "index.tsx"
Cohesion: 0.09
Nodes (12): AdminController, BroadcastController, CustomAppController, NotificationController, regionForRequest(), ProductController, PurchaseController, RedeemCodeController (+4 more)

### Community 16 - "index.tsx"
Cohesion: 0.11
Nodes (20): BillingRegionInDto, BillingRegionOutDto, CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingProductOutDto, PricingVariantOutDto, ProductTemplateDemoOutDto (+12 more)

### Community 17 - "route.tsx"
Cohesion: 0.14
Nodes (9): api.sh script, LegalPage(), LegalSection, SECTIONS_EN, SECTIONS_ID, SECTIONS_EN, SECTIONS_ID, Route (+1 more)

### Community 18 - "scan.ts"
Cohesion: 0.15
Nodes (12): CloseTicketOutDto, TicketOutDto, TicketPageOutDto, TicketModel, alreadyClosed(), isUnread(), messageOf(), notFound() (+4 more)

### Community 19 - "index.ts"
Cohesion: 0.10
Nodes (24): publicFileUrl(), deleteTemplateFile(), AdminProductOutDto, ProductOutDto, assertTemplateReady(), coverUrl(), deploymentListsOf(), imagesOf() (+16 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.37
Nodes (5): fail(), ok(), TicketController, ticketIdOf(), validate()

### Community 21 - "TopicModel"
Cohesion: 0.18
Nodes (3): endedNotice(), AutoRenewalService, AutoRenewalStore

### Community 22 - "new.tsx"
Cohesion: 0.16
Nodes (18): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserRole, AppConfigPayload, AdminService (+10 more)

### Community 23 - "login.tsx"
Cohesion: 0.16
Nodes (9): PluginCheckOutDto, PluginManifestDto, SitePluginsOutDto, WebsitePluginOutDto, WebsitePluginModel, samePermissions(), siteError(), WebsitePluginService (+1 more)

### Community 24 - "widget.service.ts"
Cohesion: 0.14
Nodes (6): DeploymentService, messageOf(), RunDoc, VARIANT_MESSAGES, templateProblemFor(), host()

### Community 25 - "register.tsx"
Cohesion: 0.25
Nodes (6): bar, CONFIG, panggung, pesan, pop, suara

### Community 26 - "Spline 3D"
Cohesion: 0.30
Nodes (6): brand(), color, escapeHtml(), layout(), logo, MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.03
Nodes (110): ExtendLink(), BULK_ICONS, BULK_RULES, BulkDeploymentActions(), bulkKey(), BulkResult(), BulkTarget, MAIN_ACTIONS (+102 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.06
Nodes (55): CreateRedeemCodesDialog(), StateBadge(), PluginSettingsDialog(), GalleryCard(), NO_CATEGORIES, priceText(), State, TemplateCard() (+47 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.11
Nodes (16): 1. Form Alerts, 2. Booking, 3. Finish what is started, Later, if customers ask, Overview, Rules for every plugin, Still to decide, Website plugins: plan (+8 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.29
Nodes (6): cloudflare, Fallback, LookupCallback, lookupVia(), publicLookup, Resolve4

### Community 33 - "auth.service.test.ts"
Cohesion: 0.09
Nodes (59): DEPLOYMENT_TYPES, DeploymentCommand, DeploymentDomain, DeploymentType, DeploymentVariable, NOTICE_TONES, NoticeTone, PRODUCT_KINDS (+51 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.07
Nodes (46): badgeText(), NotificationMenu(), UnreadDot(), useUnreadTickets(), AccountMenu(), DashboardMenu(), Header(), ServicesMenu() (+38 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.08
Nodes (17): AdminInvoiceInDto, CheckoutInDto, CheckoutOutDto, PaymentOutDto, PaymentSource, PaymentStatus, UsdQuote, lineAmount() (+9 more)

### Community 36 - "route.tsx"
Cohesion: 0.10
Nodes (37): CustomAppsAdminForm(), paidText(), AutoRenewalsForm(), isPast(), priceLabel(), renewalKey(), renewalName(), slotSearch() (+29 more)

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.07
Nodes (48): BroadcastsAdminForm(), RedeemCodesAdminForm(), State, STATUS_CLASS, STATUS_LABEL, UserCell(), Filter, TicketsAdminForm() (+40 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.08
Nodes (43): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), BroadcastComposeForm(), chipClass(), Counter(), DokployProjectCombobox() (+35 more)

### Community 41 - "$productId.tsx"
Cohesion: 0.05
Nodes (37): Direction, Find the subject, Opening screen, Pictures, The rest of the page, Type, Words, Banned (+29 more)

### Community 42 - "route.tsx"
Cohesion: 0.16
Nodes (13): ServiceBeatOutDto, ServiceCheckState, isRecord(), Json, messageOf(), monitorPayload(), MonitorStatus, STATES (+5 more)

### Community 43 - "pricing.tsx"
Cohesion: 0.23
Nodes (9): daysLeft(), defaultDeps, formatDate(), ReminderDeps, reminderText(), renewsText(), NOW, period() (+1 more)

### Community 44 - "multer"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 45 - "@types/cors"
Cohesion: 0.09
Nodes (36): DeploymentVariantOutDto, AdminInvoiceLineInDto, AdminPaymentListOutDto, BasketLinePatchInDto, CheckoutItemInDto, CheckoutLineOutDto, CheckoutQuoteInDto, CheckoutSwitchOutDto (+28 more)

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, bcrypt, cors, express, express-rate-limit, jsonwebtoken, mongoose, multer (+17 more)

### Community 47 - "useAuth"
Cohesion: 0.14
Nodes (27): ProductSummaryDto, PeriodEndSpec, ProductPeriodOutDto, UserProductRowOutDto, dailyPriceIdr(), activePeriod(), assertDeletable(), assertFree() (+19 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 49 - "auth.route.ts"
Cohesion: 0.29
Nodes (6): ContactDetailsView(), Row, rowsOf(), ContactDetails, EMPTY_CONTACT, Route

### Community 50 - "$userId.tsx"
Cohesion: 0.16
Nodes (11): AssignProductDto, UserPlanOutDto, UserProductPeriodModel, pay(), AppendPlan, liveFilter(), originFields(), periodKey() (+3 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.12
Nodes (21): ProductImageOutDto, CreateTemplateCategoryDto, GalleryTemplateOutDto, TemplateCategoryOutDto, TemplateGalleryOutDto, UpdateTemplateCategoryDto, ProductInterface, TEMPLATE_CATEGORY_KINDS (+13 more)

### Community 53 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/jsonwebtoken (+17 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.11
Nodes (12): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmClient, LlmError, LlmErrorCode, LlmMessage, LlmRole (+4 more)

### Community 55 - "index.tsx"
Cohesion: 0.15
Nodes (15): readPluginFile(), WebsitePluginInterface, websitePluginSchema, WebsitePluginStateInterface, WebsitePluginStateItem, itemSchema, WebsitePluginStateModel, websitePluginStateSchema (+7 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.12
Nodes (25): CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto, REDEEM_ACTIVATIONS (+17 more)

### Community 57 - "helmet"
Cohesion: 0.14
Nodes (10): AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema, AppConfigService, answering() (+2 more)

### Community 58 - "mongoose"
Cohesion: 0.11
Nodes (23): ACCOUNT_STATES, Content, DEFAULT_RETRY, InstaticAccountState, InstaticBootstrapResult, InstaticCustomerState, InstaticCustomerStatus, InstaticInvitation (+15 more)

### Community 60 - ".toOut"
Cohesion: 0.05
Nodes (52): AdminCustomAppOutDto, AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppOutDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto (+44 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.04
Nodes (86): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+78 more)

### Community 62 - "deployment.model.ts"
Cohesion: 0.22
Nodes (3): SitePluginDto, InstaticSite, jsonContent()

### Community 63 - "package.json"
Cohesion: 0.22
Nodes (8): imports, name, pnpm, onlyBuiltDependencies, private, type, esbuild, lightningcss

### Community 64 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, check, dev, format, generate-routes, lint, preview (+1 more)

### Community 65 - "purchase.model.ts"
Cohesion: 0.40
Nodes (4): Development, Production, Template demos, What a demo cannot do

### Community 67 - "appConfig.controller.ts"
Cohesion: 0.07
Nodes (56): seed(), C, TABS, burger, contoh, isi(), kabar, KATA (+48 more)

### Community 68 - "route.tsx"
Cohesion: 0.23
Nodes (13): PluginSettingFieldDto, PluginSettingsDto, PluginSettingValue, SitePluginItemOutDto, UpdatePluginInDto, UploadPluginInDto, isRecord(), toChangedPlugin() (+5 more)

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.08
Nodes (36): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOverridesOutDto (+28 more)

### Community 70 - "lucide-react"
Cohesion: 0.60
Nodes (3): CheckoutQuoteOutDto, BasketModel, BasketService

### Community 71 - "react"
Cohesion: 0.07
Nodes (27): InstagramMark(), MarkProps, WhatsAppMark(), GoogleMark(), CareBand(), OfferingActions(), OfferingDetail(), OfferingLink() (+19 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.16
Nodes (26): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+18 more)

### Community 74 - "react-hot-toast"
Cohesion: 0.03
Nodes (44): jsonLd(), LinkTag, MetaTag, ORGANIZATION_LD, privatePage(), SeoInput, SITE_URL, WEBSITE_LD (+36 more)

### Community 75 - "tailwindcss"
Cohesion: 0.09
Nodes (23): uploadSingleFile(), uploadSingleImage(), adminController, autoRenewalController, broadcastController, customAppController, deploymentController, dokployController (+15 more)

### Community 76 - "register.tsx"
Cohesion: 0.10
Nodes (21): credentialRateLimit, deploymentRateLimit, otpRateLimit, redeemRateLimit, requireAuth(), requireUser, authController, router (+13 more)

### Community 77 - "env.ts"
Cohesion: 0.17
Nodes (10): cloudflareTunnelId(), dokployStage, dokployUrl(), isDevelopmentBuild(), isLocalHost(), jwtSecret(), mediaSigningSecret(), midtransNotificationUrl() (+2 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.60
Nodes (4): answered(), answers(), sleep(), waitUntilAnswering()

### Community 79 - "deployments.tsx"
Cohesion: 0.23
Nodes (13): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BroadcastProductMatch, BroadcastStatus (+5 more)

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
Nodes (15): DEPLOYMENT_STATES, DeploymentInterface, DeploymentMonitor, DeploymentOverrides, DeploymentTemplate, DeploymentValue, DokployLink, PushedFingerprint (+7 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 85 - "UserError"
Cohesion: 0.08
Nodes (37): after(), at(), Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame(), CORNERS (+29 more)

### Community 87 - "index.tsx"
Cohesion: 0.18
Nodes (9): browser, code, here, [out, ...names], profile, run(), send(), wait (+1 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.12
Nodes (17): [dir, out, ...pairs], end, entries, files(), head(), index, list, local() (+9 more)

### Community 89 - "router.tsx"
Cohesion: 0.12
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
Cohesion: 0.22
Nodes (4): AuthController, googleCode(), normalizeEmail(), refuse()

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
Cohesion: 0.14
Nodes (7): parseRegion(), PaymentController, regionOut(), sendPdf(), withUser(), listPayments(), parsePageQuery()

### Community 104 - "NotificationService"
Cohesion: 0.07
Nodes (36): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationInDto, SendNotificationResult, UnreadCountOutDto (+28 more)

### Community 105 - ".sendOtp"
Cohesion: 0.15
Nodes (16): BODY, create(), SITE, template(), deployed(), finished(), original, own() (+8 more)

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
Cohesion: 0.06
Nodes (87): AudienceType, Preview, ProductMatch, CreateInvoiceDialog(), InvoiceLineEditor(), Line, lineTotal(), maxQuantity() (+79 more)

### Community 111 - "HeroSection.tsx"
Cohesion: 0.20
Nodes (9): isOlder(), numbersOf(), itemsOf(), installed(), PERMISSIONS, plugin(), PretendSite, websites() (+1 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.22
Nodes (18): findPublicFile(), openPublicDownload(), buildInvoicePdf(), formatDate(), formatDateTime(), InvoicePdfInput, statusBadge(), formatIdr() (+10 more)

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
Cohesion: 0.09
Nodes (27): DeploymentOutDto, SetWebsiteTemplateOutDto, DeploymentModel, DeploymentRunModel, ProductModel, UserModel, isDuplicateKeyError(), newTemplateChoice() (+19 more)

### Community 122 - "deployment.controller.ts"
Cohesion: 0.18
Nodes (11): BULK_ACTIONS, DeploymentController, productIdOf(), slotOfRequest(), target(), parseSlot(), asRecord(), parseDeploymentActionInDto() (+3 more)

### Community 123 - "broadcast.test.ts"
Cohesion: 0.19
Nodes (7): NotificationModel, before(), NotificationMailer, NotificationService, SendNotificationOptions, toNotificationOutDto(), TicketServiceDeps

### Community 125 - "migrateVariants.ts"
Cohesion: 0.25
Nodes (15): ValidationError, asRecord(), block(), line(), parseContactDetails(), cleanBody(), cleanSubject(), first() (+7 more)

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 129 - "ticket.dto.ts"
Cohesion: 0.13
Nodes (23): TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketSummaryOutDto, TICKET_STATUSES, TicketInterface, TicketStatus, ticketSchema (+15 more)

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
Cohesion: 0.18
Nodes (16): checkDockerCompose(), checkEnvFile(), closest(), closingBrace(), ComposeIssue, ComposeIssueSeverity, editDistance(), Entry (+8 more)

### Community 136 - "$productId.tsx"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 137 - "callback.tsx"
Cohesion: 0.33
Nodes (4): A, b, t0, w

### Community 138 - "pricing.tsx"
Cohesion: 0.09
Nodes (16): PricingGrid(), AuthSearch, safeRedirect(), validateAuthSearch(), absoluteUrl(), languageAlternates(), seo(), Route (+8 more)

### Community 139 - "ticket.close.test.ts"
Cohesion: 0.13
Nodes (15): TicketMessageModel, router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply (+7 more)

### Community 140 - "auto-renewals.tsx"
Cohesion: 0.47
Nodes (5): imports, layout, loops(), read(), safe()

### Community 141 - "UserError"
Cohesion: 0.18
Nodes (7): ApiResponseDto, requireAdmin(), run(), AppConfigController, appConfigController, router, router

### Community 144 - "deploymentFolders.ts"
Cohesion: 0.11
Nodes (30): baseVariantName(), fitVariants(), hasVariants(), lineName(), removedVariantIds(), sameSources(), DEPLOYMENT, variableKeysOf() (+22 more)

### Community 145 - "template.ts"
Cohesion: 0.26
Nodes (5): AutoRenewalController, autoRenewalsOf(), listAllAutoRenewals(), myAutoRenewals(), toAutoRenewalOuts()

### Community 147 - "autoRenewal.service.test.ts"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 148 - "autoRenewal.rules.ts"
Cohesion: 0.16
Nodes (8): signedImageUrl(), CLOSE_PLAIN, makeUser(), quietDeps, TICKET_ERROR_CODES, signature(), signLink(), verifyLink()

### Community 149 - "savedCard.ts"
Cohesion: 0.13
Nodes (17): Footer(), footerColumns(), FooterLink, NotFound(), TemplateDemo(), bootstrapBranding(), Branding, BrandingContext (+9 more)

### Community 150 - "UserError"
Cohesion: 0.11
Nodes (12): BroadcastError, DeploymentBusyError, DeploymentLimitError, ChargeFailedError, ProductNotFoundError, WebsiteHostingTakenError, TicketError, Format (+4 more)

### Community 151 - "route.tsx"
Cohesion: 0.08
Nodes (27): PaymentModel, lastRenewalOf(), clampQuantity(), maxQuantity(), ChargeMode, CheckoutError, Deps, indonesiaOnly (+19 more)

### Community 152 - "websiteTemplate.service.ts"
Cohesion: 0.14
Nodes (12): [base, outArg, ...rest], browser, chrome, listeners, out, pause(), profile, send() (+4 more)

### Community 155 - "product.controller.ts"
Cohesion: 0.11
Nodes (9): BasketController, productIdParam(), basketController, router, UserProductController, paymentController, purchaseController, userProductController (+1 more)

### Community 156 - "callback.tsx"
Cohesion: 0.28
Nodes (10): audienceLabel(), now, user(), length(), line(), objectId(), paragraphs(), parseBroadcastAudience() (+2 more)

### Community 157 - "userProduct.service.ts"
Cohesion: 0.21
Nodes (11): AutoRenewalRecord, LastRenewal, activeOne(), inDays(), now, paidCheckout(), PAY, setup() (+3 more)

### Community 158 - "customApp.controller.ts"
Cohesion: 0.26
Nodes (9): authenticateByToken(), readBearer(), regionHint(), regionHintOf(), rememberBillingRegion(), visitorOf(), productController, websiteTemplateController (+1 more)

### Community 159 - "WebsitePluginSync"
Cohesion: 0.29
Nodes (15): draftEntries(), dropUnusedMedia(), hiddenFromSearch(), Json, liveVersions(), manifestEntry(), readDirectory(), readManifest() (+7 more)

### Community 160 - "logger.ts"
Cohesion: 0.07
Nodes (41): connectDatabase(), env, bootstrap(), createApp(), format(), location(), logger, AutoRenewalModel (+33 more)

### Community 161 - "product.variants.ts"
Cohesion: 0.18
Nodes (7): BUKET, layers, scenes, spike, stem(), TIE, VIEW

### Community 162 - "normalizeImage"
Cohesion: 0.18
Nodes (8): burger, details, head, now, open, picture, shop, week

### Community 163 - "ticketImage.ts"
Cohesion: 0.15
Nodes (11): GrantPurchaseInDto, PurchaseOutDto, PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, PurchaseModel, purchaseSchema, toProductSummary() (+3 more)

### Community 164 - "yaml"
Cohesion: 0.40
Nodes (10): SetWebsiteTemplateInDto, asRecord(), parseCreateTemplateCategoryDto(), parseIsActive(), parseKind(), parseName(), parseSetWebsiteTemplateInDto(), parseTemplateId() (+2 more)

### Community 165 - "app.js"
Cohesion: 0.29
Nodes (9): BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES, BROADCAST_STATUSES, BroadcastAudience, BroadcastAudienceType, BroadcastInterface, audienceSchema, broadcastSchema (+1 more)

### Community 166 - "callback.tsx"
Cohesion: 0.21
Nodes (11): isAuth(), isSupport(), supportOrigin(), trackSupportOrigin(), getRouter(), Register, @tanstack/react-router, Route (+3 more)

### Community 168 - "index.tsx"
Cohesion: 0.17
Nodes (9): HASH, mailer, googleOAuth, GoogleProfile, ISSUERS, readIdToken(), AccessTokenPayload, signAccessToken() (+1 more)

### Community 169 - "app-config.tsx"
Cohesion: 0.24
Nodes (8): FinalCta(), HeavyLifting(), items(), ServicesOverview(), wantsHome(), DEFAULT_KEYWORDS, HomePage(), Route

### Community 170 - "autoRenewal.rules.ts"
Cohesion: 0.11
Nodes (19): DeploymentView, siteOf(), WebsitePluginController, zipOf(), SiteRef, endRecordAt(), find(), readZipEntry() (+11 more)

### Community 171 - "instaticSite.test.ts"
Cohesion: 0.22
Nodes (5): InstaticRefusal, Call, quick, RESULT, TOKEN

### Community 179 - "run.mjs"
Cohesion: 0.32
Nodes (6): EXAMPLE_NOTICE, examplePower(), ExamplePowerControls(), ExampleSettings(), PanelTour(), steps()

### Community 180 - "scenes.js"
Cohesion: 0.33
Nodes (4): isWebsiteStep(), WebsiteStep, Route, WebsiteWizardSearch

### Community 182 - "UserInterface"
Cohesion: 0.21
Nodes (7): AuthError, BILLING_REGIONS, UserInterface, userSchema, FakeUser, Express, Request

## Knowledge Gaps
- **1888 isolated node(s):** `api.sh script`, `head`, `burger`, `calm`, `shop` (+1883 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **29 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `apiFetch()` connect `AuthController` to `mcp.service.ts`, `RolesAdminForm.tsx`, `route.tsx`, `brandingContext.tsx`, `pricing.tsx`, `pricing.tsx`, `widget.dto.ts`, `app-config.tsx`, `ListPagination.tsx`, `auth.route.ts`, `savedCard.ts`, `purchase.service.ts`, `deployment.controller.ts`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Why does `checked()` connect `.toOut` to `deployment.controller.ts`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `TemplateEditorForm()` connect `deployment.controller.ts` to `.toOut`, `AuthController`, `ListPagination.tsx`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **What connects `api.sh script`, `head`, `burger` to the rest of the system?**
  _1888 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05045045045045045 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.06918238993710692 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06612244897959184 - nodes in this community are weakly interconnected._