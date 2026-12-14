import type {
  ReferenceVideoAsset,
  SceneBlock,
  SfxCatalogItem,
  SfxCategory,
  SfxCue,
  VideoProject,
} from '../types/studio';
import { parseReferenceSfxHtml, type ParsedReferenceHtml } from '../utils/referenceParser';
import { formatTimePrecise } from '../utils/timelineMath';

export const REFERENCE_HTML_URL = '/assets/aistudio/tawba-reel-studio_sfx_006ef316.html';
export const REFERENCE_HTML_FILENAME = 'tawba-reel-studio_sfx.html';

export const TAWBA_VOICEOVER_URL =
  '/assets/aistudio/cartesia_2026-12-13T10_50_14Z_Nahid_sonic-3.6_bn-IN_381fab6e.wav';
export const TAWBA_VOICEOVER_FILENAME =
  'cartesia_2026-12-13T10_50_14Z_Nahid_sonic-3.6_bn-IN.wav';

const BASE_HTML_SFX_CATALOG: SfxCatalogItem[] = [
  {
    key: 'Whoosh.mp3',
    label: 'Whoosh (Standard)',
    category: 'transition',
    description: 'Clean mid-weight transition swoosh for opening hooks and cuts.',
    typicalUsage: 'Scene 1 entry & primary visual wipe (-0.05s pre-roll)',
    defaultVolume: 0.9,
    source: 'learned-html',
    url: '/assets/aistudio/Whoosh_18173bb3.mp3',
    aliases: ['Whoosh_18173bb3.mp3', 'Whoosh'],
  },
  {
    key: 'Whoosh 2 - Fast, Airy.wav',
    label: 'Whoosh 2 (Fast, Airy)',
    category: 'transition',
    description: 'Crisp high-velocity airy sweep for rapid contrast cuts.',
    typicalUsage: 'Fast cut transitions & kinetic typography shifts',
    defaultVolume: 0.9,
    source: 'learned-html',
  },
  {
    key: 'Whoosh 1 - Slow, Thick.wav',
    label: 'Whoosh 1 (Slow, Thick)',
    category: 'transition',
    description: 'Deep cinematic low-end swoosh for dramatic or reflective scenes.',
    typicalUsage: 'Heavy section change or gold/dark luxury reveal (-0.2s)',
    defaultVolume: 0.9,
    source: 'learned-html',
  },
  {
    key: 'woos 2.mp3',
    label: 'Woos 2 (Soft)',
    category: 'transition',
    description: 'Smooth subtle air sweep for calm transitions.',
    typicalUsage: 'Glass-card & soft resolution scene entry',
    defaultVolume: 0.8,
    source: 'learned-html',
  },
  {
    key: 'Whoos 3.mp3',
    label: 'Whoos 3 (Punchy)',
    category: 'transition',
    description: 'Tight directional whoosh for step-by-step instructional transitions.',
    typicalUsage: 'Mid-video workflow or checklist scene entry',
    defaultVolume: 0.9,
    source: 'learned-html',
  },
  {
    key: 'Pop.mp3',
    label: 'Pop (UI Card)',
    category: 'pop',
    description: 'Crisp bubble pop synced to glass cards, badges, and question marks.',
    typicalUsage: 'Staggered UI card reveals & bullet entries',
    defaultVolume: 0.8,
    source: 'learned-html',
  },
  {
    key: 'Mouse Clicks.wav',
    label: 'Mouse Click 1',
    category: 'click',
    description: 'Tactile desktop mouse click for cursor animations & UI taps.',
    typicalUsage: 'Highlighted phrases, button taps, and list selection',
    defaultVolume: 0.7,
    source: 'learned-html',
  },
  {
    key: 'Mouse Clicks 2.wav',
    label: 'Mouse Click 2',
    category: 'click',
    description: 'Secondary tactile click variant to avoid repetition in sequences.',
    typicalUsage: 'Second step or alternating UI interaction',
    defaultVolume: 0.7,
    source: 'learned-html',
    url: '/assets/aistudio/Mouse_Clicks_2_7ff5bfe8.wav',
    aliases: ['Mouse_Clicks_2_7ff5bfe8.wav', 'Mouse Clicks 2'],
  },
  {
    key: 'Correct Sound sfx by apan',
    label: 'Correct Chime',
    category: 'success',
    description: 'Bright confirmation chime for key takeaways and CTAs.',
    typicalUsage: 'Scene payoff badges & completion states',
    defaultVolume: 0.9,
    source: 'learned-html',
  },
  {
    key: 'Correct 2_.mp3',
    label: 'Correct 2 (Bright)',
    category: 'success',
    description: 'Warm positive resolve chime for final cards and core definitions.',
    typicalUsage: 'Primary thesis reveal & outro CTA',
    defaultVolume: 0.9,
    source: 'learned-html',
    url: '/assets/aistudio/Correct_2__66b74a77.mp3',
    aliases: ['Correct_2__66b74a77.mp3', 'Correct 2_'],
  },
  {
    key: 'Digital TV Glitch 3.mp3',
    label: 'Digital TV Glitch 3',
    category: 'glitch',
    description: 'Electric static burst for error states, warnings, and red neon overlays.',
    typicalUsage: 'Misconception / warning flash frames',
    defaultVolume: 0.9,
    source: 'learned-html',
  },
  {
    key: 'Slash Sound sfx by apan',
    label: 'Slash Strikeout',
    category: 'glitch',
    description: 'Sharp metallic blade slash paired with line-through animations.',
    typicalUsage: 'Crossing out myths, wrong habits, or outdated ideas',
    defaultVolume: 0.9,
    source: 'learned-html',
  },
  {
    key: 'Riser 2.0 Sound sfx by apan',
    label: 'Riser 2.0 (Tension)',
    category: 'riser',
    description: 'Rising synth sweep building anticipation into a bold reveal.',
    typicalUsage: 'Pre-climax tension before major statement',
    defaultVolume: 0.8,
    source: 'learned-html',
  },
  {
    key: 'Riser 1.wav',
    label: 'Riser 1 (Climax)',
    category: 'riser',
    description: 'Smooth upward swell leading into final payoff card.',
    typicalUsage: 'Final conclusion buildup (~1.5s before peak)',
    defaultVolume: 0.8,
    source: 'learned-html',
    url: '/assets/aistudio/Riser_1_c69140d6.wav',
    aliases: ['Riser_1_c69140d6.wav', 'Riser 1'],
  },
  {
    key: 'Chutki.mp3',
    label: 'Chutki (Finger Snap)',
    category: 'accent',
    description: 'Sharp finger snap accent for instant realization or step 3.',
    typicalUsage: 'Pivot moment or rapid emphasis beat',
    defaultVolume: 0.9,
    source: 'learned-html',
    url: '/assets/aistudio/Chutki_a90db061.mp3',
    aliases: ['Chutki_a90db061.mp3', 'Chutki'],
  },
  {
    key: 'Paper Movement.wav',
    label: 'Paper Movement',
    category: 'paper',
    description: 'Organic paper slide for left-branch or document card animations.',
    typicalUsage: 'Split comparison card A reveal',
    defaultVolume: 0.8,
    source: 'learned-html',
  },
  {
    key: 'Page fold Sound sfx by apan',
    label: 'Page Fold',
    category: 'paper',
    description: 'Crisp folded page sound for secondary branch or contrast card.',
    typicalUsage: 'Split comparison card B reveal',
    defaultVolume: 0.8,
    source: 'learned-html',
  },
];

