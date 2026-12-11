const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const supabase = require("../../config/supabase");

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function requireSupabase() {
  if (!supabase) {
    throw httpError(503, "Database settings are missing");
  }
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw httpError(500, "JWT secret is missing or too short");
  }
  return secret;
}

function encryptIdNumber(idNumber) {
  const keyHex = process.env.ID_ENCRYPTION_KEY || "";
  if (!/^[0-9a-f]{64}$/i.test(keyHex)) {
    throw httpError(500, "ID encryption key must be 64 hexadecimal characters");
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), iv);
  const encrypted = Buffer.concat([
    cipher.update(idNumber, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

function createToken(user) {
  return jwt.sign(
    { user_id: user.user_id, role: user.role },
    getJwtSecret(),
    { subject: String(user.user_id), expiresIn: "24h" }
  );
}

function publicUser(user) {
  return {
    user_id: user.user_id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    phone_number: user.phone_number,
    role: user.role,
    account_status: user.account_status,
  };
}

function handleDatabaseError(message, error) {
  console.error(`${message}: ${error.message}`);
  if (error.code === "23505") {
    return httpError(409, "An account with this email already exists");
  }
  return httpError(500, message);
}

async function register(input) {
  requireSupabase();
  getJwtSecret();

  const email = input.email.toLowerCase();
  const encryptedId =
    input.role === "landlord" ? encryptIdNumber(input.id_number) : null;

  const { data: existingUser, error: lookupError } = await supabase
    .from("users")
    .select("user_id")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) {
    throw handleDatabaseError("Could not check account details", lookupError);
  }
  if (existingUser) {
    throw httpError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const { data: user, error: insertError } = await supabase
    .from("users")
    .insert({
      first_name: input.first_name,
      last_name: input.last_name,
      email,
      password_hash: passwordHash,
      phone_number: input.phone_number,
      role: input.role,
    })
    .select("user_id,first_name,last_name,email,phone_number,role,account_status")
    .single();

  if (insertError) {
    throw handleDatabaseError("Could not create account", insertError);
  }

  if (input.role === "landlord") {
    const { error: profileError } = await supabase.from("landlord_profiles").insert({
      user_id: user.user_id,
      id_type: input.id_type,
      id_number: encryptedId,
    });

    if (profileError) {
      const { error: cleanupError } = await supabase
        .from("users")
        .delete()
        .eq("user_id", user.user_id);

      if (cleanupError) {
        console.error(`Could not remove incomplete landlord account: ${cleanupError.message}`);
      }
      throw handleDatabaseError("Could not create landlord profile", profileError);
    }
  }

  return { user: publicUser(user), token: createToken(user) };
}

async function login(input) {
  requireSupabase();
  getJwtSecret();

  const { data: user, error } = await supabase
    .from("users")
    .select("user_id,first_name,last_name,email,phone_number,role,account_status,password_hash")
    .eq("email", input.email.toLowerCase())
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not check login details", error);
  }

  if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
    throw httpError(401, "Email or password is incorrect");
  }
  if (user.account_status !== "active") {
    throw httpError(403, "This account is not active");
  }

  return { user: publicUser(user), token: createToken(user) };
}

module.exports = { login, register };
