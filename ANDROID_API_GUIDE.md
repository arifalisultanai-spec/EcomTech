# TechAiMart Android App — Beginner-Friendly API Guide

This guide explains every REST API available in your **TechAiMart** backend so you can connect an Android app (using **Retrofit**, **OkHttp**, **Volley**, or **Postman** for testing) step by step.

---

## 1. Before You Start (Base URL & Image Links)

Every endpoint starts with your server's **Base URL**:
- **Live Hostinger Domain:** `https://yourdomain.com/api/`
- **Preview Server (Testing Now):** `https://ais-dev-k3k3rymijictoj7codrp3z-1007771440163.asia-southeast1.run.app/api/`

### How Images Work
- Some images returned by the API are full links (`https://...`), while uploaded images look like `/uploads/banner-123.jpg`.
- In Android, write one small helper function for loading images (with **Glide** or **Coil**):
  - If `imageUrl` starts with `http`, use it as-is.
  - Otherwise, join your site domain in front: `https://yourdomain.com` + `imageUrl` (for example `https://yourdomain.com/uploads/banner-123.jpg`).

### How Authentication Headers Work
There are **3 access levels** in this API:
1. **Public APIs:** No login or key needed. Anyone browsing the app can call them.
2. **Customer APIs:** Require a customer token after login/register. Send this header:
   ```http
   Authorization: Bearer <customer_token>
   ```
3. **Admin APIs (Optional Admin App):** Require either an Admin session token OR your API key from `/admin`:
   ```http
   X-API-Key: <your_ADMIN_API_KEY>
   ```
   *(Or `Authorization: Bearer <admin_token>`)*

---

## 2. Step-by-Step Android App Flow

If you are building your Android shopping app from scratch, call the APIs in this order:
1. **App Splash / Home Load** -> `GET /api/config` + `GET /api/categories` + `GET /api/products`
2. **Product Details Screen** -> `GET /api/products/{idOrSlug}` + `GET /api/products/{idOrSlug}/reviews`
3. **Customer Login / Sign Up** -> `POST /api/auth/login` or `POST /api/auth/register` (save the returned `token` in `SharedPreferences` / `DataStore`)
4. **Checkout Screen** -> `POST /api/orders`
5. **Order Tracking Screen** -> `GET /api/orders/track/{orderNumber}?contact=...`
6. **My Profile / Orders / Wallet** -> `GET /api/auth/me`, `GET /api/auth/orders`, `GET /api/auth/wallet`

---

## 3. Public Storefront APIs (No Login Required)

### 3.1 Check Server Health
- **Method & Path:** `GET /api/health`
- **Use for:** Checking if the backend and MySQL database are online.
- **Sample Response:**
```json
{
  "status": "ok",
  "version": "2.0.0",
  "storage": "mysql",
  "counts": {
    "categories": 6,
    "products": 12,
    "orders": 4,
    "pageSections": 6,
    "navigationLinks": 12,
    "mediaAssets": 3
  }
}
```

---

### 3.2 Get App Branding, Banners, Menus & Contact Info (Call on Launch)
- **Method & Path:** `GET /api/config`
- **Use for:** Loading app name, logo, accent colors, hero banners, promo strip, Contact Us info, and footer/header links in **one single API call**.
- **Sample Response (shortened):**
```json
{
  "site_settings": {
    "site_name": "TechAiMart",
    "tagline": "Get Easily Product",
    "logo_url": "/uploads/logo.png",
    "primary_color": "#4f46e5",
    "secondary_color": "#0f172a",
    "support_email": "support@techaimart.com",
    "support_phone": "+91-786-1056-786",
    "whatsapp_number": "+91-786-1056-786",
    "address": "26 Commerce Way, Colony ward art, India, OR",
    "currency_symbol": "₹"
  },
  "navigation_links": [
    { "id": "nav-1", "menu_location": "header", "label": "All Products", "url": "/catalog", "display_order": 1, "is_active": true }
  ],
  "page_sections": [
    {
      "id": "sec-hero-1",
      "section_key": "hero_banner",
      "title": "Next-Gen Audio & Smart Tech",
      "subtitle": "New Arrivals",
      "description": "Studio sound quality built for everyday focus.",
      "button_text": "Shop Now",
      "button_link": "/catalog/electronics",
      "image_url": "/uploads/hero-desktop.jpg",
      "mobile_image_url": "/uploads/hero-mobile.jpg",
      "display_order": 1,
      "is_active": true
    }
  ],
  "storeConfig": {
    "storeName": "TechAiMart",
    "currencySymbol": "₹",
    "freeShippingThreshold": 999
  }
}
```

