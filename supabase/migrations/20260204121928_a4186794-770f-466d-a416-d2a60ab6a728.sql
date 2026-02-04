-- Create storage bucket for sponsor logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'sponsors',
  'sponsors',
  true,
  5242880, -- 5MB limit
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp']
);

-- Allow public read access to sponsors bucket
CREATE POLICY "Public can view sponsor logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'sponsors');

-- Allow anyone to upload sponsor logos (for simplicity in live events)
CREATE POLICY "Anyone can upload sponsor logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'sponsors');

-- Allow anyone to delete sponsor logos
CREATE POLICY "Anyone can delete sponsor logos"
ON storage.objects FOR DELETE
USING (bucket_id = 'sponsors');