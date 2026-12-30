/** Saves a file on the device, in the downloads of the browser. */
export function download(blob: Blob, name: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The download starts after the click: the file must still be there.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