> **Tip for Android:** Filter `page_sections` where `section_key == "hero_banner"` to build your Home Screen image slider (`ViewPager2`), and use `mobile_image_url` (falling back to `image_url`) for mobile screens.

---

### 3.3 Get Store Config Only (Compact)
- **Method & Path:** `GET /api/store-config`
- **Use for:** Reading only `storeConfig` (store name, currency, shipping threshold, hero slides).

---

### 3.4 Get All Active Categories
- **Method & Path:** `GET /api/categories`
- **Use for:** Showing category icons/cards on the Home Screen and filter tabs.
- **Sample Response:**
```json
{
  "data": [
    {
      "id": "cat-1",
      "name": "Electronics",
      "slug": "electronics",
      "description": "Smart gadgets & wireless audio",
      "imageUrl": "https://...",
      "icon_url": "https://...",
      "banner_url": "https://...",
      "displayOrder": 1,
      "is_active": true
    }
  ],
  "total": 6
}
```

---

### 3.5 Browse, Search & Filter Products
- **Method & Path:** `GET /api/products`
- **Optional Query Parameters:**
  - `q` — search keyword (matches product title, category, seller, or SKU), e.g. `?q=headphones`
  - `category` — category slug or ID, e.g. `?category=electronics`
  - `seller` — filter by seller name
  - `sort` — `featured` (default), `price_asc`, `price_desc`, `newest`
  - `featured=true` — only featured products
  - `flashDeal=true` — only deal/sale products
  - `latest=true` — curated latest collection items
  - `page=1` — page number (starts at `1`)
  - `limit=12` — items per page (max `50`)
- **Example URL:**
  `GET /api/products?category=electronics&sort=price_asc&page=1&limit=10`
- **Sample Response:**
```json
{
  "data": [
    {
      "id": "prod-1",
      "sku": "TM-AUD-01",
      "title": "Wireless Noise-Cancelling Headphones",
      "slug": "wireless-noise-cancelling-headphones",
      "price": 2499,
      "compareAtPrice": 3999,
      "stock": 25,
      "imageUrl": "https://...",
      "images": ["https://..."],
      "featured": true,
      "flashDeal": true,
      "categoryId": "cat-1",
      "categoryName": "Electronics",
      "categorySlug": "electronics"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 12,
    "totalPages": 2
  }
}
```

---

### 3.6 Get Single Product + Gallery Images
- **Method & Path:** `GET /api/products/{idOrSlug}`
- **Example:** `GET /api/products/prod-1`
- **Sample Response:**
```json
{
  "data": {
    "id": "prod-1",
    "title": "Wireless Noise-Cancelling Headphones",
    "description": "...",
    "price": 2499,
    "stock": 25,
    "variants": [
      { "name": "Color", "options": ["Matte Black", "Silver"] }
    ],
    "highlights": ["40h Battery", "Bluetooth 5.3"]
  },
  "product_images": [
    {
      "id": "pimg-prod-1-1",
      "product_id": "prod-1",
      "image_url": "https://...",
      "alt_text": "Wireless Noise-Cancelling Headphones",
      "sort_order": 1
    }
  ]
}
```

---

### 3.7 Read Product Reviews
- **Method & Path:** `GET /api/products/{idOrSlug}/reviews`
- **Optional Header:** `Authorization: Bearer <customer_token>` (if provided, tells you `"canReview": true/false` depending on whether the user bought the item).

---

### 3.8 Submit Contact Us Message
- **Method & Path:** `POST /api/contact`
- **Request Body (JSON):**
```json
{
  "fullName": "Rahul Sharma",
  "email": "rahul@example.com",
  "subject": "Order delivery question",
  "orderNumber": "KM-1044",
  "message": "Hi team, please share an update on my shipment."
}
```
- **Success (`201 Created`):** Returns `{ "data": { "ticketNumber": "ET-2101", ... } }`.

---

## 4. Orders & Public Order Tracking

### 4.1 Place a New Order
- **Method & Path:** `POST /api/orders`
- **Headers:**
  - `Content-Type: application/json`
  - Optional `Authorization: Bearer <customer_token>` (pass this if the customer is signed in so the order links to their account & history!)