// Additional 46 SFX files attached in the user's SFX pack (hosted under /assets/aistudio/)
const PACK_SFX_SPECS: Array<[string, string, SfxCategory, string, string]> = [
  ['Fast Glitch 1.mp3', 'Fast_Glitch_1_2b3af420.mp3', 'glitch', 'Fast Glitch 1', 'Rapid digital glitch cut for sharp emphasis'],
  ['fast woosh 1.mp3', 'fast_woosh_1_e16c2c64.mp3', 'transition', 'Fast Woosh 1', 'Snappy rapid transition sweep'],
  ['slow swoosh.mp3', 'slow_swoosh_ff4e93f6.mp3', 'transition', 'Slow Swoosh', 'Smooth elongated editorial transition'],
  ['Transition Woosh.mp3', 'Transition_Woosh_6698d92a.mp3', 'transition', 'Transition Woosh', 'Full-bodied scene wipe transition'],
  ['Bass Whoosh Sound Effect By Techno.mp3', 'Bass_Whoosh_Sound_Effect_By_Techno_96b3d7e0.mp3', 'transition', 'Bass Whoosh (Techno)', 'Sub-bass heavy transition impact'],
  ['Whoosh sound effect(MP3_160K).mp3', 'Whoosh_sound_effect_MP3_160K__87a3a972.mp3', 'transition', 'Whoosh Impact', 'Standard crisp whoosh cut'],
  ['UI Long Zoom.wav', 'UI_Long_Zoom_cb191964.wav', 'transition', 'UI Long Zoom', 'Zoom-in camera transition (matches zoom (3).wav)'],
  ['Apple Mouse Click 1.mp3', 'Apple_Mouse_Click_1_c3b5b69e.mp3', 'click', 'Apple Mouse Click', 'Crisp macOS cursor click for UI tutorials'],
  ['click.wav', 'click_c1b6d158.wav', 'click', 'UI Click', 'Clean minimal switch click'],
  ['Menu Button.mp3', 'Menu_Button_86356ef2.mp3', 'click', 'Menu Button (UI)', 'Tactile UI button tap accent'],
  ['Menu Notification.mp3', 'Menu_Notification_192c2399.mp3', 'pop', 'Menu Notification', 'Toast / badge notification alert'],
  ['Bright Popup.mp3', 'Bright_Popup_827b7b5a.mp3', 'pop', 'Bright Popup', 'Lively card / badge pop-in'],
  ['Blink Sound Effect.mp3', 'Blink_Sound_Effect_9167ff67.mp3', 'pop', 'Blink Pop', 'Eye blink / micro highlight pop'],
  ['Enter.mp3', 'Enter_140b52e4.mp3', 'click', 'Enter Key Hit', 'Command / CTA confirm keystroke'],
  ['Keyboard Typing 1.wav', 'Keyboard_Typing_1_4637e09d.wav', 'click', 'Keyboard Typing 1', 'Mechanical typing burst for code/text reveal'],
  ['keyboard typing.MP3', 'keyboard_typing_e09b7462.MP3', 'click', 'Keyboard Typing Loop', 'Continuous typing bed for script/code scenes'],
  ['bells-positive-sound-SBA-300462621.mp3', 'bells-positive-sound-SBA-300462621_60e63e7f.mp3', 'success', 'Positive Bells', 'Warm uplifting bell chime for payoffs'],
  ['Highlight.wav', 'Highlight_46540ed9.wav', 'accent', 'Marker Highlight', 'Marker sweep / text highlight accent'],
  ['short pluck hit.wav', 'short_pluck_hit_21cb1e71.wav', 'accent', 'Short Pluck Hit', 'Punchy melodic pluck for bullet points'],
  ['soft pluck.wav', 'soft_pluck_17d5cd21.wav', 'accent', 'Soft Pluck', 'Subtle glassy pluck for calm facts'],
  ['Paper Flip 01.wav', 'Paper_Flip_01_24b4238f.wav', 'paper', 'Paper Flip 01', 'Crisp page flip for comparison cards'],
  ['Paper Crumple 03.wav', 'Paper_Crumple_03_ee04eb2f.wav', 'paper', 'Paper Crumple 03', 'Tactile paper crunch for discarded myths'],
  ['Paper Whoosh006.wav', 'Paper_Whoosh006_2f7a640f.wav', 'paper', 'Paper Whoosh 006', 'Quick flying sheet card sweep'],
  ['Cash Register.wav', 'Cash_Register_a95da0bd.wav', 'success', 'Cash Register', 'Metric/taka money counter payoff'],
  ['Collect Gold.mp3', 'Collect_Gold_91665026.mp3', 'success', 'Collect Gold', 'Reward coin chime for numeric goals'],
  ['MONEY SOUND EFFECT __(MP3_160K).mp3', 'MONEY_SOUND_EFFECT____MP3_160K__0302acdd.mp3', 'success', 'Money Count Effect', 'Finance / allowance counter accent'],
  ['Digital Counting Sound Effect.mp3', 'Digital_Counting_Sound_Effect_8a501485.mp3', 'click', 'Digital Counter', 'Rapid stat/number roll-up tick'],
  ['Cam shutter 2.wav', 'Cam_shutter_2_20e9ad13.wav', 'click', 'Cam Shutter 2', 'Freeze-frame snapshot accent'],
  ['camera & shutter combined.wav', 'camera___shutter_combined_4729fa0f.wav', 'click', 'Camera + Shutter', 'Focus + shutter capture transition'],
  ['Camera Flash.mp3', 'Camera_Flash_0d704c99.mp3', 'accent', 'Camera Flash', 'Bright visual flash frame cue'],
  ['Camera shutter.mp3', 'Camera_shutter_e4082e18.mp3', 'click', 'Camera Shutter', 'Single crisp frame capture snap'],
  ['Camera_Focusing_sound_effect_non_(getmp3.pro).mp3', 'Camera_Focusing_sound_effect_non__getmp3.pro__4d590ea7.mp3', 'click', 'Camera Focusing', 'Lens focus whir before sharp reveal'],
  ['Bass Beats.wav', 'Bass_Beats_21abac84.wav', 'accent', 'Bass Beats', 'Heavy sub hit for bold hook drops'],
  ['Boos 01.mp3', 'Boos_01_51206755.mp3', 'accent', 'Bass Drop (Boos 01)', 'Punchy low-end accent hit'],
  ['Charging.mp3', 'Charging_82f5b8eb.mp3', 'riser', 'Power Charging', 'Energy charge-up sweep into climax'],
  ['countdown-beep-tones-bomb-timer-rise-explosion-version-SBA-300419349.mp3', 'countdown-beep-tones-bomb-timer-rise-explosion-version-SBA-300419349_a52c6d22.mp3', 'riser', 'Countdown Timer Rise', 'Urgent ticking riser'],
  ['Alarm sound effect(MP3_160K).mp3', 'Alarm_sound_effect_MP3_160K__be631907.mp3', 'glitch', 'Alarm Alert', 'High-urgency mistake / warning alert'],
  ['alarm-clock-beep-1-SBA-300001460.mp3', 'alarm-clock-beep-1-SBA-300001460_afbcca96.mp3', 'glitch', 'Alarm Clock Beep', 'Digital beep reminder pulse'],
  ['beep.wav', 'beep_645ac06d.wav', 'glitch', 'Beep Tone', 'Censor / warning digital tone'],
  ['Crowd Cheer.mp3', 'Crowd_Cheer_dcbfdf48.mp3', 'success', 'Crowd Cheer', 'Celebration / milestone reveal'],
  ['FIRE.mp3', 'FIRE_97a3c54c.mp3', 'accent', 'Fire Impact', 'Intense burst for viral hook'],
  ['gear sound effect.wav', 'gear_sound_effect_204a5319.wav', 'click', 'Gear Mechanism', 'Workflow / system process turn'],
  ['gear.wav', 'gear_d5c3347d.wav', 'click', 'Gear Tick', 'Compact cog step tick'],
  ['Heartbeat.wav', 'Heartbeat_cea885f9.wav', 'accent', 'Heartbeat Pulse', 'Emotional tension thump'],
  ['Shocked  Sound Effect HD.mp3', 'Shocked__Sound_Effect_HD_ad234c79.mp3', 'glitch', 'Shocked Hit', 'Sudden dramatic realization stinger'],
  ['vehicle-car-horn-honk_MypZAKN_-SBA-300099435.mp3', 'vehicle-car-horn-honk_MypZAKN_-SBA-300099435_8cbfe86e.mp3', 'accent', 'Horn Honk Accent', 'Comedic / street interrupt stinger'],
];

