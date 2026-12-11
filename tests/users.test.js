const mockFrom = jest.fn();

jest.mock("../src/config/supabase", () => ({ from: mockFrom }));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const profile = {
  user_id: 17,
  first_name: "Ava",
  last_name: "Santos",
  email: "ava@example.com",
  phone_number: "09171234567",
  role: "tenant",
  account_status: "active",
  created_at: "2026-12-10T00:00:00.000Z",
  updated_at: "2026-12-10T00:00:00.000Z",
};

function makeQuery(data) {
  return {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn().mockResolvedValue({ data, error: null }),
    update: jest.fn().mockReturnThis(),
  };
}

describe("User profile routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-with-at-least-32-bytes";
    mockFrom.mockReset();
  });

  test("gets the signed-in user's profile", async () => {
    mockFrom.mockReturnValueOnce(makeQuery(profile));
    const token = jwt.sign({ user_id: profile.user_id, role: profile.role }, process.env.JWT_SECRET);

    const response = await request(app)
      .get("/api/users/profile")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual(profile);
  });

  test("rejects profile access without a token", async () => {
    const response = await request(app).get("/api/users/profile");

    expect(response.status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test("rejects an empty profile update", async () => {
    const token = jwt.sign({ user_id: profile.user_id, role: profile.role }, process.env.JWT_SECRET);
    const response = await request(app)
      .put("/api/users/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
