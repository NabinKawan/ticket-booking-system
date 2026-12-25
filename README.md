# Ticket Booking System

An app to book tickets for a music concert, built with React, NestJS and Postgres.

## How to run

There are two options. Both open the app on http://localhost:5173, with the API on http://localhost:3000. The tables and sample tickets are created on the first start.

### Option 1: everything with Docker

You only need Docker.

```bash
docker compose up --build
```

To stop it, press `Ctrl+C` and run `docker compose down`.

### Option 2: only the database in Docker

You need Node.js 22+ and Docker. If option 1 is running, stop it first, because both use the same ports.

1. Start the database:

```bash
docker compose up -d db
```

2. Start the backend:

```bash
cd backend
npm install
npm run start:dev
```

3. Start the frontend in a new terminal:

```bash
cd frontend
npm install
npm run dev
```

### Run the tests

You need Node.js 22+ and the running database. The tests use their own database. Create it once, from the main folder:

```bash
docker compose exec db createdb -U tickets tickets_test
```

Then run:

```bash
cd backend
npm install
npm test
```

## System design

### Architecture

![Architecture](docs/architecture.png)

### Booking flow

![Booking flow](docs/booking-flow.png)

### Ticket status

![Ticket status](docs/ticket-status.png)

### API

| Endpoint                 | What it does                                                    | Errors                                         |
| ------------------------ | --------------------------------------------------------------- | ---------------------------------------------- |
| `GET /tickets`           | Lists the tiers with their available and held tickets           |                                                |
| `POST /bookings`         | Holds tickets for 5 minutes. Needs an `Idempotency-Key` header. | 400, 404, 409 not enough tickets               |
| `POST /bookings/:id/pay` | Pays with `card_ok` or `card_declined`                          | 400, 402 payment failed, 404, 410 hold expired |

## How double booking is prevented
Example: one VIP ticket is left. Sita and Ram click Book at the same time.

1. Both request starts a transaction and create a Booking row.
2. Sita's request finds the ticket first and locks it (**For UPDATE SKIP LOCKED**) ([bookings.service.ts, lines 151-152](backend/src/bookings/bookings.service.ts#L151-L152)).
3. Ram's request skips the locked ticked and looks for next one. There is no other ticket, so it fails with 409 Conflict, and booking is rolled back.
4. Sita's ticket is set as `held` for 5 minutes, and her booking succeeds. Now she needs to pay before the time ends.

### Other cases

- **Sita clicks Book twice:** an `Idempotency-Key` is sent with the booking request, and it is unique in the database. Both clicks send the same key, so the second one gets the first booking back.
- **Sita clicks Pay twice:** the booking row is locked during payment with `FOR UPDATE` ([bookings.service.ts, line 48](backend/src/bookings/bookings.service.ts#L48)). The second click waits, then sees that the booking is already paid, so she is charged only once.
- **Sita does not pay in 5 minutes:** `heldUntil` is in the past, so the ticket can be booked again ([bookings.service.ts, line 147](backend/src/bookings/bookings.service.ts#L147)). The ticket list also shows it as available.

### Tests

All tests are in [bookings.spec.ts](backend/src/bookings/bookings.spec.ts). These prove the cases above:

- [Only 1 of 50 users gets the last ticket](backend/src/bookings/bookings.spec.ts#L57-L64)
- [10 users get 10 different tickets](backend/src/bookings/bookings.spec.ts#L66-L73)
- [Double click on Book creates one booking](backend/src/bookings/bookings.spec.ts#L75-L82)
- [Many clicks on Pay charge only once](backend/src/bookings/bookings.spec.ts#L115-L123)
- [Tickets are free again when the hold expires](backend/src/bookings/bookings.spec.ts#L134-L144)

