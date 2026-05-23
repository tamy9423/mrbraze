import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL      = "https://fyxcfqfcrukbkkczhhnn.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ5eGNmcWZjcnVrYmtrY3poaG5uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNTI4NjUsImV4cCI6MjA5NDkyODg2NX0.r7cOdvfr5wciLKw_1rR_gyJHLrrq-P163NoOoU-sTBU";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);