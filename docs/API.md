# RentEase API

The local API base URL is `http://localhost:5000`. JSON endpoints use
`Content-Type: application/json`. For authenticated endpoints, send:

```text
Authorization: Bearer <token>
```

Register or log in through the auth endpoints to receive a token. Tokens expire
after 24 hours. Never place the Supabase service-role key, Cloudinary API secret,
or other backend secrets in frontend code.

Paginated list responses use this shape:

```json
{
  "data": [],
  "page": 1,
  "limit": 20,
  "total": 0
}
```

## Health and amenities

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Check that the API is running |
| GET | `/health/database` | Public | Check the Supabase connection |
| GET | `/api/amenities` | Public | Get amenity IDs and names |

Run `supabase/migrations/20261211_seed_rentease_amenities.sql` in the Supabase
SQL Editor once to add the starter amenity choices.

## Authentication and user profile

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a tenant or landlord |
| POST | `/api/auth/login` | Public | Log in and receive a token |
| GET | `/api/users/profile` | Signed-in user | Get the current user's profile |
| PUT | `/api/users/profile` | Signed-in user | Update name, email, phone, or password |

Landlord registration requires `id_type` and `id_number`. Public registration
cannot create admin accounts.

Profile update accepts one or more of `first_name`, `last_name`, `email`,
`phone_number`, and `password`. Passwords must contain at least 8 characters,
including a letter and a number.

## Public property listings

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/properties` | Public | List verified, available properties |
| GET | `/api/properties/:propertyId` | Public | Get a verified, available property and its images/occupancies |

The list accepts optional `city`, `barangay`, `property_type`, and
`gender_policy` filters, plus `page` and `limit`.

## Landlord

Every landlord endpoint requires a landlord token. Creating a property requires
the landlord's identity verification to be approved.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/landlords/profile` | Get landlord verification status |
| PUT | `/api/landlords/profile` | Update the account profile |
| GET | `/api/landlords/properties` | List the landlord's properties, occupancies, and images |
| POST | `/api/properties` | Create a property listing |
| PUT | `/api/properties/:propertyId` | Update a property owned by the landlord (admin also allowed) |
| DELETE | `/api/properties/:propertyId` | Delete a property owned by the landlord (admin also allowed) |
| POST | `/api/properties/:propertyId/images` | Upload one JPG, PNG, or WEBP image (maximum 5 MB) |

Property creation requires `title`, `property_type`, `barangay`, `city`, and at
least one `occupancies` item. Each occupancy has `occupancy_type`,
`monthly_rent`, and `available_slots`. Optional fields include `description`,
`address_line`, `gender_policy`, `rules`, `amenity_ids`, and
`availability_status`.

For image upload, send `multipart/form-data` with a file field named `image`.
The landlord must own the property. Upload each image with a separate request.

## Viewing requests

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/viewing-requests` | Tenant | Request a viewing |
| GET | `/api/viewing-requests` | Tenant or landlord | List the caller's requests |
| GET | `/api/viewing-requests/:requestId` | Tenant or landlord | Get an authorized request |
| PUT | `/api/viewing-requests/:requestId` | Tenant or landlord | Cancel, approve, or decline |

A tenant creates a request with `property_id`, `preferred_date` (`YYYY-MM-DD`),
and `preferred_time` (`HH:mm`, 24-hour time). Tenants can cancel their own
requests; landlords can approve or decline requests for their properties.

## Favorites

All favorites endpoints require a tenant token.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/favorites` | List saved properties |
| POST | `/api/favorites/:propertyId` | Save an available property |
| DELETE | `/api/favorites/:propertyId` | Remove a saved property |

## Reviews

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/reviews` | Public | List reviews; accepts `property_id`, `page`, and `limit` |
| POST | `/api/reviews` | Tenant | Review a verified property |
| PUT | `/api/reviews/:reviewId` | Review owner | Update the owner's rating or comment |
| DELETE | `/api/reviews/:reviewId` | Review owner | Delete the owner's review |

Create a review with `property_id`, `rating` (1 to 5), and optional `comment`.
Each tenant can create one review per property.

## Admin

Every admin endpoint requires an admin token.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/landlords` | List landlords; optionally filter by `verification_status` |
| PUT | `/api/admin/landlords/:userId/verification` | Set status to `verified` or `rejected` |
| GET | `/api/admin/properties` | List properties; optionally filter by `verification_status` |
| PUT | `/api/admin/properties/:propertyId/verification` | Set status to `verified` or `rejected` |
| GET | `/api/admin/users` | List users; optionally filter by `role` or `account_status` |

Admin list endpoints accept `page` and `limit` (maximum 100). User list
responses never include password hashes.

## Common errors

Errors return a JSON body with `statusCode`, `message`, and `error`. Common
statuses include `400` for invalid input, `401` for missing/invalid login,
`403` for insufficient access, `404` for missing records, `409` for duplicate
records, and `500` for server/database errors.
