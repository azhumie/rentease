const supabase = require("../../config/supabase");
const cloudinary = require("../../config/cloudinary");
const { Readable } = require("stream");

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

async function ensureVerifiedLandlord(authUser) {
  const userId = getUserId(authUser);
  const { data: profile, error } = await supabase
    .from("landlord_profiles")
    .select("verification_status")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not check landlord verification", error);
  }
  if (!profile || profile.verification_status !== "verified") {
    throw httpError(403, "Landlord verification is required");
  }
  return userId;
}

async function createProperty(authUser, input) {
  requireSupabase();
  const landlordId = await ensureVerifiedLandlord(authUser);
  const { occupancies, amenity_ids = [], ...propertyInput } = input;

  const { data: property, error } = await supabase
    .from("properties")
    .insert({ ...propertyInput, landlord_id: landlordId })
    .select("*")
    .single();

  if (error) {
    throw handleDatabaseError("Could not create property", error);
  }

  const occupancyRows = occupancies.map((occupancy) => ({
    ...occupancy,
    property_id: property.property_id,
  }));
  const { error: occupancyError } = await supabase
    .from("property_occupancies")
    .insert(occupancyRows);

  if (occupancyError) {
    await supabase.from("properties").delete().eq("property_id", property.property_id);
    throw handleDatabaseError("Could not create property occupancies", occupancyError);
  }

  if (amenity_ids.length > 0) {
    const amenityRows = amenity_ids.map((amenity_id) => ({
      property_id: property.property_id,
      amenity_id,
    }));
    const { error: amenityError } = await supabase
      .from("property_amenities")
      .insert(amenityRows);

    if (amenityError) {
      await supabase.from("properties").delete().eq("property_id", property.property_id);
      throw handleDatabaseError("Could not add property amenities", amenityError);
    }
  }

  return getProperty(property.property_id);
}

async function listProperties(query) {
  requireSupabase();
  const page = query.page || 1;
  const limit = query.limit || 20;
  const start = (page - 1) * limit;

  let request = supabase
    .from("properties")
    .select("*", { count: "exact" })
    .eq("verification_status", "verified")
    .eq("availability_status", "available")
    .order("created_at", { ascending: false })
    .range(start, start + limit - 1);

  for (const field of ["city", "barangay", "property_type", "gender_policy"]) {
    if (query[field]) {
      request = request.eq(field, query[field]);
    }
  }

  const { data, error, count } = await request;
  if (error) {
    throw handleDatabaseError("Could not load properties", error);
  }
  return { data: data || [], page, limit, total: count || 0 };
}

async function getProperty(propertyId, publicOnly = false) {
  requireSupabase();
  const { data: property, error } = await supabase
    .from("properties")
    .select("*")
    .eq("property_id", propertyId)
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not load property", error);
  }
  if (!property) {
    throw httpError(404, "Property was not found");
  }
  if (
    publicOnly &&
    (property.verification_status !== "verified" || property.availability_status !== "available")
  ) {
    throw httpError(404, "Property was not found");
  }

  const [occupanciesResult, imagesResult] = await Promise.all([
    supabase
      .from("property_occupancies")
      .select("*")
      .eq("property_id", propertyId),
    supabase
      .from("property_images")
      .select("image_id,image_url,public_id,is_primary,sort_order")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
  ]);

  if (occupanciesResult.error) {
    throw handleDatabaseError("Could not load property occupancies", occupanciesResult.error);
  }
  if (imagesResult.error) {
    throw handleDatabaseError("Could not load property images", imagesResult.error);
  }

  return {
    ...property,
    occupancies: occupanciesResult.data || [],
    images: imagesResult.data || [],
  };
}

async function updateProperty(authUser, propertyId, input) {
  requireSupabase();
  const userId = getUserId(authUser);
  const { data: property, error: lookupError } = await supabase
    .from("properties")
    .select("landlord_id")
    .eq("property_id", propertyId)
    .maybeSingle();

  if (lookupError) {
    throw handleDatabaseError("Could not load property", lookupError);
  }
  if (!property) {
    throw httpError(404, "Property was not found");
  }
  if (property.landlord_id !== userId && authUser.role !== "admin") {
    throw httpError(403, "You can only update your own properties");
  }

  const { data, error } = await supabase
    .from("properties")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("property_id", propertyId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw handleDatabaseError("Could not update property", error);
  }
  return data;
}

async function deleteProperty(authUser, propertyId) {
  requireSupabase();
  const userId = getUserId(authUser);
  const { data: property, error: lookupError } = await supabase
    .from("properties")
    .select("landlord_id")
    .eq("property_id", propertyId)
    .maybeSingle();

  if (lookupError) {
    throw handleDatabaseError("Could not load property", lookupError);
  }
  if (!property) {
    throw httpError(404, "Property was not found");
  }
  if (property.landlord_id !== userId && authUser.role !== "admin") {
    throw httpError(403, "You can only delete your own properties");
  }

  const { error } = await supabase
    .from("properties")
    .delete()
    .eq("property_id", propertyId);

  if (error) {
    throw handleDatabaseError("Could not delete property", error);
  }
  return { property_id: propertyId, deleted: true };
}

async function uploadPropertyImage(authUser, propertyId, file) {
  requireSupabase();

  if (!file) {
    throw httpError(400, "Choose an image file");
  }

  const userId = getUserId(authUser);
  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("property_id,landlord_id")
    .eq("property_id", propertyId)
    .maybeSingle();

  if (propertyError) {
    throw handleDatabaseError("Could not load property", propertyError);
  }
  if (!property) {
    throw httpError(404, "Property was not found");
  }
  if (property.landlord_id !== userId) {
    throw httpError(403, "You can only add images to your own properties");
  }

  const config = cloudinary.config();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw httpError(503, "Cloudinary settings are missing");
  }

  const { data: existingImages, error: imageLookupError } = await supabase
    .from("property_images")
    .select("image_id")
    .eq("property_id", propertyId)
    .limit(1);

  if (imageLookupError) {
    throw handleDatabaseError("Could not check property images", imageLookupError);
  }

  let uploadedImage;
  try {
    uploadedImage = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `rentease/properties/${propertyId}`,
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }
          if (!result) {
            return reject(new Error("Cloudinary returned no image details"));
          }
          return resolve(result);
        }
      );

      Readable.from(file.buffer).pipe(stream);
    });
  } catch (error) {
    console.error(`Could not upload property image: ${error.message}`);
    throw httpError(502, "Could not upload property image");
  }

  const { data: image, error: insertError } = await supabase
    .from("property_images")
    .insert({
      property_id: propertyId,
      image_url: uploadedImage.secure_url,
      public_id: uploadedImage.public_id,
      is_primary: existingImages.length === 0,
    })
    .select("*")
    .single();

  if (insertError) {
    try {
      await cloudinary.uploader.destroy(uploadedImage.public_id);
    } catch (cleanupError) {
      console.error(`Could not remove unused Cloudinary image: ${cleanupError.message}`);
    }
    throw handleDatabaseError("Could not save property image", insertError);
  }

  return image;
}

module.exports = {
  createProperty,
  listProperties,
  getProperty,
  updateProperty,
  deleteProperty,
  uploadPropertyImage,
};