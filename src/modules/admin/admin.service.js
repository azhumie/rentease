const crypto = require("crypto");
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

function decryptIdNumber(encryptedValue) {
  const keyHex = process.env.ID_ENCRYPTION_KEY || "";
  if (!/^[0-9a-f]{64}$/i.test(keyHex)) {
    throw httpError(500, "ID encryption key is missing or invalid");
  }

  const [ivValue, tagValue, dataValue] = encryptedValue.split(":");
  if (!ivValue || !tagValue || !dataValue) {
    throw httpError(500, "Stored ID data is invalid");
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      Buffer.from(keyHex, "hex"),
      Buffer.from(ivValue, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataValue, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    console.error(`Could not decrypt landlord ID: ${error.message}`);
    throw httpError(500, "Could not read landlord ID details");
  }
}

async function listLandlords(query) {
  requireSupabase();
  const page = query.page || 1;
  const limit = query.limit || 20;
  const start = (page - 1) * limit;
  let request = supabase
    .from("landlord_profiles")
    .select("profile_id,user_id,id_type,id_number,verification_status,verified_at", {
      count: "exact",
    })
    .order("profile_id", { ascending: true })
    .range(start, start + limit - 1);

  if (query.verification_status) {
    request = request.eq("verification_status", query.verification_status);
  }

  const { data: profiles, error, count } = await request;
  if (error) {
    console.error(`Could not list landlord profiles: ${error.message}`);
    throw httpError(500, "Could not load landlord profiles");
  }

  if (profiles.length === 0) {
    return { data: [], page, limit, total: count || 0 };
  }

  const userIds = profiles.map((profile) => profile.user_id);
  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("user_id,first_name,last_name,email,phone_number,account_status")
    .in("user_id", userIds);

  if (usersError) {
    console.error(`Could not load landlord account details: ${usersError.message}`);
    throw httpError(500, "Could not load landlord account details");
  }

  const usersById = new Map(users.map((user) => [user.user_id, user]));
  const data = profiles.map((profile) => ({
    profile_id: profile.profile_id,
    user: usersById.get(profile.user_id) || null,
    id_type: profile.id_type,
    id_number: decryptIdNumber(profile.id_number),
    verification_status: profile.verification_status,
    verified_at: profile.verified_at,
  }));

  return { data, page, limit, total: count || 0 };
}

async function verifyLandlord(userId, verificationStatus) {
  requireSupabase();
  const { data, error } = await supabase
    .from("landlord_profiles")
    .update({
      verification_status: verificationStatus,
      verified_at: verificationStatus === "verified" ? new Date().toISOString() : null,
    })
    .eq("user_id", userId)
    .select("profile_id,user_id,verification_status,verified_at")
    .maybeSingle();

  if (error) {
    console.error(`Could not update landlord verification: ${error.message}`);
    throw httpError(500, "Could not update landlord verification");
  }
  if (!data) {
    throw httpError(404, "Landlord profile was not found");
  }
  return data;
}

async function listProperties(query) {
  requireSupabase();
  const page = query.page || 1;
  const limit = query.limit || 20;
  const start = (page - 1) * limit;
  let request = supabase
    .from("properties")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(start, start + limit - 1);

  if (query.verification_status) {
    request = request.eq("verification_status", query.verification_status);
  }

  const { data, error, count } = await request;
  if (error) {
    console.error(`Could not list properties for admin: ${error.message}`);
    throw httpError(500, "Could not load properties");
  }
  return { data: data || [], page, limit, total: count || 0 };
}

async function verifyProperty(propertyId, verificationStatus) {
  requireSupabase();
  const { data, error } = await supabase
    .from("properties")
    .update({
      verification_status: verificationStatus,
      verified_at: verificationStatus === "verified" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("property_id", propertyId)
    .select("property_id,verification_status,verified_at")
    .maybeSingle();

  if (error) {
    console.error(`Could not update property verification: ${error.message}`);
    throw httpError(500, "Could not update property verification");
  }
  if (!data) {
    throw httpError(404, "Property was not found");
  }
  return data;
}

async function listUsers(query) {
  requireSupabase();
  const page = query.page || 1;
  const limit = query.limit || 20;
  const start = (page - 1) * limit;
  let request = supabase
    .from("users")
    .select(
      "user_id,first_name,last_name,email,phone_number,role,account_status,created_at,updated_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(start, start + limit - 1);

  if (query.role) {
    request = request.eq("role", query.role);
  }
  if (query.account_status) {
    request = request.eq("account_status", query.account_status);
  }

  const { data, error, count } = await request;
  if (error) {
    console.error(`Could not list users for admin: ${error.message}`);
    throw httpError(500, "Could not load users");
  }
  return { data: data || [], page, limit, total: count || 0 };
}

module.exports = {
  listLandlords,
  verifyLandlord,
  listProperties,
  verifyProperty,
  listUsers,
};
