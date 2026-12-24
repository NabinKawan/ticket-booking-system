# Ticket Booking System

An app to book tickets for a music concert, built with React, NestJS and Postgres.

## How to run

You need Node.js 22+ and Docker.

1. Start the database:

```bash
docker compose up -d
```

2. Start the backend:

```bash
cd backend
npm install
npm run start:dev
```

The API runs on http://localhost:3000.

## System design

### Architecture

![Architecture](docs/architecture.png)

### Booking flow

![Booking flow](docs/booking-flow.png)

### Ticket status

![Ticket status](docs/ticket-status.png)
