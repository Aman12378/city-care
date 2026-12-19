# Nagrik Register - Project Technical Dossier

**Course:** MCA Project Report BMC 353
**Document purpose:** Exact technical facts extracted from the current project codebase
**Current implementation status:** Static frontend with an in-browser mock API

## 1. Project Overview and Purpose

### 1.1 Project Name

**Nagrik Register**

### 1.2 Tagline and Headline

- README tagline: **“An independent public register for civic complaints in India.”**
- Home-page headline: **“Anyone can file a complaint. We check whether it got fixed.”**
- Supporting description: The platform reports civic problems, routes them to the correct authority, keeps cases open on a public record, and requires photographic proof before any closure is accepted.

### 1.3 Problem Statement

Government portals generally allow citizens to submit complaints and authorities to close cases. The project addresses the gap between filing and actual resolution by maintaining a public civic ledger.

The system is designed to:

- File citizen reports.
- Attach photographs and location information.
- Display a unique public reference for every report.
- Identify the relevant authority.
- Escalate unresolved issues.
- Record the number of days a report remains open.
- Require field proof before accepting a closure.
- Record resident approval or dispute.
- Preserve a permanent, append-only-style case history.

### 1.4 Target Users

- Indian citizens reporting civic issues.
- Residents checking public reports.
- Residents supporting existing reports.
- Residents submitting proof that an issue was fixed or is still broken.
- Account holders tracking their submitted reports.
- Citizens viewing emergency helplines.
- Journalists and researchers checking public scorecards.
- Authorities and departments receiving routed grievances.

---

## 2. Tech Stack and Folder Structure

### 2.1 Technologies

| Area | Technology |
|---|---|
| Markup | HTML5 |
| Styling | CSS3 |
| Client logic | JavaScript |
| JavaScript architecture | Classic scripts sharing one global scope |
| Routing | Hash-based SPA routing |
| DOM rendering | `document.querySelector()`, `innerHTML` |
| Graphics | HTML Canvas 2D |
| Theme handling | CSS variables and `data-theme` |
| Maps | Styled grid placeholder; Leaflet or Google Maps is planned |
| Browser location | Geolocation API |
| File handling | File input and browser object URLs |
| Fonts | Google Fonts |
| Database design | MySQL 8.0+, InnoDB |
| Character set | utf8mb4 |
| Collation | utf8mb4_0900_ai_ci |
| Spatial support | MySQL POINT and GEOMETRY with SRID 4326 |
| Backend integration | Boomi REST API, documented in configuration |
| Media storage | Google Drive/S3/R2/local as documented in the schema |
| Authentication design | OTP, JWT and refresh session concept |
| Local mock backend | JavaScript mock API |
| Development server | Python `http.server` |

There is no framework, bundler, package manifest, build step or Python/backend source file in the current project.

### 2.2 Script Loading Order

The scripts must be loaded in this exact order:

```html
<script src="assets/js/01-config.js"></script>
<script src="assets/js/02-mock-api.js"></script>
<script src="assets/js/03-core.js"></script>
<script src="assets/js/04-pages.js"></script>
<script src="assets/js/05-router.js"></script>
```

### 2.3 External Resources

| Resource | Purpose |
|---|---|
| Google Fonts | Bricolage Grotesque, Noto Sans, IBM Plex Mono |
| Wikimedia Commons | Demo civic and category images |
| CPGRAMS | `https://pgportal.gov.in/` |
| MCD 311 | `https://mcdonline.nic.in/` |
| Browser tel protocol | Direct telephone calls |
| Browser geolocation | GPS coordinate capture |
| Browser clipboard | Copy report link, reference and coordinates |

### 2.4 Complete Directory Tree

```text
nagrik-register/
├── README.md
├── index.html
├── schema.sql
└── assets/
    ├── css/
    │   └── styles.css
    └── js/
        ├── 01-config.js
        ├── 02-mock-api.js
        ├── 03-core.js
        ├── 04-pages.js
        └── 05-router.js
```

---

## 3. Database and Data Structures

## 3.1 `schema.sql`

The database design contains:

- One geography hierarchy: State → District → ULB → Ward.
- Category and departmental routing tables.
- Identity, PII, OTP and session tables.
- Media asset and media-link tables.
- Report and support tables.
- Cluster and audit-event tables.
- Escalation and official-response tables.
- Verification records.
- Moderation and rate-limit tables.
- Notification outbox.
- Daily area statistics.
- Data-subject/export-erasure requests.

### Geography

#### `geo_state`

| Column | Type | Constraint |
|---|---|---|
| `id` | SMALLINT UNSIGNED AUTO_INCREMENT | Primary key |
| `code` | VARCHAR(8) NOT NULL | Unique `uk_state_code` |
| `name` | VARCHAR(100) NOT NULL | |
| `name_hi` | VARCHAR(100) NULL | |

#### `geo_district`

| Column | Type | Constraint |
|---|---|---|
| `id` | MEDIUMINT UNSIGNED AUTO_INCREMENT | Primary key |
| `state_id` | SMALLINT UNSIGNED NOT NULL | Foreign key to `geo_state(id)` |
| `lgd_code` | VARCHAR(16) NULL | |
| `name` | VARCHAR(120) NOT NULL | |

#### `geo_ulb`

| Column | Type | Constraint |
|---|---|---|
| `id` | MEDIUMINT UNSIGNED AUTO_INCREMENT | Primary key |
| `district_id` | MEDIUMINT UNSIGNED NOT NULL | Foreign key to `geo_district(id)` |
| `lgd_code` | VARCHAR(16) NULL | |
| `name` | VARCHAR(160) NOT NULL | |
| `ulb_type` | ENUM(corporation,council,panchayat,cantonment,other) | Default `other` |
| `routing_tier` | TINYINT UNSIGNED NOT NULL | Default 0 |
| `open311_endpoint` | VARCHAR(255) NULL | |
| `boundary` | GEOMETRY SRID 4326 NULL | Spatial index |

