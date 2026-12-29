# API Guide

The user is a developer reading an example, then an error, then the reference, usually in that order. Design those three things first.

## Principles

- **Model the caller's world.** Name resources after what callers talk about, not after tables or internal services.
- **Be predictable.** After learning one endpoint, a developer should guess the next. One name per concept, one shape per idea, everywhere.
- **Make the common task short.** If a frequent task needs four calls, the design is unfinished. Remove any step that only hands back what the server already knows.
- **Make wrong use hard.** Require what is required, reject unknown input clearly, and choose safe defaults.
- **Design for change.** Adding a field must never break a caller. Decide now how something is deprecated.
- **Follow the platform.** Existing conventions in the codebase come first, then the standards of the protocol. For GraphQL, gRPC, or events, apply these principles in that style's own idiom.

## Paths, Requests, and Responses

These three are the product. Judge them as a caller who will never see the code.

- **One operation, one purpose.** If describing it needs "and", or a flag switches it to different behavior, split it. Work the caller always wants done together is one purpose: do it inside, and do not make them coordinate it.
- **Requests** hold only the caller's decisions. Leave out anything the server can look up, calculate, or default.
- **Responses** hold what the caller will show, store, or act on next. If there is an obvious next step, include what it needs. Group related fields, name each for its meaning, and return the same object in the same shape everywhere. Put history and rarely used detail behind its own request.
- **Nothing leaks.** No table names, internal states, provider names, queue or cache details, or steps that exist only because of how it was built. If swapping the database or the payment provider would change the contract, it leaks.

```text
Leaks   POST /booking-records/process
        { "room_inventory_id": 8812, "stripe_customer": "cus_9", "type": 2, "skip_lock": false }
        -> { "booking_record": { "status_cd": 3, "lock_id": "a81", "stripe_intent": "pi_3" } }

Clean   POST /bookings
        { "offer_id": "off_7Kq2", "guest": { "name": "Ana Lima", "email": "ana@example.com" } }
        -> { "id": "bkg_9TfX", "status": "held", "expires_at": "2027-03-02T10:19:12Z", "payment_url": "https://pay.example.com/9TfX" }
```

## Decide Once, Use Everywhere

| Topic | Default |
|---|---|
| Paths | Plural nouns, at most one level of nesting: `/bookings/{id}/guests` |
| Actions that are not CRUD | A noun for the result where one exists (`POST /bookings/{id}/cancellation`), otherwise one consistent action style |
| Field casing | One style, matching the existing API |
| Identifiers | Opaque strings; a type prefix such as `bkg_` helps in logs |
| Dates and money | RFC 3339 with an offset; the smallest currency unit plus a currency code |
| Errors | One shape for the whole API, such as `application/problem+json` (RFC 9457) |
| Lists | One pagination style from the first version; cursors when data changes often |
| Filtering and sorting | The same parameter names on every list |
| Unsafe retries | An idempotency key on operations that create or charge; not required where repeating is already harmless |
| Long operations | Return at once with a status resource the caller can check |
| Versioning | One strategy, plus what counts as a breaking change |

## Errors

An error is a screen in your product. Each one carries:

- a correct status code, with a stable code that programs can match
- a sentence for a person that names the field or value at fault
- what to do next
- a request ID

```json
{
  "type": "https://api.example.com/errors/dates-unavailable",
  "title": "Those dates are not available",
  "status": 409,
  "code": "dates_unavailable",
  "detail": "Room 12 is booked from 2026-03-04 to 2026-03-06.",
  "next": "Offer one of the alternatives, or search again.",
  "alternatives": [{ "offer_id": "off_8Lm4", "room": "Garden Double" }],
  "request_id": "req_8fk2"
}
```

When a failure is a normal part of the journey, such as something selling out, return what the caller needs to continue (the alternatives themselves), not only the request that would find them.

Report every invalid field at once, not one per attempt. Do not reveal secrets, internals, or whether a private resource exists.

## Limits

- A common task in one or two calls
- At most three required fields to create something, where the domain allows it
- A first successful request that fits in one short example

## Habits to Avoid

- Verbs in resource paths, such as `/getBookings`
- `200 OK` with an error in the body
- "Invalid request" with no field named
- The same thing called `user_id`, `userId`, and `owner` in different places
- Several booleans that together describe one state; use a named status
- `null`, missing, and empty treated differently without saying so
- Lists without a limit, or pagination planned for "later"
- An endpoint per screen that no other caller can use

## Checks

- Write the first three things a new developer will do as complete requests and responses. Each works without reading anything else.
- Someone who knows two endpoints can guess the path and shape of a third.
- Every failure in the main journey has an example that names the fix.
- For every field sent or returned, name the caller who needs it. Remove the rest.
- Read only the paths and field names. Nothing hints at the storage, the vendors, or the internal steps.
- A client that ignores unknown fields survives the next planned addition.