const PACK_SFX_CATALOG: SfxCatalogItem[] = PACK_SFX_SPECS.map(
  ([key, assetFile, category, label, description]) => ({
    key,
    label,
    category,
    description,
    typicalUsage: description,
    defaultVolume: category === 'click' || category === 'paper' ? 0.78 : 0.86,
    source: 'learned-pack',
    url: `/assets/aistudio/${assetFile}`,
    aliases: [assetFile, key.replace(/\.[^.]+$/, '')],
  })
);

export const LEARNED_SFX_CATALOG: SfxCatalogItem[] = [
  ...BASE_HTML_SFX_CATALOG,
  ...PACK_SFX_CATALOG,
];

export const REFERENCE_VIDEOS: ReferenceVideoAsset[] = [
  {
    id: 'ref-vid-1',
    filename: 'Success_is_made_by_action_MP4__86021b52.mp4',
    title: 'Success Is Made By Action (Dark Neon)',
    url: '/assets/aistudio/Success_is_made_by_action_MP4__86021b52.mp4',
    styleTag: 'dark-neon',
    pacingSummary:
      '1.2s–2.5s kinetic word cuts with neon magenta/amber highlight blocks and animated cursor drag.',
    learnedTechniques: [
      'Selection-box kinetic highlight with cursor pointer',
      'Deep obsidian vignette with chromatic glow emphasis',
      'Rapid red-dot calendar progression to green "NOW" payoff',
    ],
  },
  {
    id: 'ref-vid-2',
    filename: 'Alight_Motion___Motion_Graphics_Video_Editing_480P__c79665e4.mp4',
    title: 'Watch How Rolex (Grid + Glass Cards)',
    url: '/assets/aistudio/Alight_Motion___Motion_Graphics_Video_Editing_480P__c79665e4.mp4',
    styleTag: 'glass-grid',
    pacingSummary:
      'Clean off-white 60px square grid backdrop with floating glass pill tags and curved vector sweeps.',
    learnedTechniques: [
      'Subtle scrolling square grid canvas texture',
      'Floating glass UI cards with soft drop shadows',
      'Serif + bold sans typographic contrast for status words',
    ],
  },
  {
    id: 'ref-vid-3',
    filename:
      'Drake_Minimal_Editing_Style__aftereffects___motiongraphics___drake___fyp___viral_MP4__5620fa10.mp4',
    title: 'Drake Minimalist Editorial Style',
    url: '/assets/aistudio/Drake_Minimal_Editing_Style__aftereffects___motiongraphics___drake___fyp___viral_MP4__5620fa10.mp4',
    styleTag: 'editorial-minimal',
    pacingSummary:
      'Clean gray radial stage with sharp pop-in badges, metric counters, and dashed timeline connectors.',
    learnedTechniques: [
      'Circular spotlight radial gradient background',
      'Dashed connector paths between 3-era milestones',
      'High-impact green/gold metric pop numerals',
    ],
  },
  {
    id: 'ref-vid-4',
    filename: 'Kinetic_Typography___Motion_Design_Reel_MP4__75ef193c.mp4',
    title: 'Kinetic Typography Motion Reel',
    url: '/assets/aistudio/Kinetic_Typography___Motion_Design_Reel_MP4__75ef193c.mp4',
    styleTag: 'dark-neon',
    pacingSummary: 'Beat-locked word entrances using cubic ease-out slide + overshoot scale.',
    learnedTechniques: [
      'Overshoot back-ease scale on hero nouns',
      'Blur-to-sharp text focus transitions',
      'Whoosh pre-roll 50–150ms ahead of visual cut',
    ],
  },
  {
    id: 'ref-vid-5',
    filename: 'Motion_Graphics____Visuals_Editing_MP4__24ce5528.mp4',
    title: 'Motion Graphics Visuals Editing',
    url: '/assets/aistudio/Motion_Graphics____Visuals_Editing_MP4__24ce5528.mp4',
    styleTag: 'glass-grid',
    pacingSummary: 'Multi-layer card transitions paired with Page Fold and Paper Movement cues.',
    learnedTechniques: [
      'Staggered card stack entrance with 150ms offsets',
      'Strike-through contrast before final emerald CTA',
      'Clean 0.35s cross-dissolve scene continuity',
    ],
  },
  {
    id: 'ref-vid-6',
    filename: 'How_To_Creat_a_Motion_Graphics_Video_Using_AI_MP4__27e1d853.mp4',
    title: 'AI Motion Graphics Workflow',
    url: '/assets/aistudio/How_To_Creat_a_Motion_Graphics_Video_Using_AI_MP4__27e1d853.mp4',
    styleTag: 'ai-tutorial',
    pacingSummary: 'Tutorial cadence with cursor clicks, numbered steps, and crisp status badges.',
    learnedTechniques: [
      'Numbered step pills connected vertically',
      'Mouse Click SFX synced to cursor & button pops',
      'High-contrast Indigo/Cyan accent blocks',
    ],
  },
  {
    id: 'ref-vid-7',
    filename: 'Top_3_Claude_Code_Skills_for_Non-Designers_MP4__3d7bf74e.mp4',
    title: 'Top 3 Skills Listicle Format',
    url: '/assets/aistudio/Top_3_Claude_Code_Skills_for_Non-Designers_MP4__3d7bf74e.mp4',
    styleTag: 'ai-tutorial',
    pacingSummary: 'Crisp listicle pacing with badge counters, card highlights, and Chutki/Pop beat accents.',
    learnedTechniques: [
      '1-2-3 vertical stack with progressive reveal',
      'Accent bar on left of active list cards',
      'Expanding pulse ring on final CTA pill',
    ],
  },
  {
    id: 'ref-vid-8',
    filename: '_______________________________________________--__480P_SD__a7f76eea.mp4',
    title: 'Bangla Govt Allowances Reel (Emerald Cards)',
    url: '/assets/aistudio/_______________________________________________--__480P_SD__a7f76eea.mp4',
    styleTag: 'editorial-minimal',
    pacingSummary:
      'Bangla explainer reel with emerald spotlight vignette, stacked checkmark document cards, and animated taka counter.',
    learnedTechniques: [
      'Animated checkmark document stack with paper flip SFX',
      'Glowing emerald taka counter roll-up with chime hit',
      'Bottom pill timeline steps synchronized to narration',
    ],
  },
  {
    id: 'ref-vid-9',
    filename:
      '__Building_AI_Applications__Start_with_the_Backend____FastAPI_Backend_for_AI_Engineering___Episode_2_480P_SD__7a3dbe8c.mp4',
    title: 'FastAPI AI Engineering Ep 2 (Bangla Tech UI)',
    url: '/assets/aistudio/__Building_AI_Applications__Start_with_the_Backend____FastAPI_Backend_for_AI_Engineering___Episode_2_480P_SD__7a3dbe8c.mp4',
    styleTag: 'ai-tutorial',
    pacingSummary:
      'Bangla coding/backend explainer pairing dark code editor panels, terminal typing SFX, and crisp status cards.',
    learnedTechniques: [
      'Split dark code editor + live browser response cards',
      'Mechanical keyboard typing synced to line-by-line highlights',
      'Animated cursor click + HTTP 200 badge confirmation',
    ],
  },
  {
    id: 'ref-vid-10',
    filename: '______________________________________________________480P_SD__3653da32.mp4',
    title: 'Top 4 Websites Bangla Reel (Obsidian & Amber)',
    url: '/assets/aistudio/______________________________________________________480P_SD__3653da32.mp4',
    styleTag: 'gold-serif',
    pacingSummary:
      'Dark obsidian canvas with warm amber numeral badges, roadmap node trees, and browser mockups.',
    learnedTechniques: [
      'Branching roadmap node connector cards in obsidian/amber',
      'Interactive gauge/progress meter animation',
      'Warm gold/amber CTA framing with deep vignette',
    ],
  },
];

