# Portfolio Maker

Portfolio Maker is a web application for creating and managing personal portfolios. It features user authentication, profile management, and multiple portfolio templates.

## Features

- User registration, login, and password reset
- Profile editing and management
- Multiple portfolio templates
- Responsive design

## Technologies Used

- Node.js
- Express.js
- HTML, CSS, JavaScript

## Setup Instructions

### 1. Clone the Repository

```sh
git clone https://github.com/developerdigvijay/Portfolio-Maker.git
cd Portfolio-Maker
```

### 2. Install Dependencies

```sh
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the project root. Set `DB_URI` to your
MongoDB connection string. The app uses this database for accounts and
sessions. Set `SESSION_SECRET` to the output of this command:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep the secret private and stable across restarts. Changing it signs users
out. Set a separate secret for each deployment. Never commit `.env`.
The server defaults to port 3000. If you change `PORT`, update `APP_URL`
to match the address users visit.

Password recovery uses `APP_URL`, `SMTP_URL` and `MAIL_FROM`. Use your public
HTTPS origin in production, URL-encode SMTP credentials, and use a verified
sender. Keep these settings private. Without all three, recovery requests
return a temporary-unavailability message. Each link works once for 15 minutes.
Requests within one minute reuse the existing email without sending another.

### 4. Run the Project

```sh
node server.js
```

Node.js 20.12+ and 22+ load the local `.env` automatically. On Node.js
20.6–20.11 use `node --env-file=.env server.js`. Hosting environments can
provide the variables directly without a file. Host values take precedence.

The application will be available at `http://localhost:3000`.

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

This project is licensed under the MIT License.
