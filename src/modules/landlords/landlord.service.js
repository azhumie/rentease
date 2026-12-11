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

function getUserId(user) {
  const userId = Number(user.user_id || user.sub);
  if (!Number.isInteger(userId) || userId < 1) {
    throw httpError(401, "Authentication token is invalid");
  }
  return userId;
}

async function getProfile(userId) {
  requireSupabase();

  const { data, error } = await supabase
    .from("landlord_profiles")
    .select("profile_id,user_id,id_type,verification_status,verified_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error(`Could not load landlord profile: ${error.message}`);
    throw httpError(500, "Could not load landlord profile");
  }
  if (!data) {
    throw httpError(404, "Landlord profile was not found");
  }
  return data;
}

async function listProperties(authUser, query) {
  requireSupabase();
  const landlordId = getUserId(authUser);
  const page = query.page || 1;
  const limit = query.limit || 20;
  const start = (page - 1) * limit;

  let request = supabase
    .from("properties")
    .select("*", { count: "exact" })
    .eq("landlord_id", landlordId)
    .order("created_at", { ascending: false })
    .range(start, start + limit - 1);

  if (query.verification_status) {
    request = request.eq("verification_status", query.verification_status);
  }
  if (query.availability_status) {
    request = request.eq("availability_status", query.availability_status);
  }

  const { data: properties, error, count } = await request;
  if (error) {
    console.error(`Could not load landlord properties: ${error.message}`);
    throw httpError(500, "Could not load landlord properties");
  }

  if (!properties || properties.length === 0) {
    return { data: [], page, limit, total: count || 0 };
  }

  const propertyIds = properties.map((property) => property.property_id);
  const [occupanciesResult, imagesResult] = await Promise.all([
    supabase
      .from("property_occupancies")
      .select("*")
      .in("property_id", propertyIds),
    supabase
      .from("property_images")
      .select("image_id,property_id,image_url,public_id,is_primary,sort_order,uploaded_at")
      .in("property_id", propertyIds)
      .order("sort_order", { ascending: true }),
  ]);

  if (occupanciesResult.error) {
    console.error(`Could not load landlord property occupancies: ${occupanciesResult.error.message}`);
    throw httpError(500, "Could not load landlord property occupancies");
  }
  if (imagesResult.error) {
    console.error(`Could not load landlord property images: ${imagesResult.error.message}`);
    throw httpError(500, "Could not load landlord property images");
  }

  const occupanciesByProperty = new Map();
  for (const occupancy of occupanciesResult.data || []) {
    const occupancies = occupanciesByProperty.get(occupancy.property_id) || [];
    occupancies.push(occupancy);
    occupanciesByProperty.set(occupancy.property_id, occupancies);
  }

  const imagesByProperty = new Map();
  for (const image of imagesResult.data || []) {
    const images = imagesByProperty.get(image.property_id) || [];
    images.push(image);
    imagesByProperty.set(image.property_id, images);
  }

  const data = properties.map((property) => ({
    ...property,
    occupancies: occupanciesByProperty.get(property.property_id) || [],
    images: imagesByProperty.get(property.property_id) || [],
  }));

  return { data, page, limit, total: count || 0 };
}

module.exports = { getProfile, listProperties };