export const LEARNED_CONVENTIONS = {
  canvasResolution: '1080 × 1920 (Logical 9:16) · Exports at 720 × 1280 @ 60fps',
  transitionDuration: '0.35s cubic ease-out cross-dissolve between scenes',
  easingFunctions: 'Cubic Ease-Out (eo), Back Overshoot (ob = 1.70158), Staggered Range (pr)',
  backgroundModes: [
    'Scene Theme (Grid / Blobs / Radial)',
    'Pure Black (#000)',
    'Chroma Green (#00FF00)',
  ],
  sfxTimingPattern:
    'Transitions pre-roll -0.05s to -0.20s before cut; Pops/Clicks trigger on beat entrance; Risers swell 1.2–1.6s prior to climax.',
};

const TAWBA_RAW_SCRIPT = `[0:00.0 - 0:09.57] তওবা — শুধু আস্তাগফিরুল্লাহ? আসলে কী বোঝায়? কীভাবে করতে হয়? আজই ক্লিয়ার হবেন।
[0:09.57 - 0:16.41] আপনি এবং সৃষ্টিকর্তা — মাঝখানে কোনো মাধ্যম? একদম না! সরাসরি সম্পর্ক।
[0:16.41 - 0:28.10] আস্তাগফিরুল্লাহ = ক্ষমা চাওয়া, আর তওবা = ফিরে আসা। শুধু মুখ থেকে বলা নয়, মন থেকে ভুল স্বীকার করে সরে আসা।
[0:28.10 - 0:39.61] তওবা মানে ভুল কাজ থেকে বিরত থাকা: ১. ভুল বোঝা, ২. আর না করার সিদ্ধান্ত, ৩. বাস্তবে ছেড়ে দেওয়া — তখন থেকেই তওবা শুরু।
[0:39.61 - 0:58.13] সবসময় ওজু বা নামাজ লাগবেই, এমন না। ওজু করে ২, ৪ বা ৬ রাকাত সালাত — অথবা সুযোগ না থাকলে সরাসরি মোনাজাত; এটাই তওবা।
[0:58.13 - 1:08.16] মনে শান্তি, বদলানোর সাহস। ভুলের ভেতরে ডুবে থাকা নয় — নিজের সিদ্ধান্তেই তওবা করুন।`;

