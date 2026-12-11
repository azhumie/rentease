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

async function createRequest(authUser, input) {
  requireSupabase();
  const tenantId = getUserId(authUser);

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("property_id,verification_status,availability_status")
    .eq("property_id", input.property_id)
    .maybeSingle();

  if (propertyError) {
    throw handleDatabaseError("Could not check the property", propertyError);
  }
  if (
    !property ||
    property.verification_status !== "verified" ||
    property.availability_status !== "available"
  ) {
    throw httpError(404, "Property is not available for viewing requests");
  }

  const { data, error } = await supabase
    .from("viewing_requests")
    .insert({
      property_id: input.property_id,
      tenant_id: tenantId,
      preferred_date: input.preferred_date,
      preferred_time: input.preferred_time,
    })
    .select("*")
    .single();

  if (error?.code === "23505") {
    throw httpError(409, "You already have a pending request for this property");
  }
  if (error) {
    throw handleDatabaseError("Could not create viewing request", error);
  }
  return data;
}

async function listRequests(authUser) {
  requireSupabase();
  const userId = getUserId(authUser);

  if (authUser.role === "tenant") {
    const { data, error } = await supabase
      .from("viewing_requests")
      .select("*")
      .eq("tenant_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw handleDatabaseError("Could not load viewing requests", error);
    }
    return data || [];
  }

  const { data: properties, error: propertyError } = await supabase
    .from("properties")
    .select("property_id")
    .eq("landlord_id", userId);

  if (propertyError) {
    throw handleDatabaseError("Could not load landlord properties", propertyError);
  }

  const propertyIds = (properties || []).map((property) => property.property_id);
  if (propertyIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("viewing_requests")
    .select("*")
    .in("property_id", propertyIds)
    .order("created_at", { ascending: false });

  if (error) {
    throw handleDatabaseError("Could not load viewing requests", error);
  }
  return data || [];
}

async function getRequestAndProperty(requestId) {
  const { data: viewingRequest, error } = await supabase
    .from("viewing_requests")
    .select("*")
    .eq("request_id", requestId)
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not load viewing request", error);
  }
  if (!viewingRequest) {
    throw httpError(404, "Viewing request was not found");
  }

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("property_id,landlord_id")
    .eq("property_id", viewingRequest.property_id)
    .maybeSingle();

  if (propertyError) {
    throw handleDatabaseError("Could not check property owner", propertyError);
  }
  if (!property) {
    throw httpError(404, "Property was not found");
  }

  return { viewingRequest, property };
}

function checkCanView(authUser, viewingRequest, property) {
  const userId = getUserId(authUser);

  if (authUser.role === "tenant" && viewingRequest.tenant_id !== userId) {
    throw httpError(403, "You can only view your own requests");
  }
  if (authUser.role === "landlord" && property.landlord_id !== userId) {
    throw httpError(403, "You can only view requests for your properties");
  }
}

async function getRequest(authUser, requestId) {
  requireSupabase();
  const { viewingRequest, property } = await getRequestAndProperty(requestId);
  checkCanView(authUser, viewingRequest, property);
  return viewingRequest;
}

async function updateRequest(authUser, requestId, input) {
  requireSupabase();
  const userId = getUserId(authUser);
  const { viewingRequest, property } = await getRequestAndProperty(requestId);

  const updates = {
    status: input.status,
    updated_at: new Date().toISOString(),
  };

  if (authUser.role === "tenant") {
    if (viewingRequest.tenant_id !== userId) {
      throw httpError(403, "You can only update your own requests");
    }
    if (input.status !== "cancelled" || input.landlord_response !== undefined) {
      throw httpError(403, "Tenants can only cancel their own requests");
    }
    if (!["pending", "approved"].includes(viewingRequest.status)) {
      throw httpError(409, "This request can no longer be cancelled");
    }
  } else {
    if (property.landlord_id !== userId) {
      throw httpError(403, "You can only update requests for your properties");
    }
    if (!["approved", "declined"].includes(input.status)) {
      throw httpError(403, "Landlords can only approve or decline requests");
    }
    if (viewingRequest.status !== "pending") {
      throw httpError(409, "Only pending requests can be answered");
    }
    if (input.landlord_response !== undefined) {
      updates.landlord_response = input.landlord_response;
    }
  }

  const { data, error } = await supabase
    .from("viewing_requests")
    .update(updates)
    .eq("request_id", requestId)
    .select("*")
    .single();

  if (error) {
    throw handleDatabaseError("Could not update viewing request", error);
  }
  return data;
}

module.exports = {
  createRequest,
  listRequests,
  getRequest,
  updateRequest,
};