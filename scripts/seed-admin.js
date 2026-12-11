require("dotenv").config();

const bcrypt = require("bcryptjs");
const supabase = require("../src/config/supabase");

function getAdminInput() {
  const input = {
    first_name: (process.env.ADMIN_FIRST_NAME || "").trim(),
    last_name: (process.env.ADMIN_LAST_NAME || "").trim(),
    email: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "",
    phone_number: (process.env.ADMIN_PHONE_NUMBER || "").trim(),
  };

  if (Object.values(input).some((value) => !value)) {
    throw new Error("Set all ADMIN_* values in .env before seeding the admin");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
  }
  if (
    input.password.length < 8 ||
    !/[A-Za-z]/.test(input.password) ||
    !/\d/.test(input.password)
  ) {
    throw new Error("ADMIN_PASSWORD must have at least 8 characters, a letter, and a number");
  }

  return input;
}

async function seedAdmin() {
  if (!supabase) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env");
  }

  const input = getAdminInput();
  const { data: existingUser, error: lookupError } = await supabase
    .from("users")
    .select("user_id,role")
    .eq("email", input.email)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Could not check the admin email: ${lookupError.message}`);
  }
  if (existingUser) {
    throw new Error("That email already belongs to an account; choose a different admin email");
  }

  const password_hash = await bcrypt.hash(input.password, 12);
  const { data, error } = await supabase
    .from("users")
    .insert({
      first_name: input.first_name,
      last_name: input.last_name,
      email: input.email,
      password_hash,
      phone_number: input.phone_number,
      role: "admin",
    })
    .select("user_id,email,role")
    .single();

  if (error) {
    throw new Error(`Could not create the admin account: ${error.message}`);
  }

  console.log(`Created admin account ${data.email} with user ID ${data.user_id}`);
}

seedAdmin().catch((error) => {
  console.error(`Admin seed failed: ${error.message}`);
  process.exitCode = 1;
});
