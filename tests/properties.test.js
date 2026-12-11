const mockFrom = jest.fn();

jest.mock("../src/config/supabase", () => ({ from: mockFrom }));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

function makeToken(role, userId) {
  return jwt.sign(
    { user_id: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

describe("Property routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-with-at-least-32-bytes";
    mockFrom.mockReset();
  });

  test("blocks tenants from creating properties", async () => {
    const token = makeToken("tenant", 17);

    const response = await request(app)
      .post("/api/properties")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Test room",
        property_type: "room",
        barangay: "Poblacion",
        city: "Cebu City",
        occupancies: [
          {
            occupancy_type: "solo",
            monthly_rent: 5000,
            available_slots: 1,
          },
        ],
      });

    expect(response.status).toBe(403);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test("lists properties publicly", async () => {
    const eq = jest.fn().mockReturnThis();
    const query = {
      select: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      eq,
      then(resolve) {
        resolve({ data: [], count: 0, error: null });
      },
    };
    mockFrom.mockReturnValue(query);

    const response = await request(app).get("/api/properties");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [],
      page: 1,
      limit: 20,
      total: 0,
    });
    expect(eq).toHaveBeenCalledWith("verification_status", "verified");
    expect(eq).toHaveBeenCalledWith("availability_status", "available");
  });

  test("does not show unverified properties in public details", async () => {
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: {
          property_id: 8,
          verification_status: "pending",
          availability_status: "available",
        },
        error: null,
      }),
    };
    mockFrom.mockReturnValue(query);

    const response = await request(app).get("/api/properties/8");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Property was not found");
    expect(mockFrom).toHaveBeenCalledTimes(1);
  });
});
