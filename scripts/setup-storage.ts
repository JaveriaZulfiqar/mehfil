/**
 * Creates the private photo bucket in the Supabase project named by .env.local. Safe to run again.
 * Run once for a new Supabase project: npm run setup:storage
 */
import { getSupabaseAdmin, PHOTO_BUCKET } from "../src/server/supabase";

async function main() {
  const storage = getSupabaseAdmin().storage;
  const { data: buckets, error } = await storage.listBuckets();
  if (error) throw new Error(`Could not reach Supabase Storage: ${error.message}`);
  if (buckets.some((b) => b.name === PHOTO_BUCKET)) {
    console.log(`Bucket "${PHOTO_BUCKET}" already exists. Nothing to do.`);
    return;
  }
  const { error: createError } = await storage.createBucket(PHOTO_BUCKET, { public: false });
  if (createError) throw new Error(`Could not create the bucket: ${createError.message}`);
  console.log(`Created private bucket "${PHOTO_BUCKET}".`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err.message ?? err);
    process.exit(1);
  });