const TAWBA_CUES_SPEC: Array<[number, number, string, number, number, string, string]> = [
  [0, 0, 'Whoosh.mp3', -0.05, 0.9, 'Scene 1 opening wipe', 'তওবা শিরোনাম'],
  [0, 0.01, 'Pop.mp3', 0.1, 0.6, 'Question badge (?) pop-in', 'তওবা — প্রশ্নবোধক'],
  [0, 0.16, 'Pop.mp3', 0, 0.8, 'Question card 1 reveal', 'শুধু আস্তাগফিরুল্লাহ?'],
  [0, 0.33, 'Mouse Clicks.wav', 0, 0.7, 'Question card 2 tap', 'আসলে কী বোঝায়?'],
  [0, 0.52, 'Pop.mp3', 0, 0.8, 'Question card 3 reveal', 'কীভাবে করতে হয়?'],
  [0, 0.84, 'Correct Sound sfx by apan', 0, 0.9, 'CTA pill confirmation', 'আজই ক্লিয়ার হবেন'],
  [1, 0, 'Whoosh 2 - Fast, Airy.wav', -0.1, 0.9, 'Scene 2 rapid dark cut', 'আপনি ও সৃষ্টিকর্তা'],
  [1, 0.04, 'Pop.mp3', 0, 0.6, 'User & Creator nodes appear', 'আপনি'],
  [1, 0.24, 'Pop.mp3', 0, 0.8, 'Intermediary warning card', 'মাধ্যম'],
  [1, 0.6, 'Digital TV Glitch 3.mp3', 0, 0.9, 'Glitch disruption on "মাধ্যম"', 'মাধ্যম গ্লিচ'],
  [1, 0.62, 'Slash Sound sfx by apan', 0, 0.9, 'Red strike-through slash', 'মাধ্যম ক্রস'],
  [1, 0.72, 'Riser 2.0 Sound sfx by apan', 0, 0.8, 'Direct beam connection riser', 'সরাসরি সংযোগ'],
  [2, 0, 'woos 2.mp3', -0.1, 0.8, 'Scene 3 soft glass transition', 'আস্তাগফিরুল্লাহ বনাম তওবা'],
  [2, 0.01, 'Pop.mp3', 0.15, 0.8, 'Glass card 1 reveal', 'আস্তাগফিরুল্লাহ = ক্ষমা চাওয়া'],
  [2, 0.2, 'Pop.mp3', 0, 0.8, 'Glass card 2 reveal', 'তওবা = ফিরে আসা'],
  [2, 0.72, 'Correct 2_.mp3', 0, 0.9, 'Core indigo payoff card', 'মন থেকে ভুল স্বীকার করে সরে আসা'],
  [3, 0, 'Whoos 3.mp3', -0.1, 0.9, 'Scene 4 checklist transition', '৩ ধাপ'],
  [3, 0.28, 'Mouse Clicks.wav', 0, 0.7, 'Step 1 card reveal', '১. ভুল বোঝা'],
  [3, 0.44, 'Mouse Clicks 2.wav', 0, 0.7, 'Step 2 card reveal', '২. আর না করার সিদ্ধান্ত'],
  [3, 0.62, 'Chutki.mp3', 0, 0.9, 'Step 3 snap accent', '৩. বাস্তবে ছেড়ে দেওয়া'],
  [3, 0.84, 'Correct Sound sfx by apan', 0, 0.9, 'Pulse emerald CTA', 'তখন থেকেই তওবা শুরু'],
  [4, 0, 'Whoosh 1 - Slow, Thick.wav', -0.2, 0.9, 'Scene 5 deep gold transition', 'ওজু বা নামাজ'],
  [4, 0.5, 'Paper Movement.wav', -0.05, 0.8, 'Left branch card slide', 'ওজু করে ২, ৪ বা ৬ রাকাত'],
  [4, 0.745, 'Page fold Sound sfx by apan', -0.05, 0.8, 'Right branch card reveal', 'সরাসরি মোনাজাত'],
  [4, 0.88, 'Riser 1.wav', 0, 0.8, 'Gold climax swell', 'এটাই তওবা বিল্ডআপ'],
  [5, 0, 'woos 2.mp3', -0.1, 0.8, 'Scene 6 outro glass cut', 'উপসংহার'],
  [5, 0.01, 'Pop.mp3', 0.1, 0.8, 'Benefit card 1', 'মনে শান্তি'],
  [5, 0.17, 'Pop.mp3', 0, 0.8, 'Benefit card 2', 'বদলানোর সাহস'],
  [5, 0.7, 'Correct Sound sfx by apan', 0, 0.9, 'Final closing CTA chime', 'নিজের সিদ্ধান্তেই তওবা করুন'],
];

export function createInitialTawbaProject(): VideoProject {
  const defaultStarts = [0, 9.57, 16.41, 28.1, 39.61, 58.13];
  const total = 68.16;

  const sceneMeta: Array<{
    title: string;
    presetId: SceneBlock['presetId'];
    scriptText: string;
  }> = [
    {
      title: 'তওবা — প্রশ্ন ও ভূমিকা',
      presetId: 'tawba-s1',
      scriptText: 'তওবা — শুধু আস্তাগফিরুল্লাহ? আসলে কী বোঝায়? কীভাবে করতে হয়? আজই ক্লিয়ার হবেন।',
    },
    {
      title: 'আপনি ও সৃষ্টিকর্তা (সরাসরি)',
      presetId: 'tawba-s2',
      scriptText: 'আপনি এবং সৃষ্টিকর্তা — মাঝখানে কোনো মাধ্যম? একদম না! সরাসরি সম্পর্ক।',
    },
    {
      title: 'আস্তাগফিরুল্লাহ বনাম তওবা',
      presetId: 'tawba-s3',
      scriptText: 'আস্তাগফিরুল্লাহ = ক্ষমা চাওয়া, আর তওবা = ফিরে আসা। মন থেকে ভুল স্বীকার করে সরে আসা।',
    },
    {
      title: 'তওবার ৩টি বাস্তব ধাপ',
      presetId: 'tawba-s4',
      scriptText: '১. ভুল বোঝা, ২. আর না করার সিদ্ধান্ত, ৩. বাস্তবে ছেড়ে দেওয়া — তখন থেকেই তওবা শুরু।',
    },
    {
      title: 'ওজু, সালাত ও মোনাজাত',
      presetId: 'tawba-s5',
      scriptText: 'সবসময় ওজু বা নামাজ লাগবেই এমন না। সুযোগ না থাকলে সরাসরি মোনাজাত — এটাই তওবা।',
    },
    {
      title: 'মনে শান্তি ও চূড়ান্ত সিদ্ধান্ত',
      presetId: 'tawba-s6',
      scriptText: 'মনে শান্তি, বদলানোর সাহস — নিজের সিদ্ধান্তেই তওবা করুন।',
    },
  ];

  const scenes: SceneBlock[] = sceneMeta.map((meta, idx) => ({
    id: `tawba-scene-${idx + 1}`,
    index: idx,
    title: meta.title,
    start: defaultStarts[idx],
    end: idx < defaultStarts.length - 1 ? defaultStarts[idx + 1] : total,
    scriptText: meta.scriptText,
    presetId: meta.presetId,
    stylePreset: idx === 4 ? 'gold-serif' : idx === 1 ? 'dark-neon' : 'glass-grid',
    beats: [],
  }));

  const sfxCues: SfxCue[] = TAWBA_CUES_SPEC.map(
    ([sceneIdx, frac, sfxKey, offset, vol, tagReason, scriptExcerpt], i) => {
      const sc = scenes[sceneIdx];
      const ts = Number(Math.max(0, sc.start + frac * (sc.end - sc.start) + offset).toFixed(2));
      return {
        id: `tawba-cue-${i + 1}`,
        sfxKey,
        timestamp: ts,
        volume: vol,
        sceneId: sc.id,
        tagReason,
        scriptExcerpt,
        autoAssigned: true,
      };
    }
  ).sort((a, b) => a.timestamp - b.timestamp);

  const taggedScript = scenes
    .map((sc) => {
      const cues = sfxCues.filter((c) => c.sceneId === sc.id);
      const tags = cues
        .map((c) => `[${formatTimePrecise(c.timestamp)} SFX: ${c.sfxKey}]`)
        .join(' ');
      return `[${formatTimePrecise(sc.start)} - ${formatTimePrecise(sc.end)}] ${sc.scriptText}\n  ↳ ${tags}`;
    })
    .join('\n\n');

  return {
    id: 'video-01-tawba-reel',
    folderName: 'video-01_tawba-reel',
    title: 'Tawba Reel (Nahid Bangla VO · Reference Baseline)',
    prompt:
      'Bengali vertical motion graphics with glass grid, dark neon contrast, 3-step cards, and gold serif climax',
    rawScript: TAWBA_RAW_SCRIPT + '\n\n--- Auto-Tagged SFX Map ---\n' + taggedScript,
    stylePreset: 'glass-grid',
    createdAt: '2026-12-13T00:00:00.000Z',
    updatedAt: '2026-12-13T00:00:00.000Z',
    duration: total,
    voiceoverName: TAWBA_VOICEOVER_FILENAME,
    voiceoverSourceType: 'url',
    voiceoverUrl: TAWBA_VOICEOVER_URL,
    scenes,
    defaultSceneStarts: defaultStarts,
    sfxCues,
    recordedOutputs: [],
  };
}

