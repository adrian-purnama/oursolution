# Graph Report - fedier  (2026-12-26)

## Corpus Check
- 840 files · ~2,008,773 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 6811 nodes · 17956 edges · 269 communities (214 shown, 55 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 297 edges (avg confidence: 0.69)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d8a18655`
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
- websiteTemplate.test.ts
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
- AppConfigService
- savedCard.ts
- kit.js
- route.tsx
- websiteTemplate.service.ts
- AGENTS.md
- product.controller.ts
- callback.tsx
- hostinger.service.ts
- shots.js
- logger.ts
- product.variants.ts
- normalizeImage
- ticketImage.ts
- yaml
- app.js
- callback.tsx
- pricing.tsx
- p
- app-config.tsx
- autoRenewal.rules.ts
- item
- index.tsx
- new.tsx
- $productId.tsx
- index.tsx
- CREDITS.md
- run.mjs
- app.js
- app.js
- app.js
- remark-breaks
- index.tsx
- app.js
- make.mjs
- app.js
- instaticSite.test.ts
- ticket.controller.ts
- app.js
- run.mjs
- app.js
- autoRenewal.service.test.ts
- OfferingVisual.tsx
- yaml
- PrivacyPolicy.tsx
- broadcast.ts
- print.py
- PanelTour.tsx
- run.mjs
- rbox
- lib.js
- pages.mjs
- render.mjs
- reset-password.tsx
- stills.mjs
- run.mjs
- CheckoutQuoteOutDto
- websiteTemplate.controller.ts
- savedCard.ts
- lucide-react
- terms.tsx
- index.tsx
- view.py
- all.mjs
- finish.py
- cut.py
- Tare Strength (`bold-gym`)
- all.sh
- film.mjs
- plates.sh
- app.js
- app.js
- Lampblack Detailing
- stills.sh
- all.sh
- convert.py
- all.sh
- Peggy Loaf
- deploymentChange.model.ts
- CREDITS.md
- CREDITS.md
- DIRECTION.md
- CREDITS.md
- DIRECTION.md
- DIRECTION.md
- CREDITS.md
- DIRECTION.md
- build.mjs
- CREDITS.md
- DIRECTION.md
- scenes.js
- CREDITS.md
- DIRECTION.md
- every.sh
- CREDITS.md
- DIRECTION.md
- build.mjs
- CREDITS.md
- DIRECTION.md
- DIRECTION.md
- yaml
- auto-renewals.tsx
- deployments.tsx
- TAKEN_TTL_MS
- payments.tsx
- new.tsx
- $productId.tsx
- run.mjs

## God Nodes (most connected - your core abstractions)
1. `cn()` - 224 edges
2. `ok()` - 170 edges
3. `fail()` - 169 edges
4. `apiFetch()` - 125 edges
5. `Button()` - 103 edges
6. `DeploymentService` - 93 edges
7. `UserModel` - 92 edges
8. `DeploymentModel` - 91 edges
9. `ProductModel` - 89 edges
10. `Slot` - 82 edges

## Surprising Connections (you probably didn't know these)
- `renewalStep` --indirect_call--> `day()`  [INFERRED]
  backend/src/modules/domain/domain.rules.ts → templates/modern-architecture/render/shots.js
- `dropUnusedMedia()` --indirect_call--> `stem()`  [INFERRED]
  backend/src/utils/siteBundle.ts → templates/florist-elegan/render/scenes.js
- `s()` --indirect_call--> `n()`  [INFERRED]
  .claude/skills/create-template/examples/kedai-blirik/render/run.mjs → templates/vintage-bakery/render/pages.mjs
- `files()` --indirect_call--> `f()`  [INFERRED]
  .claude/skills/create-template/scripts/pack.mjs → templates/playful-pet-grooming/render/fur.mjs
- `ZipField()` --indirect_call--> `files()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → .claude/skills/create-template/scripts/pack.mjs

## Import Cycles
- None detected.

## Communities (269 total, 55 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.12
Nodes (9): MailboxCredentialsOutDto, WebsiteEmailOutDto, EmailDomainModel, cardRests(), dashboardLink(), EmailService, isDuplicateKeyError(), messageOf() (+1 more)

### Community 1 - "parseApiKeyId"
Cohesion: 0.12
Nodes (64): draw(), G, house(), U, bed(), board(), BODY, box() (+56 more)

### Community 2 - "utils.ts"
Cohesion: 0.06
Nodes (30): FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransNotification, MidtransProvider, midtransStatus(), savedCardOf() (+22 more)

### Community 3 - "index.ts"
Cohesion: 0.12
Nodes (36): isCustomerSet(), isSetOnce(), builtInsFor(), effectiveOf(), filledValuesOf(), overridesOf(), resetFoldersOf(), updateOf() (+28 more)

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
Cohesion: 0.04
Nodes (70): bootstrap(), createApp(), format(), location(), logger, authenticateByToken(), AuthError, addressCheckRateLimit (+62 more)

### Community 9 - "SandboxOcrForm.tsx"
Cohesion: 0.40
Nodes (4): Boundaries, Examples, Format, Scoring

### Community 10 - "apiKeyValidation.ts"
Cohesion: 0.09
Nodes (24): connectDatabase(), cloudflareTunnelId(), dokployStage, dokployUrl(), env, isDevelopmentBuild(), isLocalHost(), jwtSecret() (+16 more)

### Community 11 - "ProjectSidebar.tsx"
Cohesion: 0.50
Nodes (3): Boundaries, Output, Scan

### Community 12 - "widget.dto.ts"
Cohesion: 0.12
Nodes (21): GalleryCard(), NO_CATEGORIES, Ownership, OWNERSHIP_LABELS, OWNERSHIPS, PriceBadge(), State, TemplateCard() (+13 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.03
Nodes (112): AdminRenewalList(), AutoRenewalsAdminForm(), detailLine(), FILTERS, State, State, PaymentsAdminForm(), State (+104 more)

### Community 15 - "index.tsx"
Cohesion: 0.04
Nodes (91): CreateInvoiceDialog(), InvoiceLineEditor(), lineTotal(), maxQuantity(), toWhole(), CustomAppDialog(), toWhole(), blockedText() (+83 more)

### Community 16 - "index.tsx"
Cohesion: 0.04
Nodes (34): ALONG, BODY, bodyLines, burger, calm, CLOTHS, COLLAR_BACK, counts (+26 more)

### Community 17 - "route.tsx"
Cohesion: 0.07
Nodes (47): p(), ALONG, bend(), BODY, bodyLines, calmEnds(), clamp(), CLOTHS (+39 more)

### Community 18 - "scan.ts"
Cohesion: 0.15
Nodes (13): TicketOutDto, TicketSummaryOutDto, TicketStatus, TicketModel, TicketMessageModel, kinds(), alreadyClosed(), messageOf() (+5 more)

### Community 19 - "index.ts"
Cohesion: 0.11
Nodes (20): publicFileUrl(), AdminProductOutDto, PricingProductOutDto, ProductOutDto, assertTemplateReady(), coverUrl(), deploymentListsOf(), isDuplicateKeyError() (+12 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.05
Nodes (56): AdminCustomAppOutDto, AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppOutDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto (+48 more)

### Community 21 - "TopicModel"
Cohesion: 0.07
Nodes (50): add(), afternoon(), before, box(), camera, canvas(), clamp(), clay (+42 more)

### Community 22 - "new.tsx"
Cohesion: 0.10
Nodes (27): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserInterface, UserRole, postalAddressSchema (+19 more)

### Community 23 - "login.tsx"
Cohesion: 0.19
Nodes (7): deletePluginFile(), PluginCheckOutDto, PluginManifestDto, WebsitePluginOutDto, WebsitePluginModel, itemsOf(), WebsitePluginService

### Community 24 - "widget.service.ts"
Cohesion: 0.08
Nodes (27): lie, SCENES, STILLS, arch(), cut(), ease(), expose(), extra (+19 more)

### Community 25 - "register.tsx"
Cohesion: 0.25
Nodes (6): bar, CONFIG, panggung, pesan, pop, suara

### Community 26 - "Spline 3D"
Cohesion: 0.30
Nodes (6): brand(), color, escapeHtml(), layout(), logo, MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.03
Nodes (124): BULK_ICONS, BULK_RULES, BulkDeploymentActions(), bulkKey(), BulkResult(), BulkTarget, MAIN_ACTIONS, MORE_ACTIONS (+116 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.06
Nodes (66): CreateRedeemCodesDialog(), TourReplay(), PluginSettingsDialog(), Answer, formatWait(), PROBLEMS, useNow(), WebsiteAddressForm() (+58 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.11
Nodes (16): 1. Form Alerts, 2. Booking, 3. Finish what is started, Later, if customers ask, Overview, Rules for every plugin, Still to decide, Website plugins: plan (+8 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.08
Nodes (44): AdminEmailListOutDto, ChooseEmailInDto, CreateMailboxInDto, EmailChoiceOutDto, EmailDomainOutDto, EmailGroup, EmailOfferOutDto, EmailPauseReason (+36 more)

### Community 33 - "auth.service.test.ts"
Cohesion: 0.20
Nodes (14): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, SubscriptionRenewalOutDto, AUTO_RENEWAL_FAILURE_KINDS (+6 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.09
Nodes (35): badgeText(), NotificationMenu(), UnreadDot(), AccountMenu(), DashboardMenu(), Header(), ServicesMenu(), LanguageButtons() (+27 more)

### Community 35 - "app-config.tsx"
Cohesion: 0.15
Nodes (3): SavedCardInfo, PaymentService, PaymentStore

### Community 36 - "route.tsx"
Cohesion: 0.19
Nodes (4): AutoRenewalInterface, endedNotice(), AutoRenewalService, AutoRenewalStore

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.06
Nodes (59): BroadcastsAdminForm(), RedeemCodesAdminForm(), State, STATUS_CLASS, STATUS_LABEL, UserCell(), Filter, TicketsAdminForm() (+51 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.11
Nodes (18): DeploymentView, siteOf(), WebsitePluginController, zipOf(), endRecordAt(), find(), readZipEntry(), isRecord() (+10 more)

### Community 41 - "$productId.tsx"
Cohesion: 0.05
Nodes (37): Direction, Find the subject, Opening screen, Pictures, The rest of the page, Type, Words, Banned (+29 more)

### Community 42 - "route.tsx"
Cohesion: 0.08
Nodes (25): ServiceBeatOutDto, ServiceCheckState, isRecord(), Json, messageOf(), monitorPayload(), MonitorStatus, STATES (+17 more)

### Community 43 - "pricing.tsx"
Cohesion: 0.23
Nodes (25): band(), blob(), collet(), colletCast(), colletRing(), colletWax(), court(), cuff() (+17 more)

### Community 44 - "multer"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 45 - "@types/cors"
Cohesion: 0.08
Nodes (30): AdminInvoiceInDto, AdminInvoiceLineInDto, AdminPaymentListOutDto, CheckoutDomainOutDto, CheckoutEmailOutDto, CheckoutInDto, CheckoutQuoteInDto, CheckoutSwitchOutDto (+22 more)

### Community 46 - "dependencies"
Cohesion: 0.07
Nodes (27): dependencies, bcrypt, cors, express, express-rate-limit, helmet, jsonwebtoken, mongoose (+19 more)

### Community 47 - "useAuth"
Cohesion: 0.17
Nodes (41): seed(), both(), cat(), curly(), double(), eye(), mir(), mouth() (+33 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.04
Nodes (82): AdminDeploymentRowOutDto, ChangeWebsiteAddressInDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto (+74 more)

### Community 50 - "$userId.tsx"
Cohesion: 0.08
Nodes (36): ProductSummaryDto, AssignProductDto, PeriodEndSpec, ProductPeriodOutDto, UserPlanOutDto, UserProductRowOutDto, UserProductPeriodModel, dailyPriceIdr() (+28 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.12
Nodes (21): ProductImageOutDto, CreateTemplateCategoryDto, GalleryTemplateOutDto, TemplateCategoryOutDto, TemplateGalleryOutDto, UpdateTemplateCategoryDto, ProductInterface, TEMPLATE_CATEGORY_KINDS (+13 more)

### Community 53 - "devDependencies"
Cohesion: 0.06
Nodes (31): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/express (+23 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.11
Nodes (19): after(), BACKUPS, ChatbotScene(), DashboardScene(), DAYS, HostingScene(), NAV, ORDERS (+11 more)

### Community 55 - "index.tsx"
Cohesion: 0.16
Nodes (14): SitePluginDto, WebsitePluginStateInterface, WebsitePluginStateItem, itemSchema, WebsitePluginStateModel, websitePluginStateSchema, follow(), installOn() (+6 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.08
Nodes (36): GrantPurchaseInDto, PurchaseOutDto, CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto (+28 more)

### Community 57 - "helmet"
Cohesion: 0.04
Nodes (82): UserDetailForm(), UserPatch, GoogleButton(), GoogleMark(), GoogleCallback(), LoginForm(), LoginResponse, RegisterForm() (+74 more)

### Community 58 - "mongoose"
Cohesion: 0.12
Nodes (24): DOMAIN_STATUSES, DomainInterface, DomainRenewal, domainSchema, ownerSchema, renewalSchema, PostalAddress, notifyTeam() (+16 more)

### Community 59 - "typescript"
Cohesion: 0.07
Nodes (44): DOMAIN_GROUPS, DomainPriceOutDto, DomainSettingsInDto, DomainSettingsOutDto, DomainPriceInterface, DomainPriceModel, domainPriceSchema, DEFAULT_ENDINGS (+36 more)

### Community 60 - ".toOut"
Cohesion: 0.13
Nodes (22): DashboardTours(), openMobileMenu(), PROFILE_TARGETS, welcomeSteps(), fireConfetti(), palette(), Piece, findTarget() (+14 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.16
Nodes (8): AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema, AppConfigService, answering()

### Community 62 - "deployment.model.ts"
Cohesion: 0.14
Nodes (18): add(), bend(), brushed(), chain(), clear(), grey(), lin(), line() (+10 more)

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
Cohesion: 0.26
Nodes (27): c(), along(), ball(), cempaka(), clamp(), curve(), draw(), fern() (+19 more)

### Community 68 - "route.tsx"
Cohesion: 0.45
Nodes (8): PluginSettingsDto, isRecord(), toChangedPlugin(), toField(), toPluginSettings(), toSitePlugin(), toSitePlugins(), unexpected()

### Community 69 - "@getbrevo/brevo"
Cohesion: 0.10
Nodes (19): burger, cross(), details, head, hero, heroPaint, livePaint(), media (+11 more)

### Community 70 - "lucide-react"
Cohesion: 0.13
Nodes (20): api.sh script, LegalLink(), LegalPage(), LegalSection, LegalText, OutsideLink(), SectionList(), useCurrentSection() (+12 more)

### Community 71 - "react"
Cohesion: 0.15
Nodes (17): CareBand(), OfferingActions(), OfferingDetail(), OfferingLink(), ServiceAction(), ServiceCard(), ServiceIcon(), ServiceLogo() (+9 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.16
Nodes (26): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+18 more)

### Community 74 - "react-hot-toast"
Cohesion: 0.02
Nodes (115): LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL, isWebsiteStep(), isWebsiteTab(), Route (+107 more)

### Community 75 - "tailwindcss"
Cohesion: 0.06
Nodes (28): ApiResponseDto, requireAdmin(), run(), uploadSingleFile(), uploadSingleImage(), adminController, autoRenewalController, broadcastController (+20 more)

### Community 76 - "register.tsx"
Cohesion: 0.25
Nodes (15): Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame(), CORNERS, MOVE, offscreen() (+7 more)

### Community 77 - "env.ts"
Cohesion: 0.18
Nodes (16): checkDockerCompose(), checkEnvFile(), closest(), closingBrace(), ComposeIssue, ComposeIssueSeverity, editDistance(), Entry (+8 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.16
Nodes (13): EmailStorageOutDto, MailboxOutDto, errorFrom(), FaiveloDomain, FaiveloService, isRecord(), Json, records() (+5 more)

### Community 79 - "deployments.tsx"
Cohesion: 0.15
Nodes (20): AutoRenewalModel, afterFailure(), chargeAtOf(), chargeTiming(), decide(), failureNotice(), RenewalDecision, RenewalState (+12 more)

### Community 80 - "env"
Cohesion: 0.08
Nodes (29): NEEDED, Row, ADDRESS_TYPES, CloudflareService, DnsRecord, fullName(), hostname(), IngressRule (+21 more)

### Community 81 - "notification.ts"
Cohesion: 0.08
Nodes (29): big, bracket(), canals, canine, chamber, chart(), digits, draw() (+21 more)

### Community 82 - "Header.tsx"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 83 - "ticketImage.ts"
Cohesion: 0.11
Nodes (12): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmClient, LlmError, LlmErrorCode, LlmMessage, LlmRole (+4 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 85 - "UserError"
Cohesion: 0.12
Nodes (13): BillingRegionInDto, BillingRegionOutDto, CheckoutOutDto, UsdQuote, BillingRegion, clampQuantity(), lineAmount(), maxQuantity() (+5 more)

### Community 87 - "index.tsx"
Cohesion: 0.08
Nodes (24): DeploymentOutDto, SetWebsiteTemplateOutDto, DeploymentModel, DeploymentChangeModel, ProductModel, UserModel, DeploymentDoc, DeploymentService (+16 more)

### Community 88 - "$productId.tsx"
Cohesion: 0.12
Nodes (17): [dir, out, ...pairs], end, entries, files(), head(), index, list, local() (+9 more)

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
Cohesion: 0.11
Nodes (13): BILLING_REGIONS, parseRegion(), PaymentController, regionOut(), sendPdf(), withUser(), paymentController, router (+5 more)

### Community 99 - "config.ts"
Cohesion: 0.22
Nodes (14): leaf(), leaf runs along x; midrib at y=mid*H; half = half width in H. rot in degrees for, ayam(), hijau(), lalap(), mix(), nasi(), noise() (+6 more)

### Community 100 - "otp.service.ts"
Cohesion: 0.21
Nodes (14): calmEnds(), clamp(), cut(), cutLine(), cutPoly(), dense(), each(), flat() (+6 more)

### Community 101 - "package.json"
Cohesion: 0.12
Nodes (15): author, description, keywords, license, name, scripts, build, dev (+7 more)

### Community 102 - "scripts"
Cohesion: 0.26
Nodes (9): TICKET_STATUSES, TicketInterface, ticketSchema, SENDER_ROLES, TICKET_ENTRY_KINDS, TicketAttachment, TicketMessageInterface, attachmentSchema (+1 more)

### Community 103 - "templateCategory.service.ts"
Cohesion: 0.10
Nodes (31): AdminDomainListOutDto, AdminDomainOutDto, ChooseDomainInDto, DomainBoughtInDto, DomainGroup, DomainResultOutDto, DomainSearchOutDto, DomainTask (+23 more)

### Community 104 - "NotificationService"
Cohesion: 0.20
Nodes (5): router, makeUser(), SseEvent, TestUser, NotificationInputError

### Community 105 - ".sendOtp"
Cohesion: 0.16
Nodes (15): C, drop(), foam(), rng(), drops(), splash(), all, jobs (+7 more)

### Community 106 - ".updateContact"
Cohesion: 0.12
Nodes (14): age, burger, calm, child, clinic, cut, details, head (+6 more)

### Community 107 - "deploymentCommand.ts"
Cohesion: 0.32
Nodes (4): commandComposeFile(), literal(), SCRIPT, CommandService

### Community 108 - "payment.ts"
Cohesion: 0.14
Nodes (13): router, busyTicket(), makeProduct(), makeUser(), png(), Reply, Sent, buildSummaryPrompt() (+5 more)

### Community 109 - "n8n hosting product"
Cohesion: 0.33
Nodes (5): Data and deletion, Deployment, Limits per customer, n8n hosting product, Variables

### Community 110 - "ListPagination.tsx"
Cohesion: 0.06
Nodes (92): AudienceType, Counter(), Preview, ProductMatch, Line, EndChoice, State, ImportProductDialog() (+84 more)

### Community 111 - "HeroSection.tsx"
Cohesion: 0.13
Nodes (21): WebsiteAddressCheckOutDto, WebsiteAddressInterface, WebsiteAddressModel, websiteAddressSchema, ADDRESS_PROBLEM_MESSAGES, addressBlocker(), AddressOwner, claimAddress() (+13 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.24
Nodes (15): findPublicFile(), openPublicDownload(), router, formatIdr(), formatMoney(), emailItems(), FALLBACK_LOGO, invoicePageUrl() (+7 more)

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
Nodes (8): OtpInterface, OtpPurpose, OtpModel, otpSchema, hashOtp(), OtpCooldownError, OtpService, safeEqual()

### Community 119 - "$productId.tsx"
Cohesion: 0.15
Nodes (18): BasketInterface, BasketItem, basketItemSchema, basketSchema, CHECKOUT_PLACEMENTS, PAYMENT_CURRENCIES, PAYMENT_ITEM_KINDS, PAYMENT_SOURCES (+10 more)

### Community 122 - "deployment.controller.ts"
Cohesion: 0.15
Nodes (8): CustomAppController, DeploymentController, productIdOf(), slotOfRequest(), target(), DokployController, fail(), parseDokployId()

### Community 123 - "websiteTemplate.test.ts"
Cohesion: 0.22
Nodes (18): FONTS, SCREENS, draftEntries(), dropUnusedMedia(), hiddenFromSearch(), Json, liveVersions(), manifestEntry() (+10 more)

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 129 - "ticket.dto.ts"
Cohesion: 0.04
Nodes (93): variant(), ExtendLink(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField() (+85 more)

### Community 131 - "entitlement.service.ts"
Cohesion: 0.11
Nodes (27): ProductTemplateDemo, cleanPath(), DemoFileKind, isAssetPath(), kindOf(), linksIn(), moveBelow(), inTurn() (+19 more)

### Community 132 - "Instatic website"
Cohesion: 0.25
Nodes (7): Addresses, Before the first sale, Data, Instatic website, Moving to several websites, Several websites per customer, What a deploy does

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

### Community 134 - "pdfkit"
Cohesion: 0.25
Nodes (12): DeploymentVariantOutDto, BasketLinePatchInDto, CheckoutItemInDto, CheckoutLineOutDto, CheckoutQuoteOutDto, BasketModel, CheckoutPlacement, VariantApplyMode (+4 more)

### Community 135 - ".updateContact"
Cohesion: 0.11
Nodes (27): SetWebsiteTemplateInDto, TEMPLATE_TARGETS, BODY, create(), SITE, template(), deployed(), finished() (+19 more)

### Community 136 - "$productId.tsx"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 137 - "callback.tsx"
Cohesion: 0.16
Nodes (21): EMAIL_GROUPS, dropEmailOrder(), prices(), productId, RECORDS, saved(), START, asRecord() (+13 more)

### Community 138 - "pricing.tsx"
Cohesion: 0.10
Nodes (14): PricingGrid(), absoluteUrl(), jsonLd(), languageAlternates(), seo(), Route, Route, Route (+6 more)

### Community 139 - "ticket.close.test.ts"
Cohesion: 0.18
Nodes (16): PaymentModel, activate(), cancelWaitingEmail(), choiceOf(), emailPaid(), emailPaidNow(), EmailQuote, forgetEmailChoice() (+8 more)

### Community 140 - "auto-renewals.tsx"
Cohesion: 0.47
Nodes (5): imports, layout, loops(), read(), safe()

### Community 141 - "UserError"
Cohesion: 0.37
Nodes (5): fail(), ok(), TicketController, ticketIdOf(), validate()

### Community 144 - "deploymentFolders.ts"
Cohesion: 0.20
Nodes (18): customerFolders, hostPaths(), interpolate(), isInside(), isRecord(), isUnderDataRoot(), mountSources(), mountVariables() (+10 more)

### Community 145 - "template.ts"
Cohesion: 0.13
Nodes (18): TABS, isi(), g(), garis(), logo(), r(), S, svg() (+10 more)

### Community 146 - "autoRenewal.service.ts"
Cohesion: 0.12
Nodes (9): BroadcastError, DeploymentBusyError, DeploymentLimitError, HostingerUnavailableError, ChargeFailedError, ProductNotFoundError, WebsiteHostingTakenError, RedeemError (+1 more)

### Community 147 - "autoRenewal.service.test.ts"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 148 - "AppConfigService"
Cohesion: 0.20
Nodes (12): EmailDelivery, InAppDelivery, NotificationOutDto, NotificationPageOutDto, ReadAllOutDto, SendNotificationResult, UnreadCountOutDto, before() (+4 more)

### Community 149 - "savedCard.ts"
Cohesion: 0.10
Nodes (19): Footer(), footerColumns(), FooterLink, NotFound(), TemplateDemo(), bootstrapBranding(), Branding, BrandingContext (+11 more)

### Community 150 - "kit.js"
Cohesion: 0.05
Nodes (59): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), BroadcastComposeForm(), chipClass(), Field(), DokployProjectCombobox() (+51 more)

### Community 151 - "route.tsx"
Cohesion: 0.07
Nodes (11): AdminController, AppConfigController, AuthController, googleCode(), NotificationController, regionForRequest(), ProductController, RedeemCodeController (+3 more)

### Community 152 - "websiteTemplate.service.ts"
Cohesion: 0.33
Nodes (5): A, b, s(), t0, w

### Community 155 - "product.controller.ts"
Cohesion: 0.07
Nodes (76): CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingVariantOutDto, ProductTemplateDemoOutDto, ProductTemplateFileOutDto, ProductTemplateOutDto, ReorderProductImagesDto (+68 more)

### Community 156 - "callback.tsx"
Cohesion: 0.10
Nodes (17): imagePath(), IncomingImage, isUnread(), MessageDoc, Photo, signedImageUrl(), CLOSE_PLAIN, makeUser() (+9 more)

### Community 157 - "hostinger.service.ts"
Cohesion: 0.33
Nodes (6): SavedCardInterface, SavedCardModel, savedCardSchema, forgetSavedCard(), mongoSavedCards, savedCardOf()

### Community 158 - "shots.js"
Cohesion: 0.25
Nodes (7): b, [mods, ...A], need, out, s(), t0, w

### Community 160 - "logger.ts"
Cohesion: 0.60
Nodes (4): answered(), answers(), sleep(), waitUntilAnswering()

### Community 161 - "product.variants.ts"
Cohesion: 0.10
Nodes (13): burger, calm, counts, DAYS, details, guess, head, hours (+5 more)

### Community 162 - "normalizeImage"
Cohesion: 0.18
Nodes (8): burger, details, head, now, open, picture, shop, week

### Community 163 - "ticketImage.ts"
Cohesion: 0.31
Nodes (17): asRecord(), parseAdminInvoiceInDto(), parseApplyVariant(), parseBasketAddInDto(), parseBasketLinePatchInDto(), parseCheckoutInDto(), parseCheckoutQuoteInDto(), parseDomainYears() (+9 more)

### Community 164 - "yaml"
Cohesion: 0.11
Nodes (15): burger, calm, clock24(), dayList, details, head, minutes(), open (+7 more)

### Community 165 - "app.js"
Cohesion: 0.12
Nodes (13): burger, calm, clause, details, head, office, open, pairs (+5 more)

### Community 166 - "callback.tsx"
Cohesion: 0.17
Nodes (12): isAuth(), isSupport(), supportOrigin(), trackSupportOrigin(), getRouter(), Register, @tanstack/react-router, Route (+4 more)

### Community 168 - "p"
Cohesion: 0.25
Nodes (3): ExchangeRates, FetchLike, usdCentsToIdr()

### Community 169 - "app-config.tsx"
Cohesion: 0.12
Nodes (14): camera, card, d, g, H, k, N, opt (+6 more)

### Community 170 - "autoRenewal.rules.ts"
Cohesion: 0.08
Nodes (11): DomainPriceListOutDto, AutoRenewalController, DomainAdminController, DomainController, PurchaseController, UserProductController, parseSlot(), parseDomainGroup() (+3 more)

### Community 171 - "item"
Cohesion: 0.21
Nodes (6): NotificationModel, NotificationMailer, NotificationService, SendNotificationOptions, toNotificationOutDto(), TicketServiceDeps

### Community 174 - "new.tsx"
Cohesion: 0.24
Nodes (12): baseVariantName(), fitVariants(), hasVariants(), lineName(), removedVariantIds(), sameSources(), DEPLOYMENT, variableKeysOf() (+4 more)

### Community 179 - "run.mjs"
Cohesion: 0.20
Nodes (12): CloseTicketOutDto, TicketClosureOutDto, TicketErrorDataDto, TicketMessageOutDto, TicketPageOutDto, SenderRole, TicketEntryKind, ValidationError (+4 more)

### Community 180 - "app.js"
Cohesion: 0.12
Nodes (11): burger, calm, details, head, made, opening, picture, pieceField (+3 more)

### Community 181 - "app.js"
Cohesion: 0.12
Nodes (10): burger, calm, CORNERS, details, head, opening, picture, small (+2 more)

### Community 182 - "app.js"
Cohesion: 0.12
Nodes (10): burger, calm, coats, details, head, open, picker, picture (+2 more)

### Community 183 - "remark-breaks"
Cohesion: 0.24
Nodes (15): SendNotificationInDto, NotificationChannels, cleanNotificationBody(), cleanNotificationTitle(), firstString(), isObjectId(), isSafeInternalLink(), length() (+7 more)

### Community 184 - "index.tsx"
Cohesion: 0.21
Nodes (9): FinalCta(), HeavyLifting(), items(), HeroSection(), ServicesOverview(), wantsHome(), DEFAULT_KEYWORDS, HomePage() (+1 more)

### Community 185 - "app.js"
Cohesion: 0.13
Nodes (9): burger, calm, details, gym, head, open, share, today (+1 more)

### Community 186 - "make.mjs"
Cohesion: 0.28
Nodes (13): app, drawings, E, group(), here, hero(), label(), last() (+5 more)

### Community 187 - "app.js"
Cohesion: 0.14
Nodes (12): burger, calm, clamp, details, ease(), head, measureAll, picture (+4 more)

### Community 188 - "instaticSite.test.ts"
Cohesion: 0.22
Nodes (5): InstaticRefusal, Call, quick, RESULT, TOKEN

### Community 189 - "ticket.controller.ts"
Cohesion: 0.21
Nodes (10): PluginSettingFieldDto, SitePluginItemOutDto, SitePluginsOutDto, UpdatePluginInDto, UploadPluginInDto, WebsitePluginInterface, websitePluginSchema, PluginDoc (+2 more)

### Community 190 - "app.js"
Cohesion: 0.15
Nodes (7): burger, contoh, kabar, KATA, menu, simpan, tombol

### Community 191 - "run.mjs"
Cohesion: 0.44
Nodes (9): BULK_ACTIONS, RUN_ACTIONS, asRecord(), parseAddressName(), parseChangeWebsiteAddressInDto(), parseDeploymentActionInDto(), parseDeploymentBulkInDto(), parseUpdateDeploymentOverridesInDto() (+1 more)

### Community 192 - "app.js"
Cohesion: 0.15
Nodes (8): burger, facts, head, opened, pictures, plan, share, topic

### Community 193 - "autoRenewal.service.test.ts"
Cohesion: 0.25
Nodes (14): asRecord(), block(), line(), parseContactDetails(), cleanBody(), cleanSubject(), first(), length() (+6 more)

### Community 194 - "OfferingVisual.tsx"
Cohesion: 0.08
Nodes (16): InstagramMark(), MarkProps, WhatsAppMark(), G, PRODUCTS, EDGES, Node(), FloatingLink() (+8 more)

### Community 195 - "yaml"
Cohesion: 0.17
Nodes (8): COMPOSE, markRunning(), paidPeriod(), realProduct(), statusOf(), unpaidInvoice(), websiteProduct(), EntitlementService

### Community 197 - "broadcast.ts"
Cohesion: 0.23
Nodes (9): daysLeft(), defaultDeps, formatDate(), ReminderDeps, reminderText(), renewsText(), NOW, period() (+1 more)

### Community 198 - "print.py"
Cohesion: 0.31
Nodes (8): grade(), natural(), Cuts a bake out of a photo, in its own colours, for the flat printed ground., cut(), dots(), make(), ramp(), Cuts a bake out of a photo and prints it in the bakery's two inks.      python p

### Community 199 - "PanelTour.tsx"
Cohesion: 0.09
Nodes (25): PluginSettingValue, ACCOUNT_STATES, Content, DEFAULT_RETRY, InstaticAccountState, InstaticBootstrapResult, InstaticCustomerState, InstaticCustomerStatus (+17 more)

### Community 200 - "run.mjs"
Cohesion: 0.25
Nodes (8): b, ev(), jobs, [mods, out, jobsArg], s(), server, t0, w

### Community 201 - "rbox"
Cohesion: 0.25
Nodes (8): link(), stamped(), rbox(), A, b, s(), t0, w

### Community 202 - "lib.js"
Cohesion: 0.33
Nodes (6): brilliant(), hull(), pile(), plane(), rnd(), stepCut()

### Community 203 - "pages.mjs"
Cohesion: 0.22
Nodes (7): clock, days, doily, hrs, out, parts, src

### Community 204 - "render.mjs"
Cohesion: 0.05
Nodes (62): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, BROADCAST_AUDIENCE_TYPES, BROADCAST_PRODUCT_MATCHES (+54 more)

### Community 205 - "reset-password.tsx"
Cohesion: 0.18
Nodes (11): checkout(), closed, items(), original, own(), paidAtProvider, pay(), periods() (+3 more)

### Community 206 - "stills.mjs"
Cohesion: 0.25
Nodes (5): cube, groups, hero, near, sun

### Community 207 - "run.mjs"
Cohesion: 0.21
Nodes (11): AutoRenewalRecord, LastRenewal, activeOne(), inDays(), now, paidCheckout(), PAY, setup() (+3 more)

### Community 208 - "CheckoutQuoteOutDto"
Cohesion: 0.33
Nodes (12): bend(), drawPieces(), edged(), fillOf(), item(), num(), pathOf(), PILE (+4 more)

### Community 209 - "websiteTemplate.controller.ts"
Cohesion: 0.60
Nodes (3): NOTIFICATION_CHANNELS, NotificationInterface, notificationSchema

### Community 211 - "lucide-react"
Cohesion: 0.18
Nodes (7): BUKET, layers, scenes, spike, stem(), TIE, VIEW

### Community 212 - "terms.tsx"
Cohesion: 0.24
Nodes (5): HASH, googleOAuth, GoogleProfile, ISSUERS, readIdToken()

### Community 213 - "index.tsx"
Cohesion: 0.31
Nodes (8): qrcode, buildInvoicePdf(), C, formatDate(), formatDateTime(), InvoicePdfInput, statusBadge(), qrcode

### Community 214 - "view.py"
Cohesion: 0.53
Nodes (4): grad(), hour(), sat(), tone()

### Community 215 - "all.mjs"
Cohesion: 0.40
Nodes (4): args, [mods, n, ...jobs], names, out

### Community 216 - "finish.py"
Cohesion: 0.80
Nodes (4): clean(), finish(), shift(), small()

### Community 217 - "cut.py"
Cohesion: 0.60
Nodes (3): clean(), project(), specks()

### Community 218 - "Tare Strength (`bold-gym`)"
Cohesion: 0.50
Nodes (3): Home, and the question each section answers, Not doing, Tare Strength (`bold-gym`)

### Community 219 - "all.sh"
Cohesion: 0.67
Nodes (3): MAX, r(), all.sh script

### Community 221 - "film.mjs"
Cohesion: 0.50
Nodes (3): jobs, names, [w = 1440, n = 200]

### Community 222 - "plates.sh"
Cohesion: 0.50
Nodes (3): MAX, PAGE, plates.sh script

### Community 233 - "deploymentChange.model.ts"
Cohesion: 0.47
Nodes (4): CHANGE_TARGETS, ChangeTarget, DeploymentChangeInterface, deploymentChangeSchema

### Community 263 - "yaml"
Cohesion: 0.14
Nodes (14): pendingProvider(), setup(), isOlder(), numbersOf(), SiteRef, enabled(), installed(), PERMISSIONS (+6 more)

### Community 264 - "auto-renewals.tsx"
Cohesion: 0.44
Nodes (6): EMAIL, parseOwner(), normalizeFullName(), normalizePhone(), parsePostalAddress(), parseText()

### Community 265 - "deployments.tsx"
Cohesion: 0.25
Nodes (3): NotificationServiceDeps, NotificationStreamHub, SseClient

### Community 268 - "payments.tsx"
Cohesion: 0.33
Nodes (5): A, b, s(), t0, w

### Community 269 - "new.tsx"
Cohesion: 0.33
Nodes (5): A, b, s(), t0, w

### Community 270 - "$productId.tsx"
Cohesion: 0.50
Nodes (4): app, at(), read(), src

### Community 274 - "run.mjs"
Cohesion: 0.10
Nodes (17): A, b, s(), t0, w, A, b, s() (+9 more)

## Knowledge Gaps
- **2288 isolated node(s):** `api.sh script`, `head`, `burger`, `calm`, `shop` (+2283 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **55 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `kit.js` to `ticket.dto.ts`, `RolesAdminForm.tsx`, `OfferingVisual.tsx`, `lucide-react`, `brandingContext.tsx`, `react`, `widget.dto.ts`, `app-config.tsx`, `ListPagination.tsx`, `index.tsx`, `register.tsx`, `savedCard.ts`, `UsersAdminForm.tsx`, `helmet`, `purchase.service.ts`, `.toOut`, `AuthController`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Why does `p()` connect `route.tsx` to `appConfig.controller.ts`, `otp.service.ts`, `deployments.tsx`, `useAuth`, `template.ts`, `$userId.tsx`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `UserModel` connect `index.tsx` to `mcp.service.ts`, `index.ts`, `.updateContact`, `routeTree.gen.ts`, `auto-renewals.tsx`, `callback.tsx`, `scan.ts`, `Stitch to Remotion Walkthrough Videos`, `AppConfigService`, `new.tsx`, `callback.tsx`, `normalizeImage`, `item`, `@types/cors`, `ProfileForm.tsx`, `$userId.tsx`, `$productId.tsx`, `mongoose`, `deployment.controller.ts`, `yaml`, `render.mjs`, `reset-password.tsx`, `deployments.tsx`, `terms.tsx`, `router.tsx`, `.sendOtp`, `templateCategory.service.ts`, `NotificationService`, `payment.ts`, `HeroSection.tsx`, `ticket.route.ts`, `migrateVariants.ts`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **What connects `api.sh script`, `head`, `burger` to the rest of the system?**
  _2288 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12329931972789115 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.11619718309859155 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06352941176470588 - nodes in this community are weakly interconnected._