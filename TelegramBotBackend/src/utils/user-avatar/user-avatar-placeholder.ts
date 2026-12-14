import { createHash } from 'node:crypto';
import { IUserDb } from '../../database';

/**
 * Placeholder avatar for users without a profile photo.
 *
 * It is generated on the server (deterministic gradient + initials) instead of
 * being substituted on the client, so the endpoint always answers with 200 and
 * the browser can cache the image like any other avatar. This avoids repeated
 * requests caused by an uncached 404 on every re-render.
 */

export type TUserAvatarPlaceholder = {
  data: Buffer;
  contentType: string;
  etag: string;
};

type PlaceholderUser = Pick<IUserDb, 'tgId' | 'firstName' | 'lastName' | 'username'>;

const SIZE = 320;
const FONT_FAMILY = "-apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

const firstChar = (value?: string | null): string => {
  const trimmed = (value ?? '').trim();
  return trimmed ? Array.from(trimmed)[0] : '';
};

const getInitials = (user: PlaceholderUser): string => {
  let initials = `${firstChar(user.firstName)}${firstChar(user.lastName)}`.toUpperCase();
  if (!initials) {
    initials = firstChar(user.username?.replace(/^@/, '')).toUpperCase();
  }
  return Array.from(initials || '?').slice(0, 2).join('');
};

const hashString = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

const escapeXml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&apos;';
    }
  });

export const buildUserAvatarPlaceholder = (user: PlaceholderUser): TUserAvatarPlaceholder => {
  const initials = getInitials(user);
  const hue = hashString(String(user.tgId)) % 360;
  const from = `hsl(${hue}, 58%, 55%)`;
  const to = `hsl(${(hue + 35) % 360}, 62%, 42%)`;
  const fontSize = Array.from(initials).length === 1 ? 148 : 128;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>` +
    `</linearGradient></defs>` +
    `<circle cx="160" cy="160" r="160" fill="url(#g)"/>` +
    `<text x="160" y="160" dy="0.35em" text-anchor="middle" fill="#ffffff" ` +
    `font-family="${FONT_FAMILY}" font-size="${fontSize}" font-weight="600">${escapeXml(initials)}</text>` +
    `</svg>`;

  return {
    data: Buffer.from(svg, 'utf8'),
    contentType: 'image/svg+xml; charset=utf-8',
    etag: `"${createHash('sha1').update(svg).digest('hex').slice(0, 16)}"`,
  };
};
