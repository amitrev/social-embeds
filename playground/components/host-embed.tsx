'use client';

import { useMemo } from 'react';
import { SocialEmbed, type SocialEmbedSource } from 'social-embeds';
import { hasFixedBox, parseEmbed } from 'social-embeds/parser';

/** An embed as a news site renders it: players behind a facade, posts started 1000 px early. */
export function HostEmbed({
  eager = false,
  ...source
}: SocialEmbedSource & { eager?: boolean }) {
  const parsed = useMemo(
    () => parseEmbed(source.html ?? source.url ?? ''),
    [source.html, source.url],
  );
  const fixed = parsed !== null && hasFixedBox(parsed);
  if (eager)
    return <SocialEmbed {...(source as SocialEmbedSource)} lazy={false} />;
  return (
    <SocialEmbed
      {...(source as SocialEmbedSource)}
      facade
      rootMargin={fixed ? undefined : '1000px 0px'}
    />
  );
}
