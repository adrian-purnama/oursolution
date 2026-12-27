# Graph Report - fedier  (2026-12-27)

## Corpus Check
- 844 files · ~2,011,213 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 6827 nodes · 18043 edges · 258 communities (204 shown, 54 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 301 edges (avg confidence: 0.7)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `affff962`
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
- dokploy.service.ts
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
- reset-password.tsx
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
- lucide-react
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
- ticket.controller.ts
- app.js
- run.mjs
- app.js
- autoRenewal.service.test.ts
- OfferingVisual.tsx
- PrivacyPolicy.tsx
- print.py
- PanelTour.tsx
- run.mjs
- rbox
- lib.js
- pages.mjs
- render.mjs
- stills.mjs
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
- TAKEN_TTL_MS
- new.tsx

## God Nodes (most connected - your core abstractions)
1. `cn()` - 228 edges
2. `ok()` - 170 edges
3. `fail()` - 169 edges
4. `apiFetch()` - 128 edges
5. `Button()` - 107 edges
6. `DeploymentService` - 93 edges
7. `UserModel` - 92 edges
8. `DeploymentModel` - 91 edges
9. `ProductModel` - 89 edges
10. `Slot` - 82 edges

## Surprising Connections (you probably didn't know these)
- `renewalStep` --indirect_call--> `day()`  [INFERRED]
  backend/src/modules/domain/domain.rules.ts → templates/modern-architecture/render/shots.js
- `halamanKelas()` --indirect_call--> `go()`  [INFERRED]
  sites/motion-format/app.js → templates/luxury-jewelry/render/scene.js
- `s()` --indirect_call--> `n()`  [INFERRED]
  .claude/skills/create-template/examples/kedai-blirik/render/run.mjs → templates/vintage-bakery/render/pages.mjs
- `files()` --indirect_call--> `f()`  [INFERRED]
  .claude/skills/create-template/scripts/pack.mjs → templates/playful-pet-grooming/render/fur.mjs
- `ZipField()` --indirect_call--> `files()`  [INFERRED]
  frontend/src/components/forms/admin/TemplateEditorForm.tsx → .claude/skills/create-template/scripts/pack.mjs

## Import Cycles
- None detected.

## Communities (258 total, 54 thin omitted)

### Community 0 - "mcp.service.ts"
Cohesion: 0.12
Nodes (7): MailboxCredentialsOutDto, WebsiteEmailOutDto, cardRests(), EmailService, isDuplicateKeyError(), messageOf(), tellTeam()

### Community 1 - "parseApiKeyId"
Cohesion: 0.12
Nodes (64): draw(), G, house(), U, bed(), board(), BODY, box() (+56 more)

### Community 2 - "utils.ts"
Cohesion: 0.11
Nodes (16): FetchLike, itemName(), jakartaTime(), MidtransConfig, MidtransProvider, midtransStatus(), savedCardOf(), SNAP_METHODS (+8 more)

### Community 3 - "index.ts"
Cohesion: 0.19
Nodes (9): errorFrom(), FaiveloService, isRecord(), records(), toCredentials(), toDomain(), toMailbox(), toStorage() (+1 more)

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
Cohesion: 0.05
Nodes (58): bootstrap(), createApp(), authenticateByToken(), AuthError, addressCheckRateLimit, credentialRateLimit, deploymentRateLimit, domainSearchRateLimit (+50 more)

### Community 9 - "SandboxOcrForm.tsx"
Cohesion: 0.40
Nodes (4): Boundaries, Examples, Format, Scoring

### Community 10 - "apiKeyValidation.ts"
Cohesion: 0.07
Nodes (41): BroadcastAudienceInDto, BroadcastAudiencePreviewOutDto, BroadcastListOutDto, BroadcastOutDto, BroadcastRecipientDto, SendBroadcastInDto, DeploymentSyncItemOutDto, BROADCAST_AUDIENCE_TYPES (+33 more)

### Community 11 - "ProjectSidebar.tsx"
Cohesion: 0.50
Nodes (3): Boundaries, Output, Scan

### Community 12 - "widget.dto.ts"
Cohesion: 0.10
Nodes (27): GalleryCard(), NO_CATEGORIES, Ownership, OWNERSHIP_LABELS, OWNERSHIPS, State, TemplateCard(), TemplateGallery() (+19 more)

### Community 13 - "app-config.tsx"
Cohesion: 0.04
Nodes (107): AdminRenewalList(), detailLine(), State, priceText(), TemplatesAdminForm(), State, UserAutoRenewalsForm(), AutoRenewalsForm() (+99 more)

### Community 14 - "package.json"
Cohesion: 0.11
Nodes (18): LanguageButtons(), LanguageMenu(), LanguageMenuItems(), LocaleFlag(), switchTo(), DropdownMenu(), DropdownMenuCheckboxItem(), DropdownMenuContent() (+10 more)

### Community 15 - "index.tsx"
Cohesion: 0.04
Nodes (79): CreateInvoiceDialog(), InvoiceLineEditor(), lineTotal(), maxQuantity(), toWhole(), CustomAppDialog(), toWhole(), blockedText() (+71 more)

### Community 16 - "index.tsx"
Cohesion: 0.04
Nodes (34): ALONG, BODY, bodyLines, burger, calm, CLOTHS, COLLAR_BACK, counts (+26 more)

### Community 17 - "route.tsx"
Cohesion: 0.07
Nodes (47): p(), ALONG, bend(), BODY, bodyLines, calmEnds(), clamp(), CLOTHS (+39 more)

### Community 18 - "scan.ts"
Cohesion: 0.16
Nodes (11): TicketOutDto, TicketSummaryOutDto, TicketStatus, TicketModel, alreadyClosed(), messageOf(), notFound(), remaining() (+3 more)

### Community 19 - "index.ts"
Cohesion: 0.04
Nodes (82): publicFileUrl(), AdminProductOutDto, CheckDeploymentInDto, CheckDeploymentOutDto, CreateProductDto, PricingProductOutDto, PricingVariantOutDto, ProductImageOutDto (+74 more)

### Community 20 - "Stitch to Remotion Walkthrough Videos"
Cohesion: 0.18
Nodes (7): AdminCustomAppOutDto, CustomAppOutDto, DokployProjectResourcesOutDto, CustomAppResource, CustomAppService, isDuplicateKeyError(), messageOf()

### Community 21 - "TopicModel"
Cohesion: 0.07
Nodes (50): add(), afternoon(), before, box(), camera, canvas(), clamp(), clay (+42 more)

### Community 22 - "new.tsx"
Cohesion: 0.19
Nodes (13): AdminUserDetailOutDto, AdminUserOutDto, CreateAdminUserDto, UpdateAdminUserDto, USER_ROLES, UserRole, AdminService, isDuplicateKeyError() (+5 more)

### Community 23 - "login.tsx"
Cohesion: 0.20
Nodes (7): PluginCheckOutDto, PluginManifestDto, WebsitePluginOutDto, WebsitePluginModel, WebsitePluginStateModel, itemsOf(), WebsitePluginService

### Community 24 - "widget.service.ts"
Cohesion: 0.08
Nodes (27): lie, SCENES, STILLS, arch(), cut(), ease(), expose(), extra (+19 more)

### Community 25 - "register.tsx"
Cohesion: 0.25
Nodes (6): bar, CONFIG, panggung, pesan, pop, suara

### Community 26 - "Spline 3D"
Cohesion: 0.38
Nodes (4): brand(), escapeHtml(), layout(), MailService

### Community 27 - "purchase.service.ts"
Cohesion: 0.03
Nodes (145): ExtendLink(), AutoRenewalsAdminForm(), BroadcastComposeForm(), chipClass(), Counter(), BULK_ICONS, BULK_RULES, BulkDeploymentActions() (+137 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+19 more)

### Community 29 - "AuthController"
Cohesion: 0.04
Nodes (91): CreateRedeemCodesDialog(), badgeClass(), DomainsAdminForm(), factsOf(), TASK_LABELS, TourReplay(), PluginSettingsDialog(), VisitorDomainStep() (+83 more)

### Community 30 - "purchase.model.ts"
Cohesion: 0.11
Nodes (16): 1. Form Alerts, 2. Booking, 3. Finish what is started, Later, if customers ask, Overview, Rules for every plugin, Still to decide, Website plugins: plan (+8 more)

### Community 31 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, devDependencies, eslint, prettier, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/eslint-config, @tanstack/router-cli (+17 more)

### Community 32 - "normalizeImage"
Cohesion: 0.05
Nodes (67): SubscriptionRenewalOutDto, AdminEmailDomainOutDto, AdminEmailListOutDto, ChooseEmailInDto, CreateMailboxInDto, EMAIL_GROUPS, EmailChoiceOutDto, EmailDomainOutDto (+59 more)

### Community 33 - "auth.service.test.ts"
Cohesion: 0.22
Nodes (13): AdminAutoRenewalListOutDto, AdminUserAutoRenewalsOutDto, AutoRenewalOutDto, AutoRenewalPatchInDto, MyAutoRenewalsOutDto, SavedCardOutDto, AUTO_RENEWAL_FAILURE_KINDS, AUTO_RENEWAL_STATUSES (+5 more)

### Community 34 - "RolesAdminForm.tsx"
Cohesion: 0.20
Nodes (4): DokployService, isRecord(), logText(), sleep()

### Community 36 - "route.tsx"
Cohesion: 0.08
Nodes (23): AutoRenewalInterface, afterFailure(), chargeAtOf(), chargeTiming(), decide(), endedNotice(), failureNotice(), RenewalDecision (+15 more)

### Community 37 - "purchase.model.ts"
Cohesion: 0.00
Nodes (500): auth_forgot_email_required, auth_forgot_failed, auth_forgot_link, auth_forgot_send, auth_forgot_sending, auth_forgot_sent, auth_forgot_sent_toast, auth_forgot_title (+492 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (25): class-variance-authority, clsx, cn, dependencies, class-variance-authority, clsx, cn, gsap (+17 more)

### Community 39 - "brandingContext.tsx"
Cohesion: 0.05
Nodes (65): BroadcastsAdminForm(), RedeemCodesAdminForm(), State, STATUS_CLASS, STATUS_LABEL, UserCell(), Filter, TicketsAdminForm() (+57 more)

### Community 40 - "pricing.tsx"
Cohesion: 0.23
Nodes (5): DeploymentView, siteOf(), WebsitePluginController, zipOf(), parsePluginKey()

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
Cohesion: 0.04
Nodes (78): AdminInvoiceInDto, AdminPaymentListOutDto, BasketLinePatchInDto, BillingRegionInDto, BillingRegionOutDto, CheckoutDomainOutDto, CheckoutInDto, CheckoutItemInDto (+70 more)

### Community 46 - "dependencies"
Cohesion: 0.07
Nodes (27): dependencies, bcrypt, cors, express, express-rate-limit, helmet, jsonwebtoken, mongoose (+19 more)

### Community 47 - "useAuth"
Cohesion: 0.13
Nodes (9): PaymentConfigOutDto, BILLING_REGIONS, BroadcastController, parseRegion(), PaymentController, sendPdf(), listPayments(), PaymentGroup (+1 more)

### Community 48 - "ProfileForm.tsx"
Cohesion: 0.03
Nodes (100): AdminDeploymentRowOutDto, DeploymentActionInDto, DeploymentBulkInDto, DeploymentBulkItemOutDto, DeploymentBulkOutDto, DeploymentChangeOutDto, DeploymentCommandOutDto, DeploymentOverridesOutDto (+92 more)

### Community 50 - "$userId.tsx"
Cohesion: 0.08
Nodes (38): ProductSummaryDto, AssignProductDto, PeriodEndSpec, ProductPeriodOutDto, UserPlanOutDto, UserProductRowOutDto, UserProductPeriodModel, EntitlementService (+30 more)

### Community 51 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 52 - "route.tsx"
Cohesion: 0.14
Nodes (23): SetWebsiteTemplateInDto, CreateTemplateCategoryDto, TemplateCategoryOutDto, TemplateGalleryOutDto, UpdateTemplateCategoryDto, TEMPLATE_TARGETS, TEMPLATE_CATEGORY_KINDS, TemplateCategoryInterface (+15 more)

### Community 53 - "devDependencies"
Cohesion: 0.06
Nodes (31): devDependencies, mongodb-memory-server, prettier, @tsconfig/node22, tsx, @types/bcrypt, @types/cors, @types/express (+23 more)

### Community 54 - "UsersAdminForm.tsx"
Cohesion: 0.09
Nodes (23): after(), BACKUPS, ChatbotScene(), DashboardScene(), DAYS, HostingScene(), NAV, ORDERS (+15 more)

### Community 55 - "index.tsx"
Cohesion: 0.09
Nodes (26): PluginSettingFieldDto, SitePluginItemOutDto, SitePluginsOutDto, UpdatePluginInDto, UploadPluginInDto, WebsitePluginInterface, websitePluginSchema, WebsitePluginStateInterface (+18 more)

### Community 56 - "$productId.tsx"
Cohesion: 0.12
Nodes (25): CreateRedeemCodesInDto, REDEEM_CODE_GROUPS, RedeemCodeGroup, RedeemCodeListOutDto, RedeemCodeOutDto, RedeemCodeUserDto, RedeemResultOutDto, REDEEM_ACTIVATIONS (+17 more)

### Community 57 - "helmet"
Cohesion: 0.13
Nodes (25): ContactDetailsForm(), AddressFields(), FIELDS, GROUP_CLASSES, CountrySelect(), PhoneInput(), DomainOwnerForm(), Command() (+17 more)

### Community 58 - "mongoose"
Cohesion: 0.09
Nodes (34): AdminDomainListOutDto, ChooseDomainInDto, DOMAIN_GROUPS, DomainGroup, DomainResultOutDto, DomainSearchOutDto, DomainTask, WebsiteDomainOutDto (+26 more)

### Community 59 - "typescript"
Cohesion: 0.12
Nodes (21): DomainPriceListOutDto, DomainPriceOutDto, DomainSettingsInDto, DomainSettingsOutDto, DomainPriceInterface, DomainPriceModel, domainPriceSchema, DEFAULT_ENDINGS (+13 more)

### Community 60 - ".toOut"
Cohesion: 0.13
Nodes (22): DashboardTours(), openMobileMenu(), PROFILE_TARGETS, welcomeSteps(), fireConfetti(), palette(), Piece, findTarget() (+14 more)

### Community 61 - "deployment.controller.ts"
Cohesion: 0.14
Nodes (10): AppConfigInterface, ContactDetails, EMPTY_CONTACT, AppConfigModel, appConfigSchema, contactSchema, AppConfigService, answering() (+2 more)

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
Cohesion: 0.14
Nodes (19): api.sh script, LegalLink(), LegalPage(), LegalSection, LegalText, OutsideLink(), SectionList(), useCurrentSection() (+11 more)

### Community 71 - "react"
Cohesion: 0.08
Nodes (26): Footer(), footerColumns(), FooterLink, CareBand(), OfferingActions(), OfferingDetail(), OfferingLink(), G (+18 more)

### Community 72 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, forceConsistentCasingInFileNames, outDir, rootDir, extends, include, src/**/*.ts, @tsconfig/node22/tsconfig.json

### Community 73 - "react-dom"
Cohesion: 0.15
Nodes (27): Bucket, buckets, deleteFile(), deleteFileIfExists(), findFile(), getBucket(), GridFsFileResult, openDownload() (+19 more)

### Community 74 - "react-hot-toast"
Cohesion: 0.02
Nodes (112): LinkTag, MetaTag, privatePage(), SeoInput, SITE_URL, isWebsiteTab(), Route, Route (+104 more)

### Community 75 - "tailwindcss"
Cohesion: 0.06
Nodes (31): ApiResponseDto, requireAdmin(), run(), uploadSingleFile(), uploadSingleImage(), adminController, autoRenewalController, broadcastController (+23 more)

### Community 76 - "register.tsx"
Cohesion: 0.12
Nodes (24): Builder, BuilderCursor(), BUILDERS, BuildFrame(), clipToFrame(), CORNERS, MOVE, offscreen() (+16 more)

### Community 77 - "env.ts"
Cohesion: 0.18
Nodes (16): checkDockerCompose(), checkEnvFile(), closest(), closingBrace(), ComposeIssue, ComposeIssueSeverity, editDistance(), Entry (+8 more)

### Community 78 - "purchase.model.ts"
Cohesion: 0.05
Nodes (53): UserDetailForm(), UserPatch, UserPurchasesForm(), GoogleButton(), GoogleMark(), GoogleCallback(), LoginForm(), LoginResponse (+45 more)

### Community 79 - "deployments.tsx"
Cohesion: 0.21
Nodes (18): badgeText(), NotificationMenu(), AppNotification, EMPTY, formatRelativeTime(), isSafeInternalLink(), listeners, loadMoreNotifications() (+10 more)

### Community 80 - "env"
Cohesion: 0.05
Nodes (48): ADDRESS_TYPES, CloudflareService, fullName(), hostname(), IngressRule, isRecord(), Json, mailRecordPayload() (+40 more)

### Community 81 - "notification.ts"
Cohesion: 0.08
Nodes (29): big, bracket(), canals, canine, chamber, chart(), digits, draw() (+21 more)

### Community 82 - "Header.tsx"
Cohesion: 0.22
Nodes (8): background_color, description, display, icons, name, short_name, start_url, theme_color

### Community 83 - "ticketImage.ts"
Cohesion: 0.12
Nodes (11): contentOf(), LLM_ERROR_CODES, LlmChatInput, LlmError, LlmErrorCode, LlmMessage, LlmRole, LlmService (+3 more)

### Community 84 - "run"
Cohesion: 0.18
Nodes (10): baseLocale, locales, modules, plugin.inlang.messageFormat, pathPattern, $schema, en, https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2.3.0/dist/index.js (+2 more)

### Community 85 - "UserError"
Cohesion: 0.22
Nodes (5): CheckoutOutDto, lineAmount(), totalAmount(), currencyOf(), PaymentService

### Community 86 - "dokploy.service.ts"
Cohesion: 0.18
Nodes (17): dokployUrl(), containersOutcome, ContainersState, deploymentOutcome, DokployCompose, DokployUnreachableError, isInStage(), isTesting() (+9 more)

### Community 87 - "index.tsx"
Cohesion: 0.05
Nodes (63): DeploymentOutDto, SetWebsiteTemplateOutDto, WebsiteStatusDto, DeploymentModel, DeploymentChangeModel, RunAction, DeploymentRunModel, DeploymentDomain (+55 more)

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
Cohesion: 0.17
Nodes (23): AdminInvoiceLineInDto, CheckoutQuoteInDto, CHECKOUT_PLACEMENTS, VARIANT_APPLY_MODES, BasketController, productIdParam(), asRecord(), parseAdminInvoiceInDto() (+15 more)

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
Cohesion: 0.17
Nodes (12): AdminDomainOutDto, DomainBoughtInDto, DomainModel, notifyOwner(), flagsOf(), dashboardLink(), dateText(), DomainService (+4 more)

### Community 104 - "NotificationService"
Cohesion: 0.19
Nodes (16): AdminCustomAppResourceOutDto, CreateCustomAppInDto, CustomAppResourceInDto, CustomAppResourceOutDto, CustomAppResourceState, SetResourceInDto, UpdateCustomAppInDto, DokployProjectOutDto (+8 more)

### Community 105 - ".sendOtp"
Cohesion: 0.12
Nodes (54): both(), cat(), curly(), double(), eye(), mir(), mouth(), rabbit() (+46 more)

### Community 106 - ".updateContact"
Cohesion: 0.12
Nodes (14): age, burger, calm, child, clinic, cut, details, head (+6 more)

### Community 107 - "deploymentCommand.ts"
Cohesion: 0.38
Nodes (4): commandComposeFile(), literal(), SCRIPT, CommandService

### Community 108 - "payment.ts"
Cohesion: 0.13
Nodes (15): TicketMessageModel, router, busyTicket(), kinds(), makeProduct(), makeUser(), png(), Reply (+7 more)

### Community 109 - "n8n hosting product"
Cohesion: 0.33
Nodes (5): Data and deletion, Deployment, Limits per customer, n8n hosting product, Variables

### Community 110 - "ListPagination.tsx"
Cohesion: 0.06
Nodes (80): FILTERS, State, AudienceType, Preview, ProductMatch, Line, EndChoice, State (+72 more)

### Community 111 - "HeroSection.tsx"
Cohesion: 0.10
Nodes (13): burger, calm, counts, DAYS, details, guess, head, hours (+5 more)

### Community 112 - "ticket.route.ts"
Cohesion: 0.26
Nodes (14): findPublicFile(), openPublicDownload(), router, formatIdr(), formatMoney(), emailItems(), FALLBACK_LOGO, invoicePageUrl() (+6 more)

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
Cohesion: 0.20
Nodes (10): UnreadDot(), useUnreadTickets(), AccountMenu(), DashboardMenu(), Header(), ServicesMenu(), DropdownMenuSeparator(), useBasketCount() (+2 more)

### Community 122 - "deployment.controller.ts"
Cohesion: 0.06
Nodes (16): AutoRenewalController, CustomAppController, NotificationController, notificationController, regionForRequest(), regionOut(), withUser(), ProductController (+8 more)

### Community 123 - "websiteTemplate.test.ts"
Cohesion: 0.22
Nodes (10): CustomAppInterface, DOKPLOY_RESOURCE_TYPES, CustomAppModel, customAppSchema, resourceSchema, isOwnCustomApp(), renewLink(), checked() (+2 more)

### Community 125 - "migrateVariants.ts"
Cohesion: 0.24
Nodes (3): FRAME_ANCESTORS, router, TemplateDemoService

### Community 128 - "vite.config.ts"
Cohesion: 0.50
Nodes (3): config, PUBLIC_PAGES, urlPatterns

### Community 129 - "ticket.dto.ts"
Cohesion: 0.04
Nodes (93): variant(), checkDeployment(), DeploymentDraft, DeploymentFields(), EMPTY_DEPLOYMENT, fieldElementId(), focusField(), IssueRow() (+85 more)

### Community 131 - "entitlement.service.ts"
Cohesion: 0.15
Nodes (24): cleanPath(), DemoFileKind, isAssetPath(), kindOf(), linksIn(), moveBelow(), inTurn(), last (+16 more)

### Community 132 - "Instatic website"
Cohesion: 0.25
Nodes (7): Addresses, Before the first sale, Data, Instatic website, Moving to several websites, Several websites per customer, What a deploy does

### Community 133 - "CLAUDE.md"
Cohesion: 0.50
Nodes (3): 🌍 Always-Apply Rules (Global Context), 🎯 Auto-Select Rules (File-Specific), Project Notes

### Community 134 - "pdfkit"
Cohesion: 0.60
Nodes (3): CheckoutQuoteOutDto, BasketModel, BasketService

### Community 135 - ".updateContact"
Cohesion: 0.08
Nodes (30): PurchaseOutDto, PURCHASE_SOURCES, PurchaseInterface, PurchaseSource, PurchaseModel, purchaseSchema, AlreadyOwnedError, isDuplicateKeyError() (+22 more)

### Community 136 - "$productId.tsx"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 137 - "callback.tsx"
Cohesion: 0.23
Nodes (9): connectDatabase(), main(), STYLES, Change, changes, main(), missing, collections (+1 more)

### Community 138 - "pricing.tsx"
Cohesion: 0.08
Nodes (17): PricingGrid(), validateAuthSearch(), absoluteUrl(), jsonLd(), languageAlternates(), seo(), Route, Route (+9 more)

### Community 139 - "ticket.close.test.ts"
Cohesion: 0.36
Nodes (5): EmailDomainInterface, daysUntil(), renewalStep, canPay(), dateText()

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
Nodes (18): seed(), TABS, g(), garis(), logo(), r(), S, svg() (+10 more)

### Community 146 - "autoRenewal.service.ts"
Cohesion: 0.26
Nodes (5): DomainAdminController, DomainController, parseSlot(), parseDomainGroup(), parseSearchText()

### Community 147 - "autoRenewal.service.test.ts"
Cohesion: 0.17
Nodes (8): burger, calm, details, head, open, picture, shop, week

### Community 148 - "AppConfigService"
Cohesion: 0.22
Nodes (9): browser, code, here, [out, ...names], profile, run(), send(), wait (+1 more)

### Community 149 - "savedCard.ts"
Cohesion: 0.13
Nodes (13): NotFound(), bootstrapBranding(), Branding, BrandingContext, BrandingContextValue, BrandingProvider(), fetchBranding(), invalidateBrandingCache() (+5 more)

### Community 150 - "kit.js"
Cohesion: 0.10
Nodes (29): AppConfigData, AppConfigForm(), CONTACT_FIELDS, ToggleRow(), Cover(), CheckoutButton(), ProductStatusBadge(), useProductAccess() (+21 more)

### Community 151 - "route.tsx"
Cohesion: 0.14
Nodes (8): AdminController, AppConfigPayload, AuthController, googleCode(), normalizeEmail(), refuse(), parseCreateAdminUserDto(), parseEmailSearchQuery()

### Community 152 - "websiteTemplate.service.ts"
Cohesion: 0.33
Nodes (5): A, b, s(), t0, w

### Community 155 - "product.controller.ts"
Cohesion: 0.12
Nodes (44): GrantPurchaseInDto, DEPLOYMENT_TYPES, DeploymentType, NOTICE_TONES, NoticeTone, PRODUCT_KINDS, SITE_SETUPS, VARIABLE_VISIBILITIES (+36 more)

### Community 156 - "callback.tsx"
Cohesion: 0.09
Nodes (21): LlmClient, NotificationMailer, SendNotificationOptions, imagePath(), IncomingImage, isUnread(), MessageDoc, Photo (+13 more)

### Community 157 - "hostinger.service.ts"
Cohesion: 0.22
Nodes (7): SavedCardInterface, SavedCardModel, savedCardSchema, SavedCardInfo, SavedCards, forgetSavedCard(), savedCardOf()

### Community 158 - "shots.js"
Cohesion: 0.25
Nodes (7): b, [mods, ...A], need, out, s(), t0, w

### Community 159 - "reset-password.tsx"
Cohesion: 0.33
Nodes (12): bend(), drawPieces(), edged(), fillOf(), item(), num(), pathOf(), PILE (+4 more)

### Community 160 - "logger.ts"
Cohesion: 0.60
Nodes (4): answered(), answers(), sleep(), waitUntilAnswering()

### Community 161 - "product.variants.ts"
Cohesion: 0.10
Nodes (17): A, b, s(), t0, w, A, b, s() (+9 more)

### Community 162 - "normalizeImage"
Cohesion: 0.18
Nodes (8): burger, details, head, now, open, picture, shop, week

### Community 163 - "ticketImage.ts"
Cohesion: 0.25
Nodes (4): BODY, create(), SITE, RenderedFile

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
Cohesion: 0.48
Nodes (3): messageOf(), WebsitePluginSync, site()

### Community 169 - "app-config.tsx"
Cohesion: 0.12
Nodes (15): camera, card, d, g, go(), H, k, N (+7 more)

### Community 170 - "autoRenewal.rules.ts"
Cohesion: 0.33
Nodes (5): A, b, s(), t0, w

### Community 171 - "item"
Cohesion: 0.67
Nodes (3): UserInterface, Express, Request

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
Cohesion: 0.06
Nodes (38): EmailDelivery, InAppDelivery, ReadAllOutDto, SendNotificationInDto, UnreadCountOutDto, NOTIFICATION_CHANNELS, NotificationChannels, NotificationInterface (+30 more)

### Community 184 - "index.tsx"
Cohesion: 0.38
Nodes (4): ChangeAppLogoInput, ALLOWED_FORMATS, NormalizedImage, normalizeImage()

### Community 185 - "app.js"
Cohesion: 0.13
Nodes (9): burger, calm, details, gym, head, open, share, today (+1 more)

### Community 186 - "make.mjs"
Cohesion: 0.28
Nodes (13): app, drawings, E, group(), here, hero(), label(), last() (+5 more)

### Community 187 - "app.js"
Cohesion: 0.14
Nodes (12): burger, calm, clamp, details, ease(), head, measureAll, picture (+4 more)

### Community 189 - "ticket.controller.ts"
Cohesion: 0.27
Nodes (13): endRecordAt(), find(), readZipEntry(), isRecord(), parseAssignPluginInDto(), parseInstallPluginInDto(), parsePluginSettingsInDto(), parsePluginZip() (+5 more)

### Community 190 - "app.js"
Cohesion: 0.14
Nodes (8): burger, contoh, isi(), kabar, KATA, menu, simpan, tombol

### Community 191 - "run.mjs"
Cohesion: 0.17
Nodes (16): ChangeWebsiteAddressInDto, UpdateDeploymentOverridesInDto, UpdateDeploymentValuesInDto, BULK_ACTIONS, RUN_ACTIONS, DeploymentController, productIdOf(), slotOfRequest() (+8 more)

### Community 192 - "app.js"
Cohesion: 0.15
Nodes (8): burger, facts, head, opened, pictures, plan, share, topic

### Community 193 - "autoRenewal.service.test.ts"
Cohesion: 0.25
Nodes (14): asRecord(), block(), line(), parseContactDetails(), cleanBody(), cleanSubject(), first(), length() (+6 more)

### Community 194 - "OfferingVisual.tsx"
Cohesion: 0.09
Nodes (19): InstagramMark(), MarkProps, WhatsAppMark(), ContactDetailsView(), Row, rowsOf(), EDGES, Node() (+11 more)

### Community 198 - "print.py"
Cohesion: 0.31
Nodes (8): grade(), natural(), Cuts a bake out of a photo, in its own colours, for the flat printed ground., cut(), dots(), make(), ramp(), Cuts a bake out of a photo and prints it in the bakery's two inks.      python p

### Community 199 - "PanelTour.tsx"
Cohesion: 0.06
Nodes (35): PluginSettingValue, SitePluginDto, ACCOUNT_STATES, Content, DEFAULT_RETRY, InstaticAccountState, InstaticBootstrapResult, InstaticCustomerState (+27 more)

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
Cohesion: 0.03
Nodes (117): NotificationOutDto, NotificationPageOutDto, SendNotificationResult, cloudflareTunnelId(), dokployStage, env, isDevelopmentBuild(), isLocalHost() (+109 more)

### Community 206 - "stills.mjs"
Cohesion: 0.25
Nodes (5): cube, groups, hero, near, sun

### Community 212 - "terms.tsx"
Cohesion: 0.18
Nodes (8): HASH, googleOAuth, GoogleProfile, ISSUERS, readIdToken(), AccessTokenPayload, signAccessToken(), verifyAccessToken()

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
Cohesion: 0.10
Nodes (16): PaymentRecord, basket, DOMAIN, ONE, oneTime, paid(), pendingProvider(), recording() (+8 more)

### Community 264 - "auto-renewals.tsx"
Cohesion: 0.44
Nodes (6): EMAIL, parseOwner(), normalizeFullName(), normalizePhone(), parsePostalAddress(), parseText()

### Community 269 - "new.tsx"
Cohesion: 0.33
Nodes (5): A, b, s(), t0, w

## Knowledge Gaps
- **2289 isolated node(s):** `api.sh script`, `head`, `burger`, `calm`, `shop` (+2284 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **54 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `purchase.service.ts` to `ticket.dto.ts`, `widget.dto.ts`, `app-config.tsx`, `package.json`, `index.tsx`, `kit.js`, `AuthController`, `brandingContext.tsx`, `UsersAdminForm.tsx`, `helmet`, `.toOut`, `OfferingVisual.tsx`, `lucide-react`, `react`, `register.tsx`, `purchase.model.ts`, `deployments.tsx`, `ListPagination.tsx`, `$productId.tsx`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Why does `halamanKelas()` connect `template.ts` to `parseApiKeyId`, `product.variants.ts`, `appConfig.controller.ts`, `run.mjs`, `app-config.tsx`, `.sendOtp`, `register.tsx`, `route.tsx`, `UsersAdminForm.tsx`, `index.tsx`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Why does `p()` connect `route.tsx` to `appConfig.controller.ts`, `otp.service.ts`, `.sendOtp`, `render.mjs`, `template.ts`, `$userId.tsx`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **What connects `api.sh script`, `head`, `burger` to the rest of the system?**
  _2289 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mcp.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12173913043478261 - nodes in this community are weakly interconnected._
- **Should `parseApiKeyId` be split into smaller, more focused modules?**
  _Cohesion score 0.11619718309859155 - nodes in this community are weakly interconnected._
- **Should `utils.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11182795698924732 - nodes in this community are weakly interconnected._