/**
 * The inspector's social summary is a read-only projection of the relationship owner: reciprocal
 * scores stay owned by `relationships.ts`, and the panel never re-parses prefixes or thresholds.
 */
import { describe, expect, it } from 'vitest';
import { FRIEND_CLOSE_THRESHOLD, summarizeSocialBonds } from '../src/game/relationships';
import { human } from '../src/test/factories';

describe('read-only social bond summary', () => {
  it('orders friends and feuds by score with a stable id tie-break', () => {
    const settler = human(1, {
      friendships: {
        friend_3: FRIEND_CLOSE_THRESHOLD + 5,
        friend_2: 20,
        friend_4: FRIEND_CLOSE_THRESHOLD + 5,
      },
      feuds: { feud_9: 30, feud_8: 30 },
    });

    const summary = summarizeSocialBonds(settler);

    expect(summary.friends.map((entry) => entry.id)).toEqual([3, 4, 2]);
    expect(summary.friends[0]?.close).toBe(true);
    expect(summary.friends[2]?.close).toBe(false);
    expect(summary.closeFriends).toBe(2);
    expect(summary.feuds.map((entry) => entry.id)).toEqual([8, 9]);
    expect(summary.activeFeuds).toBe(2);
  });

  it('ignores malformed, zero and negative entries instead of inventing bonds', () => {
    const settler = human(1, {
      friendships: { friend_bad: 40, friend_0: 40, friend_2: 0, friend_3: -5 },
      feuds: { feud_nan: Number.NaN, feud_4: 0 },
    });

    const summary = summarizeSocialBonds(settler);

    expect(summary.friends).toEqual([]);
    expect(summary.feuds).toEqual([]);
    expect(summary.closeFriends).toBe(0);
    expect(summary.activeFeuds).toBe(0);
  });
});