- **Request Body (JSON):**
```json
{
  "source": "android",
  "paymentMethod": "Cash on Delivery",
  "customer": {
    "fullName": "Rahul Sharma",
    "email": "rahul@example.com",
    "phone": "+919876543210",
    "address": "26 Commerce Way, Flat 4B",
    "city": "New Delhi",
    "postalCode": "110001"
  },
  "items": [
    {
      "productId": "prod-1",
      "quantity": 1,
      "selectedOptions": {
        "Color": "Matte Black"
      }
    }
  ],
  "notes": "Call before delivery"
}
```
- **Allowed `paymentMethod` values:**
  - `"Cash on Delivery"`
  - `"Card on Delivery"`
  - `"Pay Online (Card)"`
  - `"Pay Online (UPI)"`
- **Important:** The backend calculates prices & shipping automatically and deducts product stock safely.
- **Success (`201 Created`):** Returns `{ "data": { "id": "ord-...", "orderNumber": "KM-1044", "total": 2499, "status": "Pending", ... } }`.

---

### 4.2 Track an Order (Without Login)
- **Method & Path:** `GET /api/orders/track/{orderNumber}?contact={emailOrPhone}`
- **Example:** `GET /api/orders/track/KM-1044?contact=9876543210`
- **Returns:** Order `status`, `paymentMethod`, `items`, `subtotal`, `shippingFee`, `total`, and timestamps.

---

## 5. Customer Account APIs (Sign Up, Login, Profile, Wallet & Refunds)

### 5.1 Create Customer Account
- **Method & Path:** `POST /api/auth/register`
- **Request Body:**
```json
{
  "fullName": "Rahul Sharma",
  "email": "rahul@example.com",
  "password": "MyStrongPassword123",
  "phone": "+919876543210",
  "address": "26 Commerce Way",
  "city": "New Delhi",
  "postalCode": "110001"
}
```
- **Success (`201 Created`):** Returns `{ "token": "<save_this_jwt>", "expiresAt": "...", "user": { ... } }`.

---

### 5.2 Customer Login
- **Method & Path:** `POST /api/auth/login`
- **Request Body:**
```json
{
  "email": "rahul@example.com",
  "password": "MyStrongPassword123"
}
```
- **Success (`200 OK`):** Returns `{ "token": "<save_this_jwt>", "expiresAt": "...", "user": { ... } }`.

---

### 5.3 Protected Customer Endpoints
*All endpoints below require header:* `Authorization: Bearer <customer_token>`

| Method | Endpoint | Purpose | Request Body (if applicable) |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Get signed-in customer profile | — |
| `PATCH` | `/api/auth/profile` | Update name, phone, address, city, postalCode, avatarUrl | `{ "fullName": "...", "phone": "...", "address": "...", "city": "...", "postalCode": "..." }` |
| `PATCH` | `/api/auth/password` | Change account password | `{ "currentPassword": "...", "newPassword": "..." }` (min 8 chars) |
| `GET` | `/api/auth/orders` | List all orders placed by this customer | — |
| `GET` | `/api/auth/wallet` | Get wallet `balance` and `transactions` | — |
| `POST` | `/api/auth/wallet/topup` | Add money to customer wallet | `{ "amount": 500, "method": "UPI" }` (`"UPI"` or `"Card"`) |
| `GET` | `/api/auth/refunds` | List customer's refund requests | — |
| `POST` | `/api/auth/refunds` | Request a refund for an order | `{ "orderId": "ord-...", "reason": "Item damaged", "destination": "TechAiMart Wallet" }` |
| `GET` | `/api/auth/favorites` | Get customer's saved favorite product IDs | — |
| `POST` | `/api/auth/favorites/{productId}` | Add a product to customer's favorites (login required) | — |
| `DELETE` | `/api/auth/favorites/{productId}` | Remove a product from customer's favorites | — |
| `DELETE` | `/api/auth/favorites` | Clear all favorites for the customer | — |
| `POST` | `/api/products/{idOrSlug}/reviews` | Submit a review (must have purchased item) | `{ "rating": 5, "title": "Great product", "comment": "Works really well and fast delivery." }` |

---

## 6. Admin & CMS APIs (For Admin Companion App Only)

> **Security Rule:** Do **NOT** put `ADMIN_API_KEY` inside a public customer shopping APK! Only use these endpoints in a private Admin-only app or server tool.

Pass one of these headers on every admin call:
- `X-API-Key: <ADMIN_API_KEY>`
- OR `Authorization: Bearer <admin_session_token>` (obtained from `POST /api/admin/auth/login`)

