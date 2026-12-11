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

function handleDatabaseError(message, error) {
  console.error(`${message}: ${error.message}`);
  return httpError(500, message);
}

async function listReviews(query) {
  requireSupabase();
  const page = query.page || 1;
  const limit = query.limit || 20;
  const start = (page - 1) * limit;
  let request = supabase
    .from("reviews")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(start, start + limit - 1);

  if (query.property_id) {
    request = request.eq("property_id", query.property_id);
  }

  const { data: reviews, error, count } = await request;
  if (error) {
    throw handleDatabaseError("Could not load reviews", error);
  }
  if (!reviews || reviews.length === 0) {
    return { data: [], page, limit, total: count || 0 };
  }

  const tenantIds = [...new Set(reviews.map((review) => review.tenant_id))];
  const { data: tenants, error: tenantsError } = await supabase
    .from("users")
    .select("user_id,first_name,last_name")
    .in("user_id", tenantIds);

  if (tenantsError) {
    throw handleDatabaseError("Could not load review authors", tenantsError);
  }

  const tenantMap = new Map((tenants || []).map((tenant) => [tenant.user_id, tenant]));
  const data = reviews.map((review) => ({
    ...review,
    tenant: tenantMap.get(review.tenant_id) || null,
  }));
  return { data, page, limit, total: count || 0 };
}

async function createReview(authUser, input) {
  requireSupabase();
  const tenantId = getUserId(authUser);
  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("property_id")
    .eq("property_id", input.property_id)
    .eq("verification_status", "verified")
    .maybeSingle();

  if (propertyError) {
    throw handleDatabaseError("Could not check the property", propertyError);
  }
  if (!property) {
    throw httpError(404, "Verified property was not found");
  }

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      property_id: input.property_id,
      tenant_id: tenantId,
      rating: input.rating,
      comment: input.comment || null,
    })
    .select("*")
    .single();

  if (error?.code === "23505") {
    throw httpError(409, "You have already reviewed this property");
  }
  if (error) {
    throw handleDatabaseError("Could not create review", error);
  }
  return data;
}

async function getReviewForTenant(reviewId, tenantId) {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("review_id", reviewId)
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not load review", error);
  }
  if (!data) {
    throw httpError(404, "Review was not found");
  }
  if (data.tenant_id !== tenantId) {
    throw httpError(403, "You can only change your own reviews");
  }
  return data;
}

async function updateReview(authUser, reviewId, input) {
  requireSupabase();
  const tenantId = getUserId(authUser);
  await getReviewForTenant(reviewId, tenantId);

  const { data, error } = await supabase
    .from("reviews")
    .update(input)
    .eq("review_id", reviewId)
    .select("*")
    .single();

  if (error) {
    throw handleDatabaseError("Could not update review", error);
  }
  return data;
}

async function deleteReview(authUser, reviewId) {
  requireSupabase();
  const tenantId = getUserId(authUser);
  await getReviewForTenant(reviewId, tenantId);

  const { error } = await supabase
    .from("reviews")
    .delete()
    .eq("review_id", reviewId);

  if (error) {
    throw handleDatabaseError("Could not delete review", error);
  }
  return { review_id: reviewId, deleted: true };
}

module.exports = { listReviews, createReview, updateReview, deleteReview };