export const LUCID_DREAM_VOICEOVER_URL =
  '/assets/aistudio/cartesia_2026-12-14T02_36_05Z_Nahid_sonic-3.5_bn-IN_09c25906.wav';
export const LUCID_DREAM_VOICEOVER_FILENAME =
  'cartesia_2026-12-14T02_36_05Z_Nahid_sonic-3.5_bn-IN.wav';

const LUCID_DREAM_RAW_SCRIPT = `[00:00 - 00:09] স্বপ্নের রাজা: আপনার কি কখনো স্বপ্নের মধ্যে এমন হয়েছে যে—স্বপ্ন দেখার মাঝেই বুঝতে পারতেছেন আপনি স্বপ্ন দেখতেছেন? অর্থাৎ আপনি নিজের স্বপ্নের রাজা, স্বপ্নকে নিজেই কন্ট্রোল করতেছেন!
[00:09 - 00:17] ব্রেইনের রিকভারি: ঘুম হলো শরীর আর ব্রেইনের সক্রিয় রিকভারি প্রসেস। ঘুমের মূলত দুটি ধাপ: Non-REM স্লিপ আর REM স্লিপ।
[00:17 - 00:29] Non-REM স্লিপ: ঘুমের শুরুর দিকের শান্ত ও গভীর ধাপই হলো Non-REM স্লিপ। এই সময় শরীর রিকভার করে, আর স্বপ্ন এলেও তা কম নাটকীয় হয়।
[00:29 - 00:40] REM স্লিপ: এরপর আসে REM স্লিপ বা Rapid Eye Movement। শরীর বিশ্রামে থাকলেও সবচেয়ে জীবন্ত ও গল্পের মতো স্বপ্নগুলো ব্রেইন এই ধাপেই তৈরি করে।
[00:40 - 00:51] লুসিড ড্রিম কী?: লুসিড ড্রিম হলো এমন এক অবস্থা যেখানে আপনি REM স্লিপে থাকেন, কিন্তু ব্রেইনের সচেতন লজিক অংশ সক্রিয় হয়ে ওঠে। ঘুমের প্যাটার্ন, স্ট্রেস বা অভ্যাসের কারণে মাঝেমধ্যে এটা হওয়া একদম স্বাভাবিক।
[00:51 - 00:59] নিয়ন্ত্রণ ও স্বাভাবিকতা: লুসিড ড্রিম দেখলে স্বপ্নের জগতকে কিছুটা হলেও নিয়ন্ত্রণ করা যায়, আর না দেখলেও চিন্তার কিছু নেই—দুইটাই একদম স্বাভাবিক।
[00:59 - 01:07] কমেন্ট ও ফলো: আপনার কি কখনো এমন হয়েছে? কমেন্টে জানান, আর এমন আরও কনসেপ্ট ও এডিটিং টিপসের জন্য ফলো করুন!`;