Routing tiers in the schema:

- `0`: record
- `1`: escalation assistance
- `2`: direct routing

#### `geo_ward`

| Column | Type | Constraint |
|---|---|---|
| `id` | INT UNSIGNED AUTO_INCREMENT | Primary key |
| `ulb_id` | MEDIUMINT UNSIGNED NOT NULL | Foreign key to `geo_ulb(id)` |
| `ward_no` | VARCHAR(16) NOT NULL | |
| `name` | VARCHAR(160) NULL | |
| `zone` | VARCHAR(120) NULL | |
| `boundary` | GEOMETRY SRID 4326 NULL | Spatial index |

Unique key:

```text
(ulb_id, ward_no)
```

### Categories and Routing

#### `category`

| Column | Type | Constraint |
|---|---|---|
| `id` | SMALLINT UNSIGNED AUTO_INCREMENT | Primary key |
| `parent_id` | SMALLINT UNSIGNED NULL | Foreign key to `category(id)` |
| `slug` | VARCHAR(64) NOT NULL | Unique |
| `name_en` | VARCHAR(120) NOT NULL | |
| `name_hi` | VARCHAR(120) NULL | |
| `requires_photo` | TINYINT(1) NOT NULL | Default 1 |
| `is_public_default` | TINYINT(1) NOT NULL | Default 1 |
| `default_sla_days` | SMALLINT UNSIGNED NOT NULL | Default 21 |
| `dedupe_radius_m` | SMALLINT UNSIGNED NOT NULL | Default 75 |
| `recurrence_window_d` | SMALLINT UNSIGNED NOT NULL | Default 90 |
| `is_active` | TINYINT(1) NOT NULL | Default 1 |
| `sort_order` | SMALLINT NOT NULL | Default 0 |

#### `department`

| Column | Type | Constraint |
|---|---|---|
| `id` | MEDIUMINT UNSIGNED AUTO_INCREMENT | Primary key |
| `ulb_id` | MEDIUMINT UNSIGNED NULL | Index |
| `state_id` | SMALLINT UNSIGNED NULL | Index |
| `name` | VARCHAR(200) NOT NULL | |
| `level` | ENUM(central,state,district,ulb) NOT NULL | |
| `cpgrams_code` | VARCHAR(64) NULL | |
| `contact_email` | VARCHAR(255) NULL | |
| `contact_phone` | VARCHAR(32) NULL | |

#### `routing_rule`

| Column | Type | Constraint |
|---|---|---|
| `id` | INT UNSIGNED AUTO_INCREMENT | Primary key |
| `category_id` | SMALLINT UNSIGNED NOT NULL | Foreign key to `category(id)` |
| `ulb_id` | MEDIUMINT UNSIGNED NULL | |
| `state_id` | SMALLINT UNSIGNED NULL | |
| `department_id` | MEDIUMINT UNSIGNED NOT NULL | Foreign key to `department(id)` |
| `escalation_channel` | ENUM(cpgrams,open311,email,app_deeplink,manual) | Default cpgrams |
| `channel_config` | JSON NULL | |
| `sla_days` | SMALLINT UNSIGNED NULL | |
| `priority` | TINYINT UNSIGNED NOT NULL | Default 100 |
| `is_active` | TINYINT(1) NOT NULL | Default 1 |

Lower `priority` values are intended to win routing lookup precedence.

### Identity

#### `app_user`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `public_id` | CHAR(36) NOT NULL | Unique |
| `mobile_hash` | CHAR(64) NOT NULL | Unique |
| `display_name` | VARCHAR(60) NULL | |
| `default_anonymous` | TINYINT(1) NOT NULL | Default 0 |
| `preferred_lang` | CHAR(2) NOT NULL | Default en |
| `trust_score` | DECIMAL(5,2) NOT NULL | Default 50.00 |
| `reports_verified_ok` | INT UNSIGNED NOT NULL | Default 0 |
| `reports_rejected` | INT UNSIGNED NOT NULL | Default 0 |
| `status` | ENUM(active,restricted,blocked,deleted) | Default active |
| `created_at` | DATETIME(3) | Default current timestamp |
| `last_active_at` | DATETIME(3) NULL | |

#### `user_pii`

| Column | Type | Constraint |
|---|---|---|
| `user_id` | BIGINT UNSIGNED NOT NULL | Primary key and foreign key |
| `mobile_enc` | VARBINARY(255) NOT NULL | |
| `email_enc` | VARBINARY(255) NULL | |
| `updated_at` | DATETIME(3) | Current timestamp, on update current timestamp |

It has `ON DELETE CASCADE` from `app_user`.

#### `auth_otp`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `mobile_hash` | CHAR(64) NOT NULL | |
| `code_hash` | CHAR(64) NOT NULL | |
| `attempts` | TINYINT UNSIGNED NOT NULL | Default 0 |
| `expires_at` | DATETIME(3) NOT NULL | |
| `consumed_at` | DATETIME(3) NULL | |
| `request_ip_hash` | CHAR(64) NULL | |
| `created_at` | DATETIME(3) NOT NULL | Default current timestamp |

Lookup index:

```text
(mobile_hash, expires_at)
```

#### `user_session`

| Column | Type | Constraint |
|---|---|---|
| `id` | CHAR(36) NOT NULL | Primary key |
| `user_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `app_user(id)` |
| `refresh_hash` | CHAR(64) NOT NULL | |
| `user_agent` | VARCHAR(255) NULL | |
| `issued_at` | DATETIME(3) | Default current timestamp |
| `expires_at` | DATETIME(3) NOT NULL | |
| `revoked_at` | DATETIME(3) NULL | |

It has `ON DELETE CASCADE` from `app_user`.

#### `consent_record`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `user_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `app_user(id)` |
| `purpose` | VARCHAR(64) NOT NULL | |
| `granted` | TINYINT(1) NOT NULL | |
| `policy_version` | VARCHAR(16) NOT NULL | |
| `recorded_at` | DATETIME(3) NOT NULL | Default current timestamp |

