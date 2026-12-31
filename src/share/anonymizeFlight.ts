/** The date, with no flight number after it. */
const DATE = /^HFDTE(?:DATE:)?\d{6}/;
/** Time, position, fix validity and both altitudes: what follows is specific to each instrument. */
const FIX_LENGTH = 35;

/**
 * Keeps of an IGC file only what the replay needs: the date and the GPS points. Allowing only these lines
 * also removes the names that an unusual line could hold, such as comments, tasks and waypoints.
 */
export function anonymizeFlight(text: string): string {
  const lines: string[] = [];
  for (const line of text.split(/\r?\n/).map((raw) => raw.trim())) {
    const date = DATE.exec(line);
    if (date) {
      lines.push(date[0]);
    } else if (line.startsWith('B')) {
      lines.push(line.slice(0, FIX_LENGTH));
    }
  }
  return lines.join('\r\n');
}