const LUCID_CUES_SPEC: Array<[number, number, string, number, number, string, string]> = [
  [0, 0, 'Whoosh.mp3', 0, 0.9, 'Scene 1 dream portal entry', 'স্বপ্নের রাজা'],
  [0, 0.25, 'Bright Popup.mp3', 0, 0.82, 'Glowing crown bounce reveal', 'স্বপ্নের রাজা ক্রাউন'],
  [0, 0.55, 'Pop.mp3', 0, 0.78, 'Control joystick & clock pop', 'স্বপ্নকে নিজেই কন্ট্রোল'],
  [1, 0, 'Whoosh 2 - Fast, Airy.wav', -0.08, 0.9, 'Scene 2 rapid neural cut', 'ব্রেইনের রিকভারি'],
  [1, 0.22, 'soft pluck.wav', 0, 0.8, 'Synaptic pulse & memory grid snap', 'Non-REM vs REM'],
  [1, 0.65, 'Pop.mp3', 0, 0.78, 'Sleep stage split bar pop', 'ঘুমের দুটি ধাপ'],
  [2, 0, 'woos 2.mp3', -0.1, 0.82, 'Scene 3 calm restoration flow', 'Non-REM স্লিপ'],
  [2, 0.18, 'Heartbeat.wav', 0, 0.85, 'Slow ECG heartbeat pulse', 'শরীর রিকভার করে'],
  [2, 0.58, 'soft pluck.wav', 0, 0.75, 'Cellular repair sparkle chime', 'শান্ত ও গভীর ধাপ'],
  [3, 0, 'Whoos 3.mp3', -0.08, 0.9, 'Scene 4 REM story cut', 'REM স্লিপ'],
  [3, 0.2, 'Blink Sound Effect.mp3', 0, 0.82, 'Rapid eye dart saccade accent', 'Rapid Eye Movement'],
  [3, 0.55, 'Paper Flip 01.wav', 0, 0.8, 'Cinema-reel story frames reveal', 'জীবন্ত গল্পের স্বপ্ন'],
  [4, 0, 'Whoosh 2 - Fast, Airy.wav', -0.08, 0.9, 'Scene 5 conscious awareness cut', 'লুসিড ড্রিম কী?'],
  [4, 0.25, 'Highlight.wav', 0, 0.85, 'Logic & Self-Awareness gauge ON', 'সচেতন লজিক সক্রিয়'],
  [4, 0.6, 'Mouse Clicks.wav', 0, 0.72, 'Sleep Pattern / Stress / Habit badges', 'ঘুমের প্যাটার্ন ও অভ্যাস'],
  [5, 0, 'woos 2.mp3', -0.08, 0.84, 'Scene 6 balanced duality transition', 'নিয়ন্ত্রণ ও স্বাভাবিকতা'],
  [5, 0.28, 'Paper Movement.wav', 0, 0.8, 'Left orb: dream control', 'স্বপ্ন নিয়ন্ত্রণ'],
  [5, 0.6, 'bells-positive-sound-SBA-300462621.mp3', 0, 0.86, '100% Normal badge chime', 'দুইটাই একদম স্বাভাবিক'],
  [6, 0, 'Whoos 3.mp3', -0.08, 0.9, 'Scene 7 high-energy CTA wipe', 'কমেন্ট ও ফলো'],
  [6, 0.35, 'Mouse Clicks 2.wav', 0, 0.78, 'Comment bubble & follow cursor tap', 'কমেন্টে জানান'],
  [6, 0.65, 'Riser 1.wav', 0, 0.78, 'Outro payoff swell', 'ফলো CTA বিল্ডআপ'],
  [6, 0.88, 'Correct 2_.mp3', 0, 0.92, 'Final celebratory CTA chime', 'ফলো করুন!'],
];