### Media

#### `media_asset`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `public_id` | CHAR(36) NOT NULL | Unique |
| `uploaded_by` | BIGINT UNSIGNED NULL | |
| `storage_provider` | ENUM(gdrive,s3,r2,local) | Default gdrive |
| `storage_key` | VARCHAR(512) NOT NULL | |
| `storage_path` | VARCHAR(512) NULL | |
| `variant` | ENUM(original,public,thumb) | Default original |
| `parent_asset_id` | BIGINT UNSIGNED NULL | |
| `mime_type` | VARCHAR(64) NOT NULL | |
| `byte_size` | INT UNSIGNED NOT NULL | |
| `width_px` | SMALLINT UNSIGNED NULL | |
| `height_px` | SMALLINT UNSIGNED NULL | |
| `sha256` | CHAR(64) NOT NULL | Duplicate detection |
| `exif_captured_at` | DATETIME(3) NULL | |
| `exif_lat` | DECIMAL(10,7) NULL | |
| `exif_lng` | DECIMAL(10,7) NULL | |
| `exif_stripped` | TINYINT(1) NOT NULL | Default 0 |
| `blur_applied` | TINYINT(1) NOT NULL | Default 0 |
| `scan_status` | ENUM(pending,clean,flagged,rejected) | Default pending |
| `created_at` | DATETIME(3) | Default current timestamp |
| `deleted_at` | DATETIME(3) NULL | |

#### `media_link`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `asset_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `media_asset(id)` |
| `owner_type` | ENUM(report,verification,escalation,official_response) | |
| `owner_id` | BIGINT UNSIGNED NOT NULL | |
| `sort_order` | TINYINT UNSIGNED NOT NULL | Default 0 |

Unique key:

```text
(owner_type, owner_id, asset_id)
```

### Reports

#### `report`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `public_ref` | VARCHAR(20) NOT NULL | Unique |
| `reporter_id` | BIGINT UNSIGNED NULL | Foreign key to `app_user(id)` |
| `category_id` | SMALLINT UNSIGNED NOT NULL | Foreign key to `category(id)` |
| `title` | VARCHAR(160) NULL | |
| `description` | TEXT NULL | |
| `description_lang` | CHAR(2) NOT NULL | Default en |
| `location` | POINT SRID 4326 NOT NULL | Spatial key |
| `lat` | DECIMAL(10,7) NOT NULL | |
| `lng` | DECIMAL(10,7) NOT NULL | |
| `accuracy_m` | SMALLINT UNSIGNED NULL | |
| `geohash7` | CHAR(7) NOT NULL | Dedupe prefilter |
| `address_text` | VARCHAR(300) NULL | |
| `state_id` | SMALLINT UNSIGNED NULL | |
| `district_id` | MEDIUMINT UNSIGNED NULL | |
| `ulb_id` | MEDIUMINT UNSIGNED NULL | |
| `ward_id` | INT UNSIGNED NULL | |
| `status` | ENUM(draft,pending_moderation,open,escalated,claimed_fixed,verified_fixed,verified_broken,recurring,rejected,withdrawn) | Default draft |
| `visibility` | ENUM(public,private,redacted) | Default public |
| `is_anonymous` | TINYINT(1) NOT NULL | Default 0 |
| `cluster_id` | BIGINT UNSIGNED NULL | |
| `duplicate_of_id` | BIGINT UNSIGNED NULL | |
| `support_count` | INT UNSIGNED NOT NULL | Default 0 |
| `verify_fixed_ct` | INT UNSIGNED NOT NULL | Default 0 |
| `verify_broken_ct` | INT UNSIGNED NOT NULL | Default 0 |
| `media_count` | TINYINT UNSIGNED NOT NULL | Default 0 |
| `recurrence_count` | SMALLINT UNSIGNED NOT NULL | Default 0 |
| `sla_due_at` | DATETIME(3) NULL | |
| `first_escalated_at` | DATETIME(3) NULL | |
| `resolved_at` | DATETIME(3) NULL | |
| `created_at` | DATETIME(3) | Default current timestamp |
| `updated_at` | DATETIME(3) | On update current timestamp |
| `deleted_at` | DATETIME(3) NULL | |

`reporter_id` uses `ON DELETE SET NULL`.

#### `report_support`

| Column | Type | Constraint |
|---|---|---|
| `report_id` | BIGINT UNSIGNED NOT NULL | Composite primary key, foreign key |
| `user_id` | BIGINT UNSIGNED NOT NULL | Composite primary key, foreign key |
| `created_at` | DATETIME(3) NOT NULL | Default current timestamp |

Both foreign keys use `ON DELETE CASCADE`.

#### `report_cluster`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `category_id` | SMALLINT UNSIGNED NOT NULL | |
| `ulb_id` | MEDIUMINT UNSIGNED NULL | |
| `centroid` | POINT SRID 4326 NOT NULL | Spatial key |
| `member_count` | INT UNSIGNED NOT NULL | Default 0 |
| `first_reported_at` | DATETIME(3) NOT NULL | |
| `last_reported_at` | DATETIME(3) NOT NULL | |
| `label` | VARCHAR(200) NULL | |

### Audit Trail

#### `report_event`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `report_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `report(id)` |
| `seq_no` | INT UNSIGNED NOT NULL | |
| `event_type` | VARCHAR(48) NOT NULL | |
| `from_status` | VARCHAR(24) NULL | |
| `to_status` | VARCHAR(24) NULL | |
| `actor_type` | ENUM(citizen,moderator,system,authority) | |
| `actor_id` | BIGINT UNSIGNED NULL | |
| `payload` | JSON NULL | |
| `prev_hash` | CHAR(64) NULL | |
| `row_hash` | CHAR(64) NOT NULL | |
| `occurred_at` | DATETIME(3) | Default current timestamp |

Unique key:

```text
(report_id, seq_no)
```

