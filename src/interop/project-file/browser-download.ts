/** Download initiation only: browsers expose no reliable confirmation of the disk write. */
export function browserProjectDownload(text: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  let anchor: HTMLAnchorElement | undefined;
  try {
    anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor?.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Same download initiation for other text files (e.g. the room list as CSV). */
export function browserTextDownload(text: string, filename: string, type: string): void {
  browserBytesDownload(text, filename, type);
}

/** Same download initiation for a file given as bytes (e.g. the room list as Excel). */
export function browserBytesDownload(
  content: string | Uint8Array,
  filename: string,
  type: string,
): void {
  const url = URL.createObjectURL(new Blob([content as BlobPart], { type }));
  let anchor: HTMLAnchorElement | undefined;
  try {
    anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor?.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
