import type { SocialEmbedSource } from 'social-embeds';
import { ReportedEmbed } from '../../components/reported-embed';
import { embedCodes, STREAMABLE_VIDEO } from '../../samples';

function facebookVideoIframe(): string {
  const sample = embedCodes('facebook').find((code) =>
    code.label.startsWith('Video, iframe without the post text'),
  );
  if (!sample) throw new Error('no Facebook video iframe sample');
  return sample.value;
}

const PLAYERS: { label: string; source: SocialEmbedSource }[] = [
  {
    label: 'YouTube',
    source: { url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' },
  },
  {
    label: 'TikTok',
    source: { url: 'https://www.tiktok.com/@tiktok/video/7704834703446117662' },
  },
  { label: 'Facebook video iframe', source: { html: facebookVideoIframe() } },
  { label: 'Vimeo', source: { url: 'https://vimeo.com/76979871' } },
  { label: 'Twitch', source: { url: 'https://www.twitch.tv/twitch' } },
  { label: 'Kick', source: { url: 'https://kick.com/kick' } },
  { label: 'Streamable', source: { url: STREAMABLE_VIDEO } },
];

export default function FacadePlayers() {
  return (
    <>
      <h1>Click to load</h1>
      <p>
        Every player with <code>facade</code> on: nothing of the platform loads
        until you tap the play button. The tap loads the player with autoplay on
        and keeps the poster until it has loaded. Only YouTube has a poster of
        its own.
      </p>
      {PLAYERS.map(({ label, source }) => (
        <article key={label}>
          <h3>{label}</h3>
          <ReportedEmbed {...source} facade />
        </article>
      ))}
    </>
  );
}