### Escalation

#### `escalation`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `report_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `report(id)` |
| `tier` | TINYINT UNSIGNED NOT NULL | Default 1 |
| `channel` | ENUM(cpgrams,open311,email,app_deeplink,rti,manual) | |
| `department_id` | MEDIUMINT UNSIGNED NULL | |
| `routing_rule_id` | INT UNSIGNED NULL | |
| `external_ref` | VARCHAR(64) NULL | |
| `external_url` | VARCHAR(500) NULL | |
| `submitted_by` | ENUM(citizen,platform) | Default citizen |
| `submitted_payload` | JSON NULL | |
| `filed_at` | DATETIME(3) NULL | |
| `ack_at` | DATETIME(3) NULL | |
| `sla_due_at` | DATETIME(3) NULL | |
| `sla_breached` | TINYINT(1) NOT NULL | Default 0 |
| `outcome` | ENUM(pending,acknowledged,responded,closed_by_authority,no_response,rejected) | Default pending |
| `created_at` | DATETIME(3) | Default current timestamp |

#### `official_response`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `escalation_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `escalation(id)` |
| `response_text` | TEXT NULL | |
| `claims_resolved` | TINYINT(1) NOT NULL | Default 0 |
| `source` | ENUM(portal,email,sms,citizen_uploaded,api) | |
| `received_at` | DATETIME(3) NOT NULL | |
| `recorded_at` | DATETIME(3) | Default current timestamp |

### Verification

#### `verification`

| Column | Type | Constraint |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | Primary key |
| `report_id` | BIGINT UNSIGNED NOT NULL | Foreign key to `report(id)` |
| `user_id` | BIGINT UNSIGNED NULL | Foreign key to `app_user(id)` |
| `verdict` | ENUM(fixed,still_broken,partially_fixed) | |
| `comment` | VARCHAR(500) NULL | |
| `lat` | DECIMAL(10,7) NULL | |
| `lng` | DECIMAL(10,7) NULL | |
| `distance_from_report_m` | SMALLINT UNSIGNED NULL | |
| `captured_at` | DATETIME(3) NULL | |
| `geo_check_passed` | TINYINT(1) NOT NULL | Default 0 |
| `time_check_passed` | TINYINT(1) NOT NULL | Default 0 |
| `is_reporter` | TINYINT(1) NOT NULL | Default 0 |
| `weight` | DECIMAL(4,2) NOT NULL | Default 1.00 |
| `status` | ENUM(pending,accepted,rejected) | Default pending |
| `created_at` | DATETIME(3) | Default current timestamp |

Unique key:

```text
(report_id, user_id)
```

### Operations

#### `moderation_case`

- Primary key: `id`
- `subject_type`: report, media, verification or user.
- `reason`: VARCHAR(64), with documented values spam, PII, graphic, defamatory and off_topic.
- `raised_by`: auto, citizen or moderator.
- `state`: open, actioned or dismissed.
- `action_taken`: redacted, removed or user_restricted.

#### `rate_limit_counter`

- Composite bucket key: `bucket_key`.
- Counter and window start/expiry fields.
- Used for OTP and mobile/IP abuse controls.

#### `notification_outbox`

- Primary key: `id`.
- Channels: WhatsApp, SMS, push and email.
- States: queued, sending, sent, failed and dead.
- Includes JSON payload, attempt count and provider reference.

#### `stat_daily_area`

- Composite primary key: `(stat_date, ulb_id, category_id, ward_id)`.
- Stores new, open, escalated, claimed-fixed, verified-fixed, verified-broken, recurring and SLA-breached counts.
- Stores median days to fix and dispute rate.

#### `data_request`

- Request types: export, erasure and correction.
- States: received, processing, completed and refused.
- Tracks export asset and completion time.

### 3.2 Client-Side State

No `localStorage` or `sessionStorage` is used.

```js
const state = {
  user: null,
  draft: null,
  filters: {
    q: "",
    categoryId: "",
    status: "",
    state: "",
    sort: "newest"
  }
};
```

### Draft Structure

```js
{
  step: 0,
  categoryId: null,
  lat: null,
  lng: null,
  address: "",
  area: null,
  files: [],
  title: "",
  description: "",
  anonymous: false,
  duplicates: []
}
```

### File Structure

```js
{
  name: "photo.jpg",
  size: 102400,
  type: "image/jpeg",
  url: "blob:...",
  raw: File
}
```

### Report Structure Used by the Mock API

```js
{
  ref: "NR-2026-XXXXXX",
  categoryId: 1,
  categoryName: "Roads & potholes",
  categoryIcon: "🕳",
  title: "Problem title",
  description: "Problem description",
  address: "Location address",
  state: "Delhi",
  district: "South East Delhi",
  ulb: "MCD",
  ward: "Ward 172",
  lat: 28.5679,
  lng: 77.2432,
  status: "open",
  supportCount: 0,
  mediaCount: 1,
  verifiedFixed: 0,
  verifiedBroken: 0,
  daysOpen: 0,
  createdAt: "2026-12-15T00:00:00.000Z",
  slaDueAt: "2027-01-05T00:00:00.000Z",
  externalRef: null,
  reporter: "Resident",
  mine: true
}
```

### Mock Category Structure

```js
[
  { id: 1, slug: "pothole", icon: "🕳", name: "Roads & potholes",
    desc: "Broken surface, craters, unsafe stretch", sla: 21 },
  { id: 2, slug: "streetlight", icon: "💡", name: "Streetlights",
    desc: "Dark stretch, flickering, pole damage", sla: 14 },
  { id: 3, slug: "garbage", icon: "🗑", name: "Garbage & sanitation",
    desc: "Uncleared dump, overflowing bin", sla: 7 },
  { id: 4, slug: "water", icon: "💧", name: "Water & drainage",
    desc: "Leak, sewage overflow, waterlogging", sla: 14 },
  { id: 5, slug: "footpath", icon: "🚸", name: "Footpath & safety",
    desc: "Blocked path, open drain, missing sign", sla: 21 },
  { id: 6, slug: "property", icon: "🏚", name: "Public property",
    desc: "Damaged park, bus stop, toilet, wall", sla: 21 }
]
```

