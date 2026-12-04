# UGC.AI Features

UGC.AI (branded as Genify AI in parts of the interface) helps creators generate product imagery and short-form videos, then manage and share that content.

## AI content creation

- Upload a product image and a model image to create an in-context product image.
- Add a project name, product name and description, a text prompt, and choose a portrait (9:16) or landscape (16:9) aspect ratio.
- Generate an image with Gemini, then optionally generate a short video from that image with Veo.
- View generation progress and status, preview images and videos, and download generated media.
- Review, delete, publish, and unpublish projects in **My Generations**.
- Remix a published project: its product details, prompt, aspect ratio, and narration text are used as a starting point; upload new product and model images for the new generation.
- Image generation costs 5 credits and video generation costs 10 credits. The app displays the credit balance and checks it before starting generation.

## Results, narration, and captions

- View generated media and project details on the result page.
- Optionally add a narration script and generate an audio preview with a selected voice agent.
- Edit and save captions for a project, or export them as an SRT subtitle file.
- View a project's view, like, and bookmark counts.
- Share projects with a shareable link, the device's native share dialog, or WhatsApp, Telegram, X, and Facebook.

## Community

- Browse published projects in a community gallery.
- Search by project, product, description, or creator; filter by aspect ratio; and sort by recent or popular.
- Like published projects and see like counts.
- Bookmark videos and organize saved projects into named collections.
- View creator profiles, their public videos, follower/following counts, and verification badges; follow or unfollow creators.
- Comment on Reels and repost or remove a repost of a Reel.
- Open a share page for a published project. Views are recorded when the published project is opened.

## Reels

- Browse a full-screen, vertically scrolling video feed; videos play as they enter view.
- Publish one of your generated videos as a Reel.
- Play or pause, mute or unmute, and double-click to like a Reel.
- Comment, like, repost, and share Reels.
- Download Reels in 480p. Eligible Pro or Premium subscribers can also download in 1080p.

## Accounts, credits, and plans

- Sign in and sign up with Clerk.
- Check the current credit balance from the navigation bar.
- View subscription options through Clerk's pricing table.
- Clerk webhooks synchronize user profiles and subscription state and apply credits for supported paid-plan payments.
- Access to 1080p Reel downloads is based on subscription entitlement.

## Creator verification and administration

- Authorized administrators can search user accounts and grant or remove the verified creator badge.
- Verified badges appear on creator profiles, community cards, and Reel comments.
- Admin routes are protected by server-side administrator access checks.

## Voice-agent availability

The generator includes optional narration-script and audio-preview controls. The codebase also contains a voice-agent manager for creating, editing, and deleting agents; selecting premade voices; adjusting pitch and speed; testing narration; and cloning a voice from an audio sample.

**Availability note:** The `/tools` voice-agent page currently displays an “Under Development” lock overlay, so the manager is not presently available through the normal interface.

## Other pages

- Landing page with product overview, feature and pricing sections, FAQs, testimonials, and calls to action.
- Privacy policy page.

## Implementation overview

- React and TypeScript frontend served by Vite.
- Express and TypeScript API with Clerk authentication.
- PostgreSQL data managed with Prisma.
- Gemini and Veo for image/video generation; Cloudinary for media storage and video delivery.
- Speech generation uses configured Hugging Face, ElevenLabs, and Google TTS integrations.

## Account settings and controls

The application includes a settings page covering appearance, AI defaults, creator profile controls, privacy and security, notifications, billing, storage, connected services, and support. Settings are persisted per account. The following notes distinguish working features from controls that still need a configured provider or additional product work.

### Appearance and personalization

- Theme selection: light, dark, or system.
- Custom dashboard accent color.
- Language preference (English or Hindi; translations are not yet available).
- Compact or comfortable dashboard layout.
- Default generation aspect ratio (9:16 or 16:9).
- Preferred generation quality.
- Reduced-motion option to limit nonessential animation.

Theme, accent, layout density, reduced motion, and default aspect ratio are available in Settings.

### AI generation preferences

- Preferred default image model and video model.
- Default image quality (standard or HD) and video quality (480p, 720p, or 1080p).
- Preferred video duration.
- Default voice agent, voice speed, and voice pitch.
- Option to automatically generate captions.
- Option to automatically save generations.
- Only the currently configured Gemini and Veo models are selectable; user-managed provider credentials are deferred.

### Privacy and security

- Clerk provides the account, password, authentication, and session controls embedded in Settings; exact options depend on Clerk configuration.
- Public/private creator profile, follower/comment/repost/download controls, and blocked-account management.
- JSON account-data export and account deletion through Clerk with server-side cleanup.
- Activity-status preference is stored, but a live online/offline indicator is not implemented.

### Notifications

Let users enable or disable notifications for completed and failed generations, new followers, likes, comments, reposts, product updates, promotional emails, low credit balances, and subscription reminders.

In-app notifications are stored for supported generation and social events. Email and browser-push preferences are present, but delivery providers are not configured.

### Subscription and billing

Potential account and billing controls:

- Current plan and available-credit balance.
- Purchase additional credits and upgrade a subscription.
- Manage recurring payments, cancel a subscription, and manage payment methods.
- Billing history and downloadable PDF invoices.
- Credit usage and transaction history.

Settings shows the current plan, available credits, credit transaction history, and subscription history. Clerk provides subscription/payment controls where configured. There is no separate credit top-up product or downloadable invoice integration.

### Creator settings

- Customize creator profile details, including a bio, portfolio URL, and social links.
- Choose public or private profile visibility.
- Enable or disable followers, comments, reposts, and video downloads.
- Set default publishing visibility.
- Display creator verification status.
- Add Instagram, YouTube, TikTok, and website links to creator profiles.

Creator bio, portfolio/social links, visibility, interaction preferences, and download controls are available. Verification remains administrator-managed.

### Storage and media settings

- Show tracked storage usage (older media sizes are not backfilled).
- Set default media/export quality and format (MP4, PNG, or JPG).
- Automatically clean up expired unsaved generations when settings, storage, or export data is requested.
- Manage previously generated media.
- Optionally add a UGC.AI watermark to image and video downloads.
- Expose browser download preferences where supported.

### Connected services

The settings page reports and allows enabling/disabling the app-configured speech services:

- Personal Google OAuth, cloud storage, and social-media connections are not configured.
- User-managed API keys are deferred; provider credentials remain server-side.

Any future API key feature must keep secret keys encrypted and must never expose them in frontend responses.

### Help and support

- Support, bug, and feature-request tickets can be submitted and viewed by the account owner.
- FAQs are on the home page and the privacy policy is published.
- Terms are not yet published. The application version is shown in Settings.

### Remaining work and limitations

- Add Hindi translations, a live activity indicator, email and browser-push delivery, and support-ticket administration.
- Publish reviewed terms and conditions.
- Add credit top-ups, downloadable invoices, and any billing controls not exposed by the configured Clerk components.
- Add personal OAuth integrations only if they are later approved; user-managed API keys remain intentionally deferred.
- Storage totals cover tracked media only, and temporary-file cleanup is lazy rather than scheduled.

### Settings navigation

```text
SETTINGS

GENERAL
  Account
  Appearance
  Language & Region

AI PREFERENCES
  Image Generation
  Video Generation
  Voice & Captions

CREATOR
  Creator Profile
  Privacy & Visibility
  Social Integrations

ACCOUNT & SECURITY
  Security
  Notifications
  Connected Devices

BILLING
  Subscription
  Credits & Usage
  Payment History

SUPPORT
  Help Center
  Contact Support
  About UGC.AI
```

