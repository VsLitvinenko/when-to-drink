import { downloadTgFile, getUserAvatarRef } from './user-avatar-helpers';
import { createHash } from 'node:crypto';
import { createLogChild } from '../../logs';

const logger = createLogChild('cache', 'userAvatar');

/**
 * Avatar cache.
 *
 * Telegram profile photos are fetched from the Bot API (api.telegram.org), which
 * stays reachable from the RU server, unlike the blocked t.me host. To avoid
 * hitting the Bot API on every render we keep two layers:
 *
 *  - `current` maps a Telegram user id to the version (file_unique_id) of their
 *    current avatar and an expiry. While it is fresh we serve bytes without any
 *    API call.
 *  - `entries` is keyed by `tgId:version`. Because the key includes the version,
 *    a changed avatar never resolves to a stale entry — the feedback about the
 *    cache key is respected even though the source is the Bot API, not a URL.
 *  - `negative` remembers users without a photo for a short while.
 */

export type CachedAvatar = {
  data: Buffer;
  contentType: string;
  etag: string;
};

type Entry = CachedAvatar & { fetchedAt: number };
type Pointer = { version: string; expiresAt: number };

// How long a resolved version is trusted before we ask Telegram again.
const HIT_TTL_MS = 60 * 60 * 1000;
// How long we remember that a user has no profile photo.
const MISS_TTL_MS = 10 * 60 * 1000;
// Upper bound on cached image bodies (~30 KB each, so ~6 MB in the worst case).
const MAX_ENTRIES = 200;

const entries = new Map<string, Entry>();
const current = new Map<number, Pointer>();
const negative = new Map<number, number>();

const entryKey = (tgId: number, version: string) => `${tgId}:${version}`;

const makeEtag = (data: Buffer) => `"${createHash('sha1').update(data).digest('hex').slice(0, 16)}"`;

const toCached = (entry: Entry): CachedAvatar => ({
  data: entry.data,
  contentType: entry.contentType,
  etag: entry.etag,
});

// Drop the least recently fetched entries once we exceed the limit.
const prune = () => {
  if (entries.size <= MAX_ENTRIES) {
    return;
  }
  const sorted = [...entries.entries()].sort((a, b) => a[1].fetchedAt - b[1].fetchedAt);
  const excess = entries.size - MAX_ENTRIES;
  for (let i = 0; i < excess; i += 1) {
    entries.delete(sorted[i][0]);
  }
};

export const getUserAvatar = async (tgId: number): Promise<CachedAvatar | null> => {
  const missedAt = negative.get(tgId);
  if (missedAt) {
    if (Date.now() - missedAt < MISS_TTL_MS) {
      return null;
    }
    negative.delete(tgId);
  }

  // Fast path: a fresh pointer lets us serve the cached body without a Bot API call.
  const pointer = current.get(tgId);
  if (pointer && pointer.expiresAt > Date.now()) {
    const entry = entries.get(entryKey(tgId, pointer.version));
    if (entry) {
      return toCached(entry);
    }
  }

  try {
    const ref = await getUserAvatarRef(tgId);
    if (!ref) {
      negative.set(tgId, Date.now());
      current.delete(tgId);
      return null;
    }

    const key = entryKey(tgId, ref.version);
    const existing = entries.get(key);
    if (existing) {
      // Same avatar as before, only the pointer went stale: just extend it.
      current.set(tgId, { version: ref.version, expiresAt: Date.now() + HIT_TTL_MS });
      return toCached(existing);
    }

    const bytes = await downloadTgFile(ref.fileId);
    if (!bytes) {
      negative.set(tgId, Date.now());
      current.delete(tgId);
      return null;
    }

    const entry: Entry = {
      data: bytes.data,
      contentType: bytes.contentType,
      etag: makeEtag(bytes.data),
      fetchedAt: Date.now(),
    };
    entries.set(key, entry);
    prune();
    current.set(tgId, { version: ref.version, expiresAt: Date.now() + HIT_TTL_MS });
    return toCached(entry);
  } catch (e) {
    logger.warn('cannot resolve user avatar', { tgId, error: (e as Error)?.message });
    negative.set(tgId, Date.now());
    current.delete(tgId);
    return null;
  }
};