---

## 4. All Pages and Core Modules

### 4.1 Pages

#### Home – `#/`

- Displays the project headline.
- Displays category cards.
- Loads platform statistics.
- Shows open reports, verified fixes and dispute rate.
- Shows cumulative days open.
- Shows six recent reports.
- Displays an emergency callout.

#### Public Register – `#/dashboard`

- Search by title, address, public reference or ULB.
- Filter by category.
- Filter by status.
- Filter by state.
- Sort by newest, oldest, longest open or most supported.
- Debounces text search by 320 ms.
- Displays loading and empty states.

#### Scorecards – `#/transparency`

- Displays reports grouped by category.
- Displays report totals by local body.
- Displays median resolution days.
- Displays SLA compliance.
- Displays closure dispute rate.
- Contains placeholders for CSV download and API documentation.

#### File a Report – `#/report`

Contains five wizard steps:

1. Category
2. Location
3. Evidence
4. Details
5. Review

#### Report Detail – `#/report/{ref}`

- Displays reference and status.
- Displays title, description and location.
- Displays support count.
- Displays verified-fixed and verified-broken counts.
- Displays the case ledger.
- Allows support.
- Allows fixed/broken verification.
- Allows escalation.
- Allows copy link and copy reference.

#### Escalation – `#/escalate/{ref}`

- Requires authentication.
- Gets report routing.
- Generates department and submission draft.
- Opens CPGRAMS or a local authority app.
- Accepts an official external reference.
- Starts the mock deadline clock.

#### Login – `#/login`

- Validates mobile number.
- Requests OTP.
- Provides six OTP input fields.
- Supports resend and change-number actions.
- Stores the mock token and user in memory.
- Redirects to the original protected route.

#### Registration – `#/register`

Collects:

- Display name
- Mobile number
- Language
- Anonymous default
- Publication consent

#### My Account – `#/me`

- Requires authentication.
- Displays report count.
- Displays verification count.
- Displays trust score.
- Shows reports filed.
- Displays export and erasure placeholders.
- Supports sign-out.

#### Emergency – `#/emergency`

- Displays national emergency and support numbers.
- Allows copying current coordinates.
- Clarifies that the register is not an emergency service.

#### How It Works – `#/about`

Explains:

1. File with evidence.
2. Find the authority.
3. Start the public clock.
4. Verify the fix.
5. Preserve the permanent record.

#### 404

Displays an unknown-page/unknown-link message.

### 4.2 Core JavaScript Modules

#### `01-config.js`

- Stores API configuration.
- Stores 22 endpoint definitions.
- Stores backend-hook documentation.
- Provides the common `api()` function.
- Supports mock/live modes.
- Adds bearer authentication to protected endpoints.

#### `02-mock-api.js`

- Defines categories.
- Defines media and placeholder images.
- Generates 34 initial mock reports.
- Implements mock OTP.
- Implements mock authentication.
- Implements report, support, verification, media and statistics operations.

#### `03-core.js`

- Stores application state.
- Provides navigation.
- Provides HTML escaping.
- Provides date and number formatting.
- Provides report cards.
- Provides loading and error components.
- Handles themes.
- Handles search.
- Handles the canvas background.
- Handles scroll reveals and counter animation.
- Handles emergency helplines.

#### `04-pages.js`

Contains all page renderers:

- Home
- Login
- Registration
- Report wizard
- Dashboard
- Report detail
- Escalation
- Account
- Scorecards
- About
- Emergency
- 404

#### `05-router.js`

- Parses hash routes.
- Calls page functions.
- Handles hash changes.
- Handles DOM content-loaded rendering.
- Resets page scroll.

---

## 5. User Flows and Data Flow

### 5.1 Filing a Complaint

1. The citizen opens `#/report`.
2. The draft is created in `state.draft`.
3. The citizen selects a category.
4. The citizen gets the location through GPS or manual coordinates.
5. The system calls `resolveArea`.
6. The system calls `checkDuplicates`.
7. Nearby existing reports are displayed.
8. The citizen may support an existing report.
9. The citizen selects up to five evidence files.
10. The citizen enters a title and description.
11. The citizen optionally selects anonymous filing.
12. The citizen reviews the report.
13. `requireAuth()` verifies login.
14. An upload intent is requested for every file.
15. The binary upload TODO still requires a real `PUT` to `uploadUrl`.
16. Each upload is confirmed.
17. `createReport` receives the report details and asset IDs.
18. The mock API creates a report and public reference.
19. The draft is cleared.
20. The citizen is redirected to the report-detail page.

### DFD Level 0

External entities:

- Citizen
- Public register viewer
- Authority
- Mock/real API
- Media storage
- OTP service

### DFD Level 1 Processes

1. Select category.
2. Resolve location.
3. Check duplicate reports.
4. Upload evidence.
5. Validate report details.
6. Submit report.
7. Generate public reference.
8. Route report to authority.
9. Add report to public ledger.

### 5.2 Tracking, Supporting and Closing a Case

1. The citizen opens the report-detail route.
2. `getReport` retrieves report and ledger events.
3. The citizen can support the report.
4. Supporting requires authentication.
5. The mock API increments `supportCount`.
6. The citizen can open the escalation page.
7. The app retrieves the authority routing.
8. The app generates grievance text.
9. The citizen uses CPGRAMS or another authority channel.
10. The citizen enters the official external reference.
11. The mock escalation is linked to the report.
12. The authority can mark the report claimed fixed.
13. A resident submits fixed or still-broken verification.
14. Authentication is required for verification.
15. Real implementation is intended to read photo GPS and EXIF capture time.
16. Photo coordinates must be within approximately 50 metres.
17. Capture time must post-date the claimed-fix event.
18. Weight is influenced by trust score and whether the verifier is independent.
19. An accepted fixed verdict may move the report to `verified_fixed`.
20. A broken verdict/dispute remains in the public ledger.

