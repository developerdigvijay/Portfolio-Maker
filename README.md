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

Create a `.env` file in the root directory and add your configuration:

```
PORT=3000
DB_URI=your_database_uri
SESSION_SECRET=your_secret
APP_URL=http://localhost:3000
SMTP_URL=smtps://username:password@smtp.example.com:465
MAIL_FROM=accounts@example.com
```

Password recovery uses `APP_URL`, `SMTP_URL` and `MAIL_FROM`. Use your public
HTTPS origin in production, URL-encode SMTP credentials, and use a verified
sender. Keep these settings private. Without all three, recovery requests
return a temporary-unavailability message. Each link works once for 15 minutes.
Requests within one minute reuse the existing email without sending another.

### 4. Run the Project

```sh
node --env-file=.env server.js
```

This command requires Node.js 20.6 or later. If your hosting environment
supplies the variables directly, use `node server.js`.

The application will be available at `http://localhost:3000`.

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

This project is licensed under the MIT License.
