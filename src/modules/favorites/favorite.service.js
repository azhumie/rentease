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

function getTenantId(user) {
  const userId = Number(user.user_id || user.sub);
  if (!Number.isInteger(userId) || userId < 1) {
    throw httpError(401, "Authentication token is invalid");
  }
  return userId;
}

async function listFavorites(user) {
  requireSupabase();
  const tenantId = getTenantId(user);

  const { data: favorites, error } = await supabase
    .from("favorites")
    .select("property_id,created_at")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(`Could not load favorites: ${error.message}`);
    throw httpError(500, "Could not load favorites");
  }

  if (!favorites || favorites.length === 0) {
    return [];
  }

  const propertyIds = favorites.map((favorite) => favorite.property_id);
  const { data: properties, error: propertyError } = await supabase
    .from("properties")
    .select("*")
    .in("property_id", propertyIds)
    .eq("verification_status", "verified")
    .eq("availability_status", "available");

  if (propertyError) {
    console.error(`Could not load favorite properties: ${propertyError.message}`);
    throw httpError(500, "Could not load favorite properties");
  }

  const propertyMap = new Map(
    (properties || []).map((property) => [property.property_id, property])
  );

  return favorites
    .filter((favorite) => propertyMap.has(favorite.property_id))
    .map((favorite) => ({
      ...favorite,
      property: propertyMap.get(favorite.property_id),
    }));
}

async function addFavorite(user, propertyId) {
  requireSupabase();
  const tenantId = getTenantId(user);

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("property_id")
    .eq("property_id", propertyId)
    .eq("verification_status", "verified")
    .eq("availability_status", "available")
    .maybeSingle();

  if (propertyError) {
    console.error(`Could not check property: ${propertyError.message}`);
    throw httpError(500, "Could not check property");
  }
  if (!property) {
    throw httpError(404, "Available property was not found");
  }

  const { data, error } = await supabase
    .from("favorites")
    .insert({ tenant_id: tenantId, property_id: propertyId })
    .select("property_id,created_at")
    .single();

  if (error?.code === "23505") {
    throw httpError(409, "This property is already in your favorites");
  }
  if (error) {
    console.error(`Could not add favorite: ${error.message}`);
    throw httpError(500, "Could not add favorite");
  }

  return data;
}

async function removeFavorite(user, propertyId) {
  requireSupabase();
  const tenantId = getTenantId(user);

  const { data, error } = await supabase
    .from("favorites")
    .delete()
    .eq("tenant_id", tenantId)
    .eq("property_id", propertyId)
    .select("property_id")
    .maybeSingle();

  if (error) {
    console.error(`Could not remove favorite: ${error.message}`);
    throw httpError(500, "Could not remove favorite");
  }
  if (!data) {
    throw httpError(404, "Favorite was not found");
  }

  return { property_id: data.property_id, removed: true };
}

module.exports = { listFavorites, addFavorite, removeFavorite };