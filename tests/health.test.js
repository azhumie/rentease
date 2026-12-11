jest.mock("../src/config/supabase", () => ({
  from: jest.fn(() => ({
    select: jest.fn(() => ({
      limit: jest.fn().mockResolvedValue({ error: null }),
    })),
  })),
}));

const request = require("supertest");
const app = require("../src/app");

describe("RentEase API", () => {
  test("GET /health returns service status", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      service: "rentease-backend",
    });
  });

  test("GET /health/database confirms a Supabase connection", async () => {
    const response = await request(app).get("/health/database");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", database: "connected" });
  });

  test("Unknown routes return JSON 404", async () => {
    const response = await request(app).get("/unknown-route");
    expect(response.status).toBe(404);
    expect(response.body.statusCode).toBe(404);
  });
});