export function createInitialLucidDreamProject(): VideoProject {
  const defaultStarts = [0, 9, 17, 29, 40, 51, 59];
  const total = 67;

  const sceneSpecs: Array<{
    title: string;
    presetId: SceneBlock['presetId'];
    stylePreset: SceneBlock['stylePreset'];
    scriptText: string;
    captionChunks: string[];
    visualMotif: string;
    customPalette: SceneBlock['customPalette'];
  }> = [
    {
      title: 'স্বপ্নের রাজা (Dream Awareness)',
      presetId: 'lucid-s1',
      stylePreset: 'dark-neon',
      scriptText:
        'আপনার কি কখনো স্বপ্নের মধ্যে এমন হয়েছে যে—স্বপ্ন দেখার মাঝেই বুঝতে পারতেছেন আপনি স্বপ্ন দেখতেছেন? অর্থাৎ আপনি নিজের স্বপ্নের রাজা, স্বপ্নকে নিজেই কন্ট্রোল করতেছেন!',
      captionChunks: [
        'আপনার কি কখনো স্বপ্নের মধ্যে এমন হয়েছে যে—',
        'স্বপ্ন দেখার মাঝেই বুঝতে পারতেছেন আপনি স্বপ্ন দেখতেছেন?',
        'অর্থাৎ আপনি নিজের স্বপ্নের রাজা,',
        'স্বপ্নকে নিজেই কন্ট্রোল করতেছেন!',
      ],
      visualMotif: 'crown',
      customPalette: {
        bg: '#090B1A',
        primary: '#00F5D4',
        secondary: '#7B2CBF',
        accent: '#FF2A85',
        text: '#F8FAFC',
      },
    },
    {
      title: 'ব্রেইনের রিকভারি (Sleep Cycles)',
      presetId: 'lucid-s2',
      stylePreset: 'ai-tutorial',
      scriptText:
        'ঘুম হলো শরীর আর ব্রেইনের সক্রিয় রিকভারি প্রসেস। ঘুমের মূলত দুটি ধাপ: Non-REM স্লিপ আর REM স্লিপ।',
      captionChunks: [
        'ঘুম হলো শরীর আর ব্রেইনের সক্রিয় রিকভারি প্রসেস।',
        'ঘুমের মূলত দুটি ধাপ:',
        'Non-REM স্লিপ আর REM স্লিপ।',
      ],
      visualMotif: 'brain',
      customPalette: {
        bg: '#0B1021',
        primary: '#10B981',
        secondary: '#38BDF8',
        accent: '#FBBF24',
        text: '#F1F5F9',
      },
    },
    {
      title: 'Non-REM স্লিপ (Deep Restoration)',
      presetId: 'lucid-s3',
      stylePreset: 'ai-tutorial',
      scriptText:
        'ঘুমের শুরুর দিকের শান্ত ও গভীর ধাপই হলো Non-REM স্লিপ। এই সময় শরীর রিকভার করে, আর স্বপ্ন এলেও তা কম নাটকীয় হয়।',
      captionChunks: [
        'ঘুমের শুরুর দিকের শান্ত ও গভীর ধাপই হলো Non-REM স্লিপ।',
        'এই সময় শরীর পুরোপুরি রিকভার করে,',
        'আর স্বপ্ন এলেও তা কম নাটকীয় হয়।',
      ],
      visualMotif: 'ecg',
      customPalette: {
        bg: '#071324',
        primary: '#2563EB',
        secondary: '#2DD4BF',
        accent: '#C4B5FD',
        text: '#E2E8F0',
      },
    },
    {
      title: 'REM স্লিপ (Vivid Story Dreams)',
      presetId: 'lucid-s4',
      stylePreset: 'dark-neon',
      scriptText:
        'এরপর আসে REM স্লিপ বা Rapid Eye Movement। শরীর বিশ্রামে থাকলেও সবচেয়ে জীবন্ত ও গল্পের মতো স্বপ্নগুলো ব্রেইন এই ধাপেই তৈরি করে।',
      captionChunks: [
        'এরপর আসে REM স্লিপ বা Rapid Eye Movement।',
        'শরীর বিশ্রামে থাকলেও সবচেয়ে জীবন্ত',
        'ও গল্পের মতো স্বপ্নগুলো ব্রেইন এই ধাপেই তৈরি করে।',
      ],
      visualMotif: 'eye',
      customPalette: {
        bg: '#140926',
        primary: '#FF5400',
        secondary: '#9D4EDD',
        accent: '#FFD166',
        text: '#FAF5FF',
      },
    },
    {
      title: 'লুসিড ড্রিম কী? (Logic ON)',
      presetId: 'lucid-s5',
      stylePreset: 'ai-tutorial',
      scriptText:
        'লুসিড ড্রিম হলো এমন এক অবস্থা যেখানে আপনি REM স্লিপে থাকেন, কিন্তু ব্রেইনের সচেতন লজিক অংশ সক্রিয় হয়ে ওঠে। ঘুমের প্যাটার্ন, স্ট্রেস বা অভ্যাসের কারণে মাঝেমধ্যে এটা হওয়া একদম স্বাভাবিক।',
      captionChunks: [
        'লুসিড ড্রিম হলো এমন এক অবস্থা যেখানে আপনি REM স্লিপে থাকেন,',
        'কিন্তু ব্রেইনের সচেতন লজিক অংশ সক্রিয় হয়ে ওঠে।',
        'ঘুমের প্যাটার্ন, স্ট্রেস বা অভ্যাসের কারণে',
        'মাঝেমধ্যে এটা হওয়া একদম স্বাভাবিক।',
      ],
      visualMotif: 'logic-gauge',
      customPalette: {
        bg: '#090D16',
        primary: '#A3E635',
        secondary: '#22D3EE',
        accent: '#F472B6',
        text: '#F8FAFC',
      },
    },
    {
      title: 'নিয়ন্ত্রণ ও স্বাভাবিকতা (100% Normal)',
      presetId: 'lucid-s6',
      stylePreset: 'glass-grid',
      scriptText:
        'লুসিড ড্রিম দেখলে স্বপ্নের জগতকে কিছুটা হলেও নিয়ন্ত্রণ করা যায়, আর না দেখলেও চিন্তার কিছু নেই—দুইটাই একদম স্বাভাবিক।',
      captionChunks: [
        'লুসিড ড্রিম দেখলে স্বপ্নের জগতকে কিছুটা হলেও নিয়ন্ত্রণ করা যায়,',
        'আর না দেখলেও চিন্তার কিছু নেই—',
        'দুইটাই একদম স্বাভাবিক — 100% Normal।',
      ],
      visualMotif: 'balance',
      customPalette: {
        bg: '#0B0F1E',
        primary: '#06B6D4',
        secondary: '#FACC15',
        accent: '#A78BFA',
        text: '#F8FAFC',
      },
    },
    {
      title: 'কমেন্ট ও ফলো (Comment & Follow)',
      presetId: 'lucid-s7',
      stylePreset: 'dark-neon',
      scriptText:
        'আপনার কি কখনো এমন হয়েছে? কমেন্টে জানান, আর এমন আরও কনসেপ্ট ও এডিটিং টিপসের জন্য ফলো করুন!',
      captionChunks: [
        'আপনার কি কখনো এমন হয়েছে?',
        'কমেন্টে জানান,',
        'আর এমন আরও কনসেপ্ট ও এডিটিং টিপসের জন্য ফলো করুন!',
      ],
      visualMotif: 'cta',
      customPalette: {
        bg: '#070812',
        primary: '#FFE600',
        secondary: '#FF2E93',
        accent: '#00F0FF',
        text: '#FFFFFF',
      },
    },
  ];

  const scenes: SceneBlock[] = sceneSpecs.map((meta, idx) => ({
    id: `lucid-scene-${idx + 1}`,
    index: idx,
    title: meta.title,
    start: defaultStarts[idx],
    end: idx < defaultStarts.length - 1 ? defaultStarts[idx + 1] : total,
    scriptText: meta.scriptText,
    presetId: meta.presetId,
    stylePreset: meta.stylePreset,
    customPalette: meta.customPalette,
    visualMotif: meta.visualMotif,
    captionChunks: meta.captionChunks,
    beats: [],
  }));

  const sfxCues: SfxCue[] = LUCID_CUES_SPEC.map(
    ([sceneIdx, frac, sfxKey, offset, vol, tagReason, scriptExcerpt], i) => {
      const sc = scenes[sceneIdx];
      const ts = Number(Math.max(0, sc.start + frac * (sc.end - sc.start) + offset).toFixed(2));
      return {
        id: `lucid-cue-${i + 1}`,
        sfxKey,
        timestamp: ts,
        volume: vol,
        sceneId: sc.id,
        tagReason,
        scriptExcerpt,
        autoAssigned: true,
      };
    }
  ).sort((a, b) => a.timestamp - b.timestamp);

  const taggedScript = scenes
    .map((sc) => {
      const cues = sfxCues.filter((c) => c.sceneId === sc.id);
      const tags = cues
        .map((c) => `[${formatTimePrecise(c.timestamp)} SFX: ${c.sfxKey}]`)
        .join(' ');
      return `[${formatTimePrecise(sc.start)} - ${formatTimePrecise(sc.end)}] ${sc.scriptText}\n  ↳ ${tags}`;
    })
    .join('\n\n');

  return {
    id: 'video-02-lucid-dream',
    folderName: 'video-02_lucid-dream-motion-studio',
    title: 'Lucid Dream · Motion Studio',
    prompt:
      '7-scene Bangla & English kinetic reel explaining Lucid Dreams, Non-REM vs REM sleep, neural pulses, eye saccades, logic awareness gauge, and vibrant neon palettes',
    rawScript: LUCID_DREAM_RAW_SCRIPT + '\n\n--- Auto-Tagged SFX Map ---\n' + taggedScript,
    stylePreset: 'dark-neon',
    createdAt: '2026-12-14T02:36:05.000Z',
    updatedAt: '2026-12-14T02:36:05.000Z',
    duration: total,
    voiceoverName: LUCID_DREAM_VOICEOVER_FILENAME,
    voiceoverSourceType: 'url',
    voiceoverUrl: LUCID_DREAM_VOICEOVER_URL,
    scenes,
    defaultSceneStarts: defaultStarts,
    sfxCues,
    recordedOutputs: [],
  };
}

let cachedHtmlBundlePromise: Promise<ParsedReferenceHtml> | null = null;

export function loadReferenceHtmlBundle(): Promise<ParsedReferenceHtml> {
  if (!cachedHtmlBundlePromise) {
    cachedHtmlBundlePromise = fetch(REFERENCE_HTML_URL)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load reference HTML');
        return res.text();
      })
      .then((text) => parseReferenceSfxHtml(text))
      .catch(() => ({
        voSrc: null,
        sfxData: {},
        defaultSceneStarts: [0, 9.57, 16.41, 28.1, 39.61, 58.13],
        totalDuration: 68.16,
        cuePatternCount: 29,
      }));
  }
  return cachedHtmlBundlePromise;
}

export {
  createInitialPinterestProject,
  PINTEREST_VOICEOVER_FILENAME,
  PINTEREST_VOICEOVER_URL,
} from './pinterestProject';