### Admin Auth & Dashboard
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/admin/auth/status` | Check if admin login/passcode/API key is configured |
| `POST` | `/api/admin/auth/login` | Login with `{ "password": "<ADMIN_PASSCODE>" }` -> returns Bearer `token` |
| `POST` | `/api/admin/api-key` | Generate/rotate `ADMIN_API_KEY` |
| `GET` | `/api/admin/dashboard` | Summary metrics: `totalProducts`, `activeOrders`, `totalRevenue`, `lowStockProducts`, `recentOrders`, `topCustomers`, `topSellingProducts` |

### Admin Catalog, Orders & Users
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/orders` | List all orders (query params: `status`, `q`, `page`, `limit`) |
| `PATCH` | `/api/orders/{id}/status` | Update status: `{ "status": "Pending" \| "Processing" \| "Shipped" \| "Delivered" \| "Cancelled" }` |
| `GET` / `POST` | `/api/admin/categories` | List all categories or create a new category |
| `PATCH` / `DELETE` | `/api/admin/categories/{id}` | Edit or delete a category |
| `POST` | `/api/admin/products` | Create a new product |
| `PATCH` / `DELETE` | `/api/admin/products/{id}` | Update or delete a product |
| `GET` / `POST` | `/api/admin/users` | Search (`?q=...&status=active\|suspended`) or create customers |
| `PATCH` / `DELETE` | `/api/admin/users/{id}` | Update user status, reset password, adjust wallet (`walletAdjustment`), or delete user |

### Admin CMS, Banners, Menus & Image Uploads
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` / `PATCH` | `/api/admin/site-settings` | Read or update global branding (`site_name`, `logo_url`, `favicon_url`, `primary_color`, `support_email`, `support_phone`, etc.) |
| `GET` / `POST` | `/api/admin/page-sections` | List or create CMS blocks (`hero_banner`, `promo_strip`, `about_us`, `footer_text`, etc.) |
| `PATCH` / `DELETE` | `/api/admin/page-sections/{id}` | Edit or delete a CMS section (`PATCH /api/admin/page-sections/reorder` to reorder via `{ "ids": [...] }`) |
| `GET` / `POST` | `/api/admin/navigation-links` | List or create header/footer links (`header`, `footer_col_1`, `footer_col_2`) |
| `PATCH` / `DELETE` | `/api/admin/navigation-links/{id}` | Edit or delete a link (`PATCH /api/admin/navigation-links/reorder` to reorder) |
| `POST` | `/api/admin/banners` | Create a hero banner slide |
| `PATCH` / `DELETE` | `/api/admin/banners/{id}` | Edit or delete a hero banner slide (`PATCH /api/admin/banners/reorder` to reorder) |
| `POST` | `/api/admin/upload` | Upload image (`multipart/form-data` with field `file` and optional `alt_text`, max 5 MB) -> saves to `/public/uploads` & `media_library` |
| `GET` | `/api/admin/media` | List all uploaded images in Media Library |
| `PATCH` / `DELETE` | `/api/admin/media/{id}` | Update `alt_text` or delete an uploaded asset |

---

## 7. Quick Retrofit Setup Example (Kotlin)

Add Retrofit + Gson converter to `app/build.gradle.kts`, then define your interface:

```kotlin
interface TechAiMartApi {
    @GET("config")
    suspend fun getAppConfig(): PublicConfigResponse

    @GET("categories")
    suspend fun getCategories(): CategoriesResponse

    @GET("products")
    suspend fun getProducts(
        @Query("q") query: String? = null,
        @Query("category") category: String? = null,
        @Query("sort") sort: String = "featured",
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 12
    ): ProductsResponse

    @GET("products/{id}")
    suspend fun getProductDetail(@Path("id") idOrSlug: String): ProductDetailResponse

    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): AuthResponse

    @POST("orders")
    suspend fun createOrder(
        @Header("Authorization") bearerToken: String? = null,
        @Body order: CreateOrderRequest
    ): OrderResponse
}
```

Point Retrofit at your server:
```kotlin
val retrofit = Retrofit.Builder()
    .baseUrl("https://yourdomain.com/api/") // Keep the trailing slash!
    .addConverterFactory(GsonConverterFactory.create())
    .build()
```

---

## 8. Common HTTP Status Codes You Will See
- **`200 OK` / `201 Created`**: Request worked!
- **`400 Bad Request`**: Missing or invalid input field — read the `"error"` message in JSON and show it to the user.
- **`401 Unauthorized`**: Missing, expired, or invalid `Bearer` token / `X-API-Key` — redirect the user to the Login screen.
- **`403 Forbidden`**: Account suspended or action not allowed (e.g., trying to review an unpurchased item).
- **`404 Not Found`**: Wrong product ID, order number, or endpoint path.
- **`409 Conflict`**: Email already registered, or insufficient product stock during checkout.
