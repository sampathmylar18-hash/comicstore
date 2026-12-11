# Comicstore: Razorpay + Email OTP Edition

A full-stack e-commerce store for books and comics, with **Razorpay payments (test mode)**, **email OTP account verification**, JWT authentication, an admin dashboard, and order history. Placed 2nd at a college hackathon.

This is the extended version of [`ecommerce-bookstore`](https://github.com/sampathmylar18-hash/ecommerce-bookstore), which is the deployed one ([live demo](https://sammyys-comicstore.onrender.com/)). Sending email (Nodemailer) didn't work on the free hosting I tried (Vercel and Render), so this version, with real payments and real OTP emails, is built to **run locally**.

<p align="center">
  <img src="images/HomePage.png" width="720" alt="Home page">
</p>
<p align="center">
  <img src="images/otp.png" width="355" alt="Email OTP verification">
  <img src="images/razorpay.png" width="355" alt="Razorpay test-mode payment">
</p>
## Features

- **Browse and search** books, with a featured section, live title search, and pagination
- **Book detail pages** and a **cart** that checks stock limits
- **Razorpay checkout** (test mode) with a server-verified payment flow, described below
- **Email OTP verification** on signup (Nodemailer + Gmail, 10-minute expiry)
- **JWT authentication** (7-day tokens) with bcrypt-hashed passwords
- **Rate limiting** on login and OTP verification
- **Role-based access:** admins can add, edit, and delete books and view all orders
- **My Orders** page with order history

## How the payment flow is secured

The browser is never trusted for money. Everything below is checked on the server:

1. **Prices come from the database.** The browser sends only book IDs and quantities, and the server works out the total.
2. **The payment signature is verified** (HMAC-SHA256 with the Razorpay secret).
3. **The amount paid must match the cart.** The server rebuilds the cart from the database and compares it with the amount Razorpay actually charged.
4. **One payment, one order.** A payment ID can create only one order (checked in code and enforced by a unique database index), so replaying a verified request returns `409`.
5. **Order first, then stock.** The order is created before stock is reduced, so a failed or repeated request can't lose stock.
6. **No other way to create an order.** Orders can only be created through a verified payment, and users can't choose their own role at registration.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens, bcrypt, express-rate-limit |
| Payments | Razorpay (test mode) |
| Email | Nodemailer (Gmail) |
| Frontend | HTML, CSS, vanilla JavaScript |
| Dev tools | nodemon |

## Project Structure

```
backend/
  controllers/   auth, books, orders, payment
  middlewares/   JWT auth, admin check, rate limiter
  models/        User, Book, Order
  routes/        auth, books, orders, payment
  utils/         Razorpay client, email helper
  database/      MongoDB connection
  server.js
frontend/
  *.html         index, book, cart, orders, login, register, verify-otp, admin
  css/  js/
```

## API Endpoints

### Auth
| Method | Endpoint | Notes |
|---|---|---|
| POST | `/api/auth/register` | Creates an account and emails an OTP |
| POST | `/api/auth/login` | Rate limited |
| POST | `/api/auth/verify-otp` | Rate limited |

### Books
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/books` | Public |
| GET | `/api/books/:id` | Public |
| POST | `/api/books` | Admin |
| PUT | `/api/books/:id` | Admin |
| DELETE | `/api/books/:id` | Admin |

### Payment
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/payment/create-order` | Logged-in user |
| POST | `/api/payment/verify` | Logged-in user |

### Orders
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/orders/my-orders` | Logged-in user |
| GET | `/api/orders/get` | Admin |

Protected routes expect an `Authorization: Bearer <token>` header.

## Running Locally

**You'll need:** Node.js, a MongoDB database (Atlas works), a free [Razorpay](https://razorpay.com) account (test mode keys), and a Gmail account with an [App Password](https://support.google.com/accounts/answer/185833) for sending OTP emails.

**1. Clone and install**

```bash
git clone https://github.com/sampathmylar18-hash/comicstore.git
cd comicstore/backend
npm install
```

**2. Create `backend/.env`** from `backend/.env.example` and fill in your values:

```
PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET_KEY=a_long_random_string
RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
```

`PORT` must be `3000`, because the frontend calls `http://localhost:3000`. `EMAIL_PASS` is a Gmail *App Password*, not your normal password.

**3. Add your Razorpay test Key ID to the frontend.** In `frontend/js/cart.js`, replace the `key` value in the Razorpay options with your own test **Key ID** (the same one you used for `RAZORPAY_KEY_ID`). The two must match.

**4. Start the backend**

```bash
npm run dev     # auto-restarts on changes (nodemon)
# or
npm start
```

**5. Open the frontend.** The backend doesn't serve the pages, so open `frontend/index.html` with a local web server, for example VS Code's **Live Server** extension.

### Trying a payment

Log in, add a book to the cart, and click Checkout. Pay with one of Razorpay's test payment methods (see the [Razorpay test-mode docs](https://razorpay.com/docs/payments/payments/test-card-details/)). No real money is used. The order then appears under **My Orders**.

### Creating an admin

New accounts are regular users. To make an admin, register and verify an account, then set that user's `role` to `"admin"` in the `users` collection in MongoDB.

## Notes

- **Test mode only.** The Razorpay keys are for testing, and no real payments are taken.
- **Local only.** The frontend uses `http://localhost:3000` for API calls, and email OTP needs an SMTP-capable host. For a hosted version, see [`ecommerce-bookstore`](https://github.com/sampathmylar18-hash/ecommerce-bookstore).

## Author

**Sampath** ([@sampathmylar18-hash](https://github.com/sampathmylar18-hash)), BCA student at CMR University, Bengaluru.
