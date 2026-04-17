export interface UploadResult {
  fileUrl: string;
  fileName: string;
  size: number;
  mimeType: string;
}

/**
 * Uploads a file to the server and returns the stored file URL + original name.
 * Uses the same base URL resolution as the rest of the API (relative /api/uploads).
 */
export async function uploadFile(file: File): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch("/api/uploads", {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Upload failed: ${res.status}`);
  }

  return res.json() as Promise<UploadResult>;
}