### DFD Processes

- Retrieve case.
- Display case ledger.
- Record support.
- Resolve routing.
- Generate escalation draft.
- Link official reference.
- Submit verification.
- Validate geo/time proof.
- Update status.
- Append audit event.

### 5.3 Authentication and OTP

#### Registration

1. Enter display name.
2. Enter mobile number.
3. Remove non-digit characters.
4. Enter language.
5. Set anonymous default.
6. Select publication consent.
7. Submit registration.
8. Store mock token in memory.
9. Store mock user in memory.
10. Navigate to the report page.

#### Login

1. Enter mobile number.
2. Strip non-digits.
3. Validate Indian mobile pattern.
4. Request OTP.
5. Receive demo hint and expiry.
6. Enter six OTP digits.
7. Submit OTP.
8. Store bearer token.
9. Store user object.
10. Redirect to the requested route.

The demo OTP is:

```text
123456
```

Valid mobile pattern:

```regex
^[6-9][0-9]{9}$
```

### 5.4 Viewing Public Register and Scorecards

1. Open the dashboard.
2. Load platform statistics.
3. Load report list.
4. Apply search.
5. Apply category/status/state filters.
6. Apply sorting.
7. Display report cards.
8. Open scorecards.
9. Load platform category statistics.
10. Load local-body scorecards.
11. Calculate chart heights.
12. Render SLA and dispute percentages.

---

## 6. Validation, Checks and Error Handling

### Mobile Validation

- Non-digits are stripped.
- Maximum input length is 10.
- Prefix must be 6, 7, 8 or 9.
- The full mobile number must contain 10 digits.

Error message:

```text
That doesn't look like an Indian mobile number.
```

### OTP Validation

- Exactly six inputs are used.
- Non-digits are removed.
- Incomplete OTP is rejected.
- Pasted digits are distributed automatically.
- Wrong OTP clears all fields and focuses the first field.

Error message:

```text
That code doesn't match. Try again or resend.
```

### Registration Validation

- Display name is trimmed.
- Display name must contain at least two characters.
- Mobile number must match the valid Indian pattern.
- Publication consent must be checked.
- Maximum display-name length is 60 characters.

### Location Validation

- Latitude and longitude must be set.
- Manual values are parsed with `parseFloat`.
- Invalid coordinate values are not applied.
- GPS success calls `setCoords()`.
- GPS failure displays a manual-coordinate option.
- GPS timeout is 12 seconds.
- Address is optional.

### Evidence Validation

- `accept="image/*,video/mp4"`
- Camera capture is requested as `environment`.
- Maximum five files.
- Maximum 10 MB per file.
- At least one file is required before continuing.
- Oversized files are skipped.
- Object URLs are revoked when files are removed.

### Complaint Details Validation

- Summary trimmed length must be at least 8 characters.
- Summary maximum is 160 characters.
- Description trimmed length must be at least 20 characters.
- Description maximum is 2000 characters.
- Character count updates during typing.

### Escalation Validation

- Authentication is required.
- External reference is trimmed.
- External reference must contain at least five characters.

### API and UI Error Handling

- API timeout is 20 seconds.
- Requests use `AbortController`.
- Live API responses are parsed as JSON.
- HTTP errors throw the server message or HTTP status.
- Loading skeletons are displayed.
- Error boxes expose the API error message.
- Duplicate-check failure is non-blocking.
- Unknown mock endpoints throw a mock-handler error.
- Unknown report references throw:

```text
No report with that reference.
```

- Unknown hash routes display 404.
- Mock API responses are delayed by 260–580 ms.

---

## 7. Security Measures

### Implemented in the Frontend

#### HTML Escaping

Dynamic values inserted into HTML are passed through `esc()`, replacing:

- `&`
- `<`
- `>`
- `"`
- `'`

#### Authentication Gates

Protected operations call `requireAuth()`:

- Report filing
- Case support
- Verification
- Escalation
- Account access

#### Bearer Token

Protected live API calls use:

```text
Authorization: Bearer <API_CONFIG.authToken>
```

The current token is only stored in memory.

#### Session Limitation

- Refreshing the page clears login state.
- Refreshing the page clears report draft.
- Refreshing the page resets the theme unless the OS preference is selected.

#### External Links

New-tab external links use `rel="noopener"`.

#### Emergency Safety

- Emergency calls use direct `tel:` links.
- The UI explicitly states that Nagrik Register does not contact anyone.

#### Accessibility

- 44 px minimum button height.
- Visible keyboard focus.
- OTP ARIA labels.
- Emergency dialog semantics.
- Escape key closes the emergency sheet.
- Focus returns to the opening control.
- Reduced-motion support.

### Designed Security in the Backend and SQL

- HMAC-SHA256 mobile lookup hash.
- OTP code hash instead of plain OTP.
- OTP expiry and attempt count.
- IP/mobile rate-limit counters.
- AES-256-GCM mobile PII storage.
- Refresh-token hash storage.
- Session expiry and revocation.
- Consent records.
- Anonymous public display.
- Public/private/redacted report visibility.
- SHA-256 media dedupe.
- EXIF capture and GPS extraction.
- EXIF removal from public media variants.
- Face and licence-plate blur.
- Original evidence retained privately.
- Moderation of spam, PII, graphic content, defamation and off-topic content.
- Append-only hash-chained report events.
- Unique one-support-per-user and one-verification-per-user constraints.

---

## 8. Key Code Snippets

### 8.1 Global State

```js
const state = {
  user: null,
  draft: null,
  filters: {
    q: "",
    categoryId: "",
    status: "",
    state: "",
    sort: "newest"
  }
};
```

### 8.2 HTML Escaping

```js
const esc = value => String(value ?? "").replace(/[&<>"']/g, char =>
  ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]
);
```

