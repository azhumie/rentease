const bcrypt = require("bcryptjs");
const supabase = require("../../config/supabase");

const profileFields =
  "user_id,first_name,last_name,email,phone_number,role,account_status,created_at,updated_at";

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

function getUserId(user) {
  const userId = Number(user.user_id || user.sub);
  if (!Number.isInteger(userId) || userId < 1) {
    throw httpError(401, "Authentication token is invalid");
  }
  return userId;
}

function handleDatabaseError(message, error) {
  console.error(`${message}: ${error.message}`);
  return httpError(500, message);
}

async function getProfile(authUser) {
  requireSupabase();
  const userId = getUserId(authUser);
  const { data, error } = await supabase
    .from("users")
    .select(profileFields)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not load user profile", error);
  }
  if (!data) {
    throw httpError(404, "User profile was not found");
  }
  return data;
}

async function updateProfile(authUser, input) {
  requireSupabase();
  const userId = getUserId(authUser);
  const updates = { ...input, updated_at: new Date().toISOString() };

  if (updates.password) {
    updates.password_hash = await bcrypt.hash(updates.password, 10);
    delete updates.password;
  }

  const { data, error } = await supabase
    .from("users")
    .update(updates)
    .eq("user_id", userId)
    .select(profileFields)
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      throw httpError(409, "An account with this email already exists");
    }
    throw handleDatabaseError("Could not update user profile", error);
  }
  if (!data) {
    throw httpError(404, "User profile was not found");
  }
  return data;
}

module.exports = { getProfile, updateProfile };
