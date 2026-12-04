const SUPABASE_URL = "https://plyjdahdnfssonegljoj.supabase.co/rest/v1/";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_iwnEfFen-fvy4C1C6luEww_wiq65DOB";

const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("EDUSEX conectado a Supabase");