### 8.3 Authentication Guard

```js
function requireAuth(next) {
  if (state.user) return true;

  toast("Sign in to continue");
  go("#/login?next=" + encodeURIComponent(next || location.hash));
  return false;
}
```

### 8.4 Hash Router

```js
function route() {
  const raw = (location.hash || "#/").split("?")[0];
  const parts = raw.replace(/^#\//, "").split("/").filter(Boolean);

  renderNav();
  window.scrollTo(0, 0);

  if (parts.length === 0) return pageHome();
  if (parts[0] === "login") return pageLogin();
  if (parts[0] === "register") return pageRegister();
  if (parts[0] === "report" && parts[1]) return pageDetail(parts[1]);
  if (parts[0] === "report") return pageReport();
  if (parts[0] === "escalate" && parts[1]) return pageEscalate(parts[1]);
  if (parts[0] === "dashboard") return pageDashboard();
  if (parts[0] === "transparency") return pageTransparency();
  if (parts[0] === "emergency") return done(pageEmergency());
  if (parts[0] === "me") return pageMe();
  if (parts[0] === "about") return done(pageAbout());

  return page404();
}

window.addEventListener("hashchange", route);
window.addEventListener("DOMContentLoaded", route);
route();
```

### 8.5 API Wrapper

```js
async function api(key, options = {}) {
  if (!ENDPOINTS[key]) {
    throw new Error("Unknown endpoint: " + key);
  }

  if (API_CONFIG.useMock) {
    return MOCK.handle(key, options);
  }

  let path = ENDPOINTS[key].path;

  Object.entries(options.pathParams || {}).forEach(([name, value]) => {
    path = path.replace("{" + name + "}", encodeURIComponent(value));
  });

  const query = new URLSearchParams(
    Object.entries(options.params || {})
      .filter(([, value]) => value !== "" && value != null)
  ).toString();

  const headers = {
    ...API_CONFIG.headers,
    ...(options.headers || {})
  };

  if (ENDPOINTS[key].auth && API_CONFIG.authToken) {
    headers["Authorization"] = "Bearer " + API_CONFIG.authToken;
  }

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    API_CONFIG.timeoutMs
  );

  try {
    const response = await fetch(
      API_CONFIG.baseUrl + path + (query ? "?" + query : ""),
      {
        method: ENDPOINTS[key].method,
        headers,
        signal: controller.signal,
        body: ENDPOINTS[key].method === "GET"
          ? undefined
          : JSON.stringify(options.body || {})
      }
    );

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
      throw new Error(
        (data && data.message) ||
        "Request failed (" + response.status + ")"
      );
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
}
```

### 8.6 Mobile and OTP Validation

```js
$("#sendOtp").onclick = async () => {
  const mobile = $("#mob").value.replace(/\D/g, "");
  const err = $("#mobErr");

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    err.textContent =
      "That doesn't look like an Indian mobile number.";
    err.classList.remove("hide");
    return;
  }

  err.classList.add("hide");

  const btn = $("#sendOtp");
  btn.disabled = true;
  btn.textContent = "Sending…";

  try {
    const result = await api("requestOtp", {
      body: { mobile }
    });

    stepOtp(mobile, next, result.devHint);
  } catch (error) {
    err.textContent = error.message;
    err.classList.remove("hide");
    btn.disabled = false;
    btn.textContent = "Send code";
  }
};
```

```js
const otp = inputs.map(input => input.value).join("");

if (otp.length < 6) {
  $("#otpErr").textContent = "Enter all six digits.";
  $("#otpErr").classList.remove("hide");
  return;
}

try {
  const result = await api("verifyOtp", {
    body: { mobile, otp }
  });

  API_CONFIG.authToken = result.token;
  state.user = result.user;
  toast("Signed in");
  renderNav();
  go(next);
} catch (error) {
  $("#otpErr").textContent = error.message;
  $("#otpErr").classList.remove("hide");
  inputs.forEach(input => (input.value = ""));
  inputs[0].focus();
}
```

### 8.7 Evidence Validation

```js
$("#fileIn").onchange = event => {
  const err = $("#fileErr");
  err.classList.add("hide");

  for (const file of event.target.files) {
    if (state.draft.files.length >= 5) {
      err.textContent = "Five files is the limit.";
      err.classList.remove("hide");
      break;
    }

    if (file.size > 10 * 1024 * 1024) {
      err.textContent = file.name + " is over 10 MB.";
      err.classList.remove("hide");
      continue;
    }

    state.draft.files.push({
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
      raw: file
    });
  }

  event.target.value = "";
  renderFiles();
};
```

### 8.8 Complaint Submission

```js
bindWizNav(async () => {
  if (!requireAuth("#/report")) return;

  const draft = state.draft;
  const button = $("#wizNext");

  button.disabled = true;
  button.textContent = "Filing…";

  try {
    const assetIds = [];

    for (const file of draft.files) {
      const intent = await api("requestUpload", {
        body: {
          fileName: file.name,
          mimeType: file.type,
          byteSize: file.size,
          purpose: "report_evidence"
        }
      });

      await api("confirmUpload", {
        body: { assetId: intent.assetId }
      });

      assetIds.push(intent.assetId);
    }

    const report = await api("createReport", {
      body: {
        categoryId: draft.categoryId,
        title: draft.title.trim(),
        description: draft.description.trim(),
        lat: draft.lat,
        lng: draft.lng,
        address: draft.address,
        state: draft.area?.state,
        district: draft.area?.district,
        ulb: draft.area?.ulb,
        ward: draft.area?.ward,
        anonymous: draft.anonymous,
        mediaAssetIds: assetIds,
        language: state.user?.language || "en"
      }
    });

    state.draft = null;
    toast("Filed as " + report.ref);
    go("#/report/" + report.ref);
  } catch (error) {
    toast(error.message);
    button.disabled = false;
    button.textContent = "File this report";
  }
});
```

### 8.9 Database Report Table

