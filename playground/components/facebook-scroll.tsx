import type { SocialEmbedSource } from 'social-embeds';
import { embedCodes } from '../samples';
import { HostEmbed } from './host-embed';

function facebookCode(prefix: string): string {
  const sample = embedCodes('facebook').find((code) =>
    code.label.startsWith(prefix),
  );
  if (!sample) throw new Error(`no Facebook sample "${prefix}"`);
  return sample.value;
}

const FACEBOOK: SocialEmbedSource[] = [
  { url: 'https://www.facebook.com/facebook/posts/1710463914458955' },
  { html: facebookCode('Post, iframe from the Embed dialog') },
  { url: 'https://www.facebook.com/facebook/videos/10153231379946729/' },
  { html: facebookCode('Reel, iframe with the post text') },
  { html: facebookCode('Video, SDK code') },
  { html: facebookCode('Post, SDK code') },
];

const YOUTUBE: SocialEmbedSource = {
  url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
};

// 24 Facebook embeds and 4 players, as in a news article.
const EMBEDS: SocialEmbedSource[] = Array.from({ length: 28 }, (_, index) =>
  index % 7 === 6 ? YOUTUBE : FACEBOOK[index % FACEBOOK.length],
);

const PARAGRAPH =
  'This paragraph stands in for article text. A reader scrolls past it, and nothing on screen should move while they do: an embed that grows should do so below the viewport.';

/** `scripts/measure-scroll-cls.mjs` scrolls this page; it finds each embed by `data-embed-index`. */
export function FacebookScroll({ eager }: { eager: boolean }) {
  return (
    <>
      <h1>Scrolling past Facebook embeds</h1>
      <p>
        {eager
          ? 'Every embed loads with the page (lazy off).'
          : 'As a news site renders them: players behind a facade, posts started 1000 px before the viewport.'}
      </p>
      {EMBEDS.map((source, index) => (
        <section key={index} data-embed-index={index}>
          <p>{PARAGRAPH}</p>
          <p>{PARAGRAPH}</p>
          <HostEmbed {...source} eager={eager} />
        </section>
      ))}
      <p>{PARAGRAPH}</p>
    </>
  );
}
