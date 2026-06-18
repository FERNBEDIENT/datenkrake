// storage_path (absolute server path, Windows- or POSIX-style) → browser URL under
// /thumbs/ (nginx routes that prefix to the API's static handler). Same heuristic
// as the per-page helpers: slice from the THUMB_DIR's own "/thumbs/" segment, with
// a tail-segments fallback for exotic THUMB_DIR values ("channels/<id>/<file>" for
// channel images, "<videoId>/<file>" for video thumbnails).
export function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  const parts = norm.split("/");
  const keep = parts[parts.length - 3] === "channels" ? 3 : 2;
  return `/thumbs/${parts.slice(-keep).join("/")}`;
}
