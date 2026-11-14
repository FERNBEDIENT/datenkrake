// Badge codes. A badge carries a link, rath.li/d/<id> (a 16×16 DataMatrix that
// a phone can open as well); the player is identified by <id> alone, so a link
// badge and a badge with just "<id>" on it are the same player. Scheme, host
// case and a trailing slash don't matter. Anything that isn't a badge link is
// kept as it is.

const BADGE_LINK = /^(?:https?:\/\/)?rath\.li\/d\/([^/?#\s]+)\/?$/i;

export function badgeId(code: string): string {
  const m = BADGE_LINK.exec(code);
  return m ? m[1]! : code;
}

// The badge link for an id, as printed on the badge.
export function badgeLink(id: string): string {
  return `rath.li/d/${id}`;
}
