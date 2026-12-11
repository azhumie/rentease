const mockFrom = jest.fn();

jest.mock("../src/config/supabase", () => ({ from: mockFrom }));

const bcrypt = require("bcryptjs");
const request = require("supertest");
const app = require("../src/app");

const validRegistration = {
  first_name: "Ava",
  last_name: "Santos",
  email: "ava@example.com",
  password: "RentEase123",
  phone_number: "09171234567",
};

function queryResult(data, error = null) {
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn().mockResolvedValue({ data, error }),
    insert: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data, error }),
  };
  return query;
}

describe("Auth routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-with-at-least-32-bytes";
    mockFrom.mockReset();
  });

  test("registers a tenant and returns a token without the password hash", async () => {
    const user = {
      user_id: 17,
      first_name: "Ava",
      last_name: "Santos",
      email: "ava@example.com",
      phone_number: "09171234567",
      role: "tenant",
      account_status: "active",
    };
    const lookup = queryResult(null);
    const insert = queryResult(user);
    mockFrom.mockReturnValueOnce(lookup).mockReturnValueOnce(insert);

    const response = await request(app)
      .post("/api/auth/register")
      .send(validRegistration);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual(user);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.password_hash).toBeUndefined();
    expect(await bcrypt.compare("RentEase123", insert.insert.mock.calls[0][0].password_hash)).toBe(true);
  });

  test("does not allow public admin registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ ...validRegistration, role: "admin" });

    expect(response.status).toBe(400);
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