```sql
CREATE TABLE report (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_ref VARCHAR(20) NOT NULL,
  reporter_id BIGINT UNSIGNED NULL,
  category_id SMALLINT UNSIGNED NOT NULL,
  title VARCHAR(160) NULL,
  description TEXT NULL,
  location POINT SRID 4326 NOT NULL,
  lat DECIMAL(10,7) NOT NULL,
  lng DECIMAL(10,7) NOT NULL,
  geohash7 CHAR(7) NOT NULL,
  status ENUM(
    'draft',
    'pending_moderation',
    'open',
    'escalated',
    'claimed_fixed',
    'verified_fixed',
    'verified_broken',
    'recurring',
    'rejected',
    'withdrawn'
  ) NOT NULL DEFAULT 'draft',
  support_count INT UNSIGNED NOT NULL DEFAULT 0,
  media_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL
    DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (id),
  UNIQUE KEY uk_report_ref (public_ref),
  SPATIAL KEY sx_report_location (location),

  CONSTRAINT fk_report_category
    FOREIGN KEY (category_id) REFERENCES category(id),

  CONSTRAINT fk_report_reporter
    FOREIGN KEY (reporter_id) REFERENCES app_user(id)
    ON DELETE SET NULL
) ENGINE=InnoDB;
```

---

## 9. Testing Scenarios

| No. | Test Case | Input/Action | Expected Result |
|---|---|---|---|
| 1 | Home page load | Open application root URL | Home page loads and API badge shows mock mode |
| 2 | Public register load | Open `#/dashboard` | Reports and statistics load |
| 3 | Scorecards load | Open `#/transparency` | Category chart and city table load |
| 4 | Valid login mobile | Enter 9876543210 | OTP request succeeds |
| 5 | Invalid login mobile | Enter fewer than 10 digits | Mobile validation error appears |
| 6 | Invalid Indian prefix | Enter 1234567890 | Mobile validation error appears |
| 7 | Incomplete OTP | Enter five digits | “Enter all six digits” error appears |
| 8 | Correct demo OTP | Enter 123456 | Login succeeds and redirect occurs |
| 9 | Wrong OTP | Enter 111111 | OTP mismatch error appears |
| 10 | Registration without name | Leave name empty | Name validation error appears |
| 11 | Short display name | Enter one character | Minimum-name error appears |
| 12 | Registration without consent | Leave consent unchecked | Publication consent error appears |
| 13 | Category selection | Select Roads & potholes | Location step becomes available |
| 14 | Missing location | Continue without coordinates | Continue is disabled |
| 15 | Browser GPS allowed | Allow geolocation | Latitude and longitude are stored |
| 16 | Browser GPS denied | Block geolocation | Manual coordinate option appears |
| 17 | Manual coordinates | Enter latitude and longitude | Area and duplicate data are loaded |
| 18 | Missing evidence | Continue with no file | Photo-required error appears |
| 19 | Oversized file | Upload a file over 10 MB | Oversized-file error appears |
| 20 | File limit | Add six files | Fifth file is maximum and sixth is blocked |
| 21 | Short complaint summary | Enter fewer than eight characters | Summary validation toast appears |
| 22 | Short description | Enter fewer than 20 characters | Description validation appears |
| 23 | Valid complaint details | Enter valid title and description | Review step appears |
| 24 | Successful complaint submission | Complete all steps and submit | Public reference is generated and detail page opens |
| 25 | Title search | Search an existing title | Matching reports appear |
| 26 | Unknown search | Search nonexistent text | Empty-state message appears |
| 27 | Category filter | Select one category | Only that category appears |
| 28 | Status filter | Select Escalated | Only escalated reports appear |
| 29 | State filter | Select Delhi | Only matching mock reports appear |
| 30 | Sort oldest | Choose oldest first | Oldest report appears first |
| 31 | Sort longest open | Choose longest open | Highest days-open value appears first |
| 32 | Sort most supported | Choose most supported | Highest support count appears first |
| 33 | Invalid report reference | Open nonexistent report route | No-report error appears |
| 34 | Support without login | Click support while signed out | Login redirect occurs |
| 35 | Support while logged in | Sign in and click support | Support count increments |
| 36 | Fixed verification | Click “It is fixed” | Fixed verification toast appears |
| 37 | Broken verification | Click “Still broken” | Dispute toast appears |
| 38 | Escalation without login | Open escalation while signed out | Login redirect occurs |
| 39 | Short external reference | Enter fewer than five characters | Reference validation toast appears |
| 40 | Valid external reference | Enter a CPGRAMS-style reference | Reference is linked |
| 41 | Emergency sheet | Click Emergency | Emergency sheet opens |
| 42 | Close emergency sheet | Press Escape | Sheet closes and focus returns |
| 43 | Copy emergency coordinates | Allow geolocation and click copy | Coordinates are copied and success toast appears |
| 44 | Sign out | Click Sign out | User and token are cleared |
| 45 | Refresh after login | Reload browser | Login state is lost because it is in memory |
| 46 | Dark theme | Click theme toggle | Dark CSS variables and palette apply |
| 47 | Reduced motion | Enable OS reduced-motion preference | Animations are disabled or reduced |
| 48 | Mobile navigation | Resize below 860 px | Bottom tab navigation appears |
| 49 | Missing category image | Load category with `null` Wikimedia image | SVG placeholder appears |
| 50 | Failed remote image | Block or remove image URL | `imgFail()` replaces it with placeholder |

---

## 10. Current Implementation Limitations

- The application uses mock data and a mock API.
- No real MySQL database connection exists in the frontend.
- No real Boomi backend is configured.
- Binary file upload to Drive has a TODO.
- Authentication refresh is not persistent.
- Theme preference is not persistent.
- The live verification flow is documented but not implemented.
- The live duplicate check is mock-only.
- The report wizard has development free-step navigation enabled.
- The current mock submission supports evidence metadata but does not inspect real EXIF values.
