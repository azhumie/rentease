const supabase = require("../../config/supabase");

async function listAmenities() {
  if (!supabase) {
    const error = new Error("Database settings are missing");
    error.statusCode = 503;
    throw error;
  }

  const { data, error } = await supabase
    .from("amenities")
    .select("amenity_id,name")
    .order("name", { ascending: true });

  if (error) {
    console.error(`Could not load amenities: ${error.message}`);
    const serviceError = new Error("Could not load amenities");
    serviceError.statusCode = 500;
    throw serviceError;
  }

  return data || [];
}

module.exports = { listAmenities };
