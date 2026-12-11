const { createClient } = require("@supabase/supabase-js");
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

module.exports =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
