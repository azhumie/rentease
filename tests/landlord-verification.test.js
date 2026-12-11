const mockFrom = jest.fn();

jest.mock("../src/config/supabase", () => ({ from: mockFrom }));

const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const encryptionKey = "ab".repeat(32);

function makeToken(role, userId) {
  return jwt.sign({ user_id: userId, role }, process.env.JWT_SECRET);
}

function encryptId(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(encryptionKey, "hex"), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${encrypted.toString("base64")}`;
}

function makeQuery({ data = null, error = null, count = null } = {}) {
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    range: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn().mockResolvedValue({ data, error }),
    in: jest.fn().mockResolvedValue({ data, error }),
    then: (resolve, reject) => Promise.resolve({ data, error, count }).then(resolve, reject),
  };
  return query;
}

describe("Landlord verification", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-with-at-least-32-bytes";
    process.env.ID_ENCRYPTION_KEY = encryptionKey;
    mockFrom.mockReset();
  });

  test("lets a landlord see their verification status without exposing the ID number", async () => {
    const profile = {
      profile_id: 3,
      user_id: 17,
      id_type: "School ID",
      verification_status: "pending",
      verified_at: null,
    };
    mockFrom.mockReturnValueOnce(makeQuery({ data: profile }));

    const response = await request(app)
      .get("/api/landlords/profile")
      .set("Authorization", `Bearer ${makeToken("landlord", 17)}`);

    expect(response.status).toBe(200);
    expect(response.body.profile).toEqual(profile);
    expect(response.body.profile.id_number).toBeUndefined();
  });

  test("blocks a tenant from admin landlord routes", async () => {
    const response = await request(app)
      .get("/api/admin/landlords")
      .set("Authorization", `Bearer ${makeToken("tenant", 17)}`);

    expect(response.status).toBe(403);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test("lets an admin approve a landlord", async () => {
    const updatedProfile = {
      profile_id: 3,
      user_id: 17,
      verification_status: "verified",
      verified_at: "2026-12-10T00:00:00.000Z",
    };
    mockFrom.mockReturnValueOnce(makeQuery({ data: updatedProfile }));

    const response = await request(app)
      .put("/api/admin/landlords/17/verification")
      .set("Authorization", `Bearer ${makeToken("admin", 1)}`)
      .send({ verification_status: "verified" });

    expect(response.status).toBe(200);
    expect(response.body.profile).toMatchObject({
      user_id: 17,
      verification_status: "verified",
    });
  });

  test("lets an admin approve a property", async () => {
    const updatedProperty = {
      property_id: 8,
      verification_status: "verified",
      verified_at: "2026-12-10T00:00:00.000Z",
    };
    mockFrom.mockReturnValueOnce(makeQuery({ data: updatedProperty }));

    const response = await request(app)
      .put("/api/admin/properties/8/verification")
      .set("Authorization", `Bearer ${makeToken("admin", 1)}`)
      .send({ verification_status: "verified" });

    expect(response.status).toBe(200);
    expect(response.body.property).toMatchObject({
      property_id: 8,
      verification_status: "verified",
    });
  });

  test("shows the decrypted ID only to an admin", async () => {
    const profileQuery = makeQuery({
      data: [{
        profile_id: 3,
        user_id: 17,
        id_type: "School ID",
        id_number: encryptId("TEST-ID-123"),
        verification_status: "pending",
        verified_at: null,
      }],
      count: 1,
    });
    const usersQuery = makeQuery({
      data: [{
        user_id: 17,
        first_name: "Ava",
        last_name: "Santos",
        email: "ava@example.com",
        phone_number: "09171234567",
        account_status: "active",
      }],
    });
    mockFrom.mockReturnValueOnce(profileQuery).mockReturnValueOnce(usersQuery);

    const response = await request(app)
      .get("/api/admin/landlords")
      .set("Authorization", `Bearer ${makeToken("admin", 1)}`);

    expect(response.status).toBe(200);
    expect(response.body.data[0].id_number).toBe("TEST-ID-123");
    expect(response.body.data[0].user.email).toBe("ava@example.com");
  });
});
