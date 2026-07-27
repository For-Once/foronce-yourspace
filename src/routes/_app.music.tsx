import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Play, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Whisper } from "@/components/PageHeader";
import { useLocalStorage, uid } from "@/lib/use-local-storage";
import { affirm } from "@/lib/affirm";

export const Route = createFileRoute("/_app/music")({
  head: () => ({
    meta: [
      { title: "Music for every mood — For Once" },
      {
        name: "description",
        content:
          "Playlists sorted by feelings, not genres — happy, sad, dancing, angry, in love, in the world's most-listened languages. For good days and bad ones.",
      },
      { property: "og:title", content: "Music for every mood — For Once" },
      {
        property: "og:description",
        content:
          "Happy, sad, joyful, dancing, heartbroken — playlists for whatever you feel, in the languages people listen to most.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MusicPage,
});

type VibeKey =
  | "sad"
  | "calm"
  | "angry"
  | "happy"
  | "dance"
  | "love"
  | "nostalgic"
  | "focus";

interface Vibe {
  key: VibeKey;
  label: string;
  emoji: string;
  blurb: string;
}

// Every kind of day gets a shelf — not just the hard ones.
const VIBES: Vibe[] = [
  { key: "happy", label: "Happy", emoji: "☀️", blurb: "for when it's actually a good day" },
  { key: "dance", label: "Dance it out", emoji: "🪩", blurb: "room-spinning, floor-shaking energy" },
  { key: "love", label: "In love / in feelings", emoji: "💌", blurb: "soft, warm, a little dizzy" },
  { key: "calm", label: "Calm", emoji: "🌙", blurb: "slow breathing, low lights" },
  { key: "sad", label: "Sad", emoji: "🌧️", blurb: "let it come out" },
  { key: "angry", label: "Angry", emoji: "🔥", blurb: "loud, so you don't have to be" },
  { key: "nostalgic", label: "Nostalgic", emoji: "📼", blurb: "songs that smell like an old year" },
  { key: "focus", label: "Focus", emoji: "📖", blurb: "quiet company while you work" },
];

interface Feeling {
  title: string;
  vibe: VibeKey;
  query: string;
}

const FEELINGS: Feeling[] = [
  // happy
  { title: "I'm happy and I want to stay here", vibe: "happy", query: "happy feel good" },
  { title: "Something good finally happened", vibe: "happy", query: "celebration uplifting" },
  { title: "I want to feel hopeful again", vibe: "happy", query: "hopeful uplifting" },
  { title: "Sunny morning, windows open", vibe: "happy", query: "sunny morning cheerful" },
  // dance
  { title: "I want to dance alone in my room", vibe: "dance", query: "dance party" },
  { title: "Everything is loud and I love it", vibe: "dance", query: "high energy club hits" },
  { title: "Getting ready, feeling like that", vibe: "dance", query: "getting ready hype" },
  { title: "Joyful, silly, no thoughts", vibe: "dance", query: "fun upbeat joyful" },
  // love
  { title: "I like someone a stupid amount", vibe: "love", query: "romantic love songs" },
  { title: "Slow songs for slow evenings", vibe: "love", query: "slow romantic acoustic" },
  { title: "I miss them", vibe: "love", query: "longing love ballad" },
  { title: "Heartbreak, but make it pretty", vibe: "love", query: "heartbreak breakup ballad" },
  // calm
  { title: "I just need something calm", vibe: "calm", query: "calm soft soothing" },
  { title: "Can't sleep", vibe: "calm", query: "sleep ambient night" },
  { title: "Rain outside, tea inside", vibe: "calm", query: "cozy lofi rainy" },
  { title: "I feel okay and I want to stay here", vibe: "calm", query: "chill mellow" },
  // sad
  { title: "I want to cry but can't", vibe: "sad", query: "emotional sad cry" },
  { title: "I feel numb and empty", vibe: "sad", query: "numb melancholy quiet" },
  { title: "Nobody knows how heavy today is", vibe: "sad", query: "lonely sad piano" },
  { title: "I want to feel everything at once", vibe: "sad", query: "cathartic emotional" },
  // angry
  { title: "I'm angry and I don't know why", vibe: "angry", query: "angry intense release" },
  { title: "I want to scream in the car", vibe: "angry", query: "scream rock anthems" },
  { title: "Rage, but productive", vibe: "angry", query: "workout aggressive hype" },
  { title: "I'm done being nice about it", vibe: "angry", query: "confident attitude" },
  // nostalgic
  { title: "Take me back to being a kid", vibe: "nostalgic", query: "throwback childhood hits" },
  { title: "Old songs from home", vibe: "nostalgic", query: "classic golden oldies" },
  { title: "That one summer", vibe: "nostalgic", query: "nostalgic summer throwback" },
  { title: "Songs I loved before everything changed", vibe: "nostalgic", query: "retro hits" },
  // focus
  { title: "I need to study without spiralling", vibe: "focus", query: "study focus instrumental" },
  { title: "Long night, lots to finish", vibe: "focus", query: "late night lofi beats" },
  { title: "Quiet background, no words", vibe: "focus", query: "instrumental ambient" },
  { title: "Getting things done, gently", vibe: "focus", query: "soft indie focus" },
];

type Language = { key: string; label: string; term: string };

// Ordered roughly by how many people listen in them worldwide.
const LANGUAGES: Language[] = [
  { key: "english", label: "English", term: "english" },
  { key: "spanish", label: "Spanish", term: "spanish latino reggaeton" },
  { key: "hindi", label: "Hindi", term: "hindi bollywood" },
  { key: "kpop", label: "Korean / K-Pop", term: "k-pop korean" },
  { key: "portuguese", label: "Portuguese", term: "portuguese brasil brazilian" },
  { key: "arabic", label: "Arabic", term: "arabic" },
  { key: "punjabi", label: "Punjabi", term: "punjabi" },
  { key: "tamil", label: "Tamil", term: "tamil kollywood" },
  { key: "telugu", label: "Telugu", term: "telugu tollywood" },
  { key: "jpop", label: "Japanese", term: "j-pop japanese" },
  { key: "indonesian", label: "Indonesian", term: "indonesian lagu" },
  { key: "french", label: "French", term: "french francais" },
  { key: "german", label: "German", term: "german deutsch" },
  { key: "turkish", label: "Turkish", term: "turkish turkce" },
  { key: "malayalam", label: "Malayalam", term: "malayalam" },
  { key: "bengali", label: "Bengali", term: "bengali" },
  { key: "afrobeats", label: "Afrobeats", term: "afrobeats nigerian" },
  { key: "global", label: "Global", term: "global top hits world" },
];

function playlistUrl(lang: Language, feeling: Feeling) {
  const q = `${lang.term} ${feeling.query} playlist`;
  return `https://open.spotify.com/search/${encodeURIComponent(q)}/playlists`;
}

function MusicPage() {
  return (
    <div>
      <PageHeader
        title="Music"
        subtitle="Sorted by feelings, not genres. Happy days, heavy days, dancing-at-2am days — pick your language, then your vibe."
      />
      <Tabs defaultValue="english">
        <TabsList className="mb-6 flex h-auto w-full flex-wrap justify-start gap-1 bg-card/40 p-1">
          {LANGUAGES.map((l) => (
            <TabsTrigger key={l.key} value={l.key}>
              {l.label}
            </TabsTrigger>
          ))}
          <TabsTrigger value="suggest">Suggest a song</TabsTrigger>
        </TabsList>

        {LANGUAGES.map((l) => (
          <TabsContent key={l.key} value={l.key}>
            <LanguageSection lang={l} />
          </TabsContent>
        ))}

        <TabsContent value="suggest">
          <Suggest />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LanguageSection({ lang }: { lang: Language }) {
  const [active, setActive] = useState<VibeKey | "all">("all");
  const shown = useMemo(
    () => (active === "all" ? VIBES : VIBES.filter((v) => v.key === active)),
    [active],
  );

  return (
    <div className="space-y-8">
      <Whisper>{lang.label} songs for every kind of day. Tap one and let it play.</Whisper>

      <div className="flex flex-wrap gap-2">
        <VibeChip label="every vibe" active={active === "all"} onClick={() => setActive("all")} />
        {VIBES.map((v) => (
          <VibeChip
            key={v.key}
            label={`${v.emoji} ${v.label}`}
            active={active === v.key}
            onClick={() => setActive(v.key)}
          />
        ))}
      </div>

      {shown.map((v) => (
        <section key={v.key}>
          <h2 className="text-sm font-medium uppercase tracking-wide text-cream/90">
            {v.emoji} {v.label}
          </h2>
          <p className="mb-3 text-xs text-muted-foreground">{v.blurb}</p>
          <Grid lang={lang} vibe={v.key} />
        </section>
      ))}
    </div>
  );
}

function VibeChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
        active
          ? "border-turquoise/60 bg-turquoise/15 text-turquoise"
          : "border-border bg-card/40 text-muted-foreground hover:text-cream"
      }`}
    >
      {label}
    </button>
  );
}

function Grid({ lang, vibe }: { lang: Language; vibe: VibeKey }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FEELINGS.filter((f) => f.vibe === vibe).map((f) => (
        <a
          key={f.title}
          href={playlistUrl(lang, f)}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center gap-4 rounded-2xl border border-border bg-card/40 p-5 transition-all hover:-translate-y-0.5 hover:border-turquoise/40"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-turquoise/15 text-turquoise transition-transform group-hover:scale-110">
            <Play className="h-5 w-5 fill-current" />
          </span>
          <span className="font-medium text-cream">{f.title}</span>
        </a>
      ))}
    </div>
  );
}


function Suggest() {
  const [text, setText] = useState("");
  const [songs, setSongs] = useLocalStorage<{ id: string; text: string }[]>("foronce.songs", []);
  const add = () => {
    if (!text.trim()) return;
    setSongs((p) => [{ id: uid(), text: text.trim() }, ...p]);
    affirm("Thank you — your song might be exactly what someone needs.");
    setText("");
  };
  return (
    <div className="space-y-5">
      <Whisper>Add a song that helped you, or one that made you happy. Anonymously.</Whisper>
      <div className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="song name + artist, or a link..."
          className="border-border bg-card/40"
        />
        <Button variant="hero" size="icon" disabled={!text.trim()} onClick={add}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
      <div className="space-y-2">
        {songs.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-card/40 px-4 py-3 text-sm text-cream/90">
            {s.text}
          </div>
        ))}
      </div>
    </div>
  );
}
