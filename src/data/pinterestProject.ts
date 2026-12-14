import type { SceneBlock, SfxCue, VideoProject } from '../types/studio';
import { formatTimePrecise } from '../utils/timelineMath';

export const PINTEREST_VOICEOVER_URL =
  '/assets/aistudio/cartesia_2026-12-14T05_26_34Z_Nahid_sonic-3.5_bn-IN_7086bb25.wav';
export const PINTEREST_VOICEOVER_FILENAME =
  'cartesia_2026-12-14T05_26_34Z_Nahid_sonic-3.5_bn-IN.wav';

const PINTEREST_RAW_SCRIPT = `[00:00 - 00:03] Pinterest কী?: আপনি কি Pinterest চিনেন? এটাও একটা সোশ্যাল মিডিয়া।
[00:03 - 00:09] Pin + Interest: Pinterest নামটির উদ্ভব Pin এবং Interest থেকে। যদি থাকে ইন্টারেস্ট, ব্যবহার করো Pinterest।
[00:09 - 00:26] ভিজ্যুয়াল আইডিয়া ও Board: সহজ কথায়, Pinterest হলো ভিজ্যুয়াল আইডিয়া আর রেফারেন্স জমানোর জায়গা। এখানে ব্যক্তিগত জীবনের ঝামেলা বা খবরের পেছনে ছোটাছুটি নেই—আছে ছবি, ডিজাইন, এডিট রেফারেন্স আর আইডিয়া। পছন্দের জিনিসগুলো Pin হিসেবে সেভ করবেন, আর গুছিয়ে রাখার জন্য বানাবেন Board।
[00:26 - 00:38] কেন ও কীভাবে ব্যবহার করবেন?: কেন ব্যবহার করবেন? কোনো কিছু বানানোর আগে আইডিয়া লাগে—ভিডিও এডিট, গ্রাফিক্স, রুম সাজানো বা যেকোনো প্রজেক্ট। আর ব্যবহার করা একদম সহজ—সার্চ করুন, পিন সেভ করুন, আর কাজের সময় রেডি আইডিয়া পেয়ে যান।
[00:38 - 00:45] শান্ত সোশ্যাল স্পেস: অনেকে বলেন, এটাই একমাত্র সোশ্যাল মিডিয়া যেখানে ঝামেলা নাই। অন্য জায়গার মতো অযথা কমেন্ট যুদ্ধ বা স্ট্যাটাসের চাপ কম থাকে বলে এমন মনে হয়।
[00:45 - 01:05] ভালো দিক বনাম সীমাবদ্ধতা: তবে ভালো-মন্দ দুটোই আছে। ভালো দিক হলো—কাজের শুরুতে দারুণ রেফারেন্স আর গোছানো বোর্ড পাওয়া যায়, পরিবেশও বেশ শান্ত। আর সীমাবদ্ধতা হলো—একই ধরনের পিন বারবার আসতে পারে, পুরোনো বা ভাঙা লিংক থাকতে পারে, আর স্ক্রল করতে করতে সময় চলে যেতে পারে; তাছাড়া কপিরাইট বা নিয়মের বিষয়টা মাথায় রাখতে হয়।
[01:05 - 01:11] শেষ কথা ও আইডিয়া: তাই শুধু স্ক্রল না করে নিজের আগ্রহকে গুছিয়ে রাখুন Pinterest-এ। আপনার পরের আইডিয়াটা হয়তো এখানেই আছে!`;

const PINTEREST_CUES_SPEC: Array<[number, number, string, number, number, string, string]> = [
  [0, 0, 'Whoosh.mp3', 0, 0.88, 'Soft pop-whoosh on Pinterest emblem entry', 'Pinterest কী?'],
  [0, 0.45, 'Bright Popup.mp3', 0, 0.82, 'Light chime sparkle on star orbit', 'সোশ্যাল মিডিয়া'],
  [1, 0, 'Mouse Clicks.wav', 0.05, 0.8, 'Crisp snap/click on Pin + Interest slide', 'Pin + Interest'],
  [1, 0.55, 'bells-positive-sound-SBA-300462621.mp3', 0, 0.88, 'Uplifting notification chime on badge merge', 'ব্যবহার করো Pinterest'],
  [2, 0.08, 'Paper Flip 01.wav', 0, 0.82, 'Paper/card pop on visual collage board', 'ভিজ্যুয়াল আইডিয়া ও রেফারেন্স'],
  [2, 0.48, 'short pluck hit.wav', 0, 0.84, 'Card highlight & edit reference pop', 'ছবি, ডিজাইন ও এডিট রেফারেন্স'],
  [2, 0.78, 'Chutki.mp3', 0, 0.88, 'Pin-drop thud & snap into Board container', 'Pin হিসেবে সেভ ও Board'],
  [3, 0, 'fast woosh 1.mp3', -0.05, 0.88, 'Whoosh sweep into 4 category tiles', 'কেন ব্যবহার করবেন?'],
  [3, 0.52, 'Menu Button.mp3', 0, 0.82, 'Soft UI tap/ding on Search → Save → Idea flow', 'সার্চ, সেভ ও রেডি আইডিয়া'],
  [4, 0, 'woos 2.mp3', -0.05, 0.84, 'Soft ambient whoosh into calm zen space', 'শান্ত সোশ্যাল স্পেস'],
  [4, 0.55, 'soft pluck.wav', 0, 0.8, 'Calm bell tone on zero-drama gallery frame', 'কমেন্ট যুদ্ধহীন শান্ত পরিবেশ'],
  [5, 0, 'Transition Woosh.mp3', -0.05, 0.88, 'Split transition whoosh into Pros vs Limits', 'ভালো দিক বনাম সীমাবদ্ধতা'],
  [5, 0.45, 'alarm-clock-beep-1-SBA-300001460.mp3', 0, 0.74, 'Subtle caution tick on limitation badges', 'সীমাবদ্ধতা ও কপিরাইট সতর্কতা'],
  [6, 0, 'Whoos 3.mp3', -0.05, 0.9, 'Energetic pop-whoosh into closing idea CTA', 'শেষ কথা ও আইডিয়া'],
  [6, 0.58, 'Correct 2_.mp3', 0, 0.92, 'Final bright chime on glowing lightbulb burst', 'পরের আইডিয়াটা এখানেই আছে!'],
];

export function createInitialPinterestProject(): VideoProject {
  const defaultStarts = [0, 3.3, 9.2, 26.0, 38.0, 45.2, 65.0];
  const total = 71.44;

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
      title: 'Pinterest কী? (Visual Intro)',
      presetId: 'pinterest-s1',
      stylePreset: 'dark-neon',
      scriptText: 'আপনি কি Pinterest চিনেন? এটাও একটা সোশ্যাল মিডিয়া।',
      captionChunks: [
        'আপনি কি Pinterest চিনেন?',
        'এটাও একটা সোশ্যাল মিডিয়া।',
      ],
      visualMotif: 'pin-hero',
      customPalette: {
        bg: '#0B0D17',
        primary: '#E60023',
        secondary: '#FF4D6D',
        accent: '#FFF5F7',
        text: '#FFF5F7',
      },
    },
    {
      title: 'Pin + Interest (Name Origin)',
      presetId: 'pinterest-s2',
      stylePreset: 'dark-neon',
      scriptText: 'Pinterest নামটির উদ্ভব Pin এবং Interest থেকে। যদি থাকে ইন্টারেস্ট, ব্যবহার করো Pinterest।',
      captionChunks: [
        'Pinterest নামটির উদ্ভব Pin এবং Interest থেকে।',
        'যদি থাকে ইন্টারেস্ট, ব্যবহার করো Pinterest।',
      ],
      visualMotif: 'pin-merge',
      customPalette: {
        bg: '#090C18',
        primary: '#FF2A55',
        secondary: '#FBBF24',
        accent: '#38BDF8',
        text: '#FFFFFF',
      },
    },
    {
      title: 'ভিজ্যুয়াল আইডিয়া ও Board (Idea Boards)',
      presetId: 'pinterest-s3',
      stylePreset: 'glass-grid',
      scriptText:
        'সহজ কথায়, Pinterest হলো ভিজ্যুয়াল আইডিয়া আর রেফারেন্স জমানোর জায়গা। এখানে ব্যক্তিগত জীবনের ঝামেলা বা খবরের পেছনে ছোটাছুটি নেই—আছে ছবি, ডিজাইন, এডিট রেফারেন্স আর আইডিয়া। পছন্দের জিনিসগুলো Pin হিসেবে সেভ করবেন, আর গুছিয়ে রাখার জন্য বানাবেন Board।',
      captionChunks: [
        'সহজ কথায়, Pinterest হলো ভিজ্যুয়াল আইডিয়া আর রেফারেন্স জমানোর জায়গা।',
        'এখানে ব্যক্তিগত ঝামেলা বা খবরের ছোটাছুটি নেই—আছে ছবি, ডিজাইন ও এডিট রেফারেন্স।',
        'পছন্দের জিনিসগুলো Pin হিসেবে সেভ করবেন, আর গুছিয়ে রাখতে বানাবেন Board।',
      ],
      visualMotif: 'idea-board',
      customPalette: {
        bg: '#0A0E1A',
        primary: '#10B981',
        secondary: '#E60023',
        accent: '#A78BFA',
        text: '#F8FAFC',
      },
    },
    {
      title: 'কেন ও কীভাবে ব্যবহার করবেন? (How & Why)',
      presetId: 'pinterest-s4',
      stylePreset: 'ai-tutorial',
      scriptText:
        'কেন ব্যবহার করবেন? কোনো কিছু বানানোর আগে আইডিয়া লাগে—ভিডিও এডিট, গ্রাফিক্স, রুম সাজানো বা যেকোনো প্রজেক্ট। আর ব্যবহার করা একদম সহজ—সার্চ করুন, পিন সেভ করুন, আর কাজের সময় রেডি আইডিয়া পেয়ে যান।',
      captionChunks: [
        'কেন ব্যবহার করবেন? কিছু বানানোর আগে আইডিয়া লাগে—ভিডিও এডিট, গ্রাফিক্স বা রুম সাজানো।',
        'ব্যবহার করা একদম সহজ—সার্চ করুন, পিন সেভ করুন, আর কাজের সময় রেডি আইডিয়া পেয়ে যান।',
      ],
      visualMotif: 'how-why',
      customPalette: {
        bg: '#080D1C',
        primary: '#F59E0B',
        secondary: '#06B6D4',
        accent: '#EC4899',
        text: '#F8FAFC',
      },
    },
    {
      title: 'শান্ত সোশ্যাল স্পেস (Calm Feed)',
      presetId: 'pinterest-s5',
      stylePreset: 'glass-grid',
      scriptText:
        'অনেকে বলেন, এটাই একমাত্র সোশ্যাল মিডিয়া যেখানে ঝামেলা নাই। অন্য জায়গার মতো অযথা কমেন্ট যুদ্ধ বা স্ট্যাটাসের চাপ কম থাকে বলে এমন মনে হয়।',
      captionChunks: [
        'অনেকে বলেন, এটাই একমাত্র সোশ্যাল মিডিয়া যেখানে ঝামেলা নাই।',
        'অযথা কমেন্ট যুদ্ধ বা স্ট্যাটাসের চাপ কম থাকে বলে এমন শান্ত মনে হয়।',
      ],
      visualMotif: 'zen-space',
      customPalette: {
        bg: '#07111F',
        primary: '#2DD4BF',
        secondary: '#6366F1',
        accent: '#FDBA74',
        text: '#F8FAFC',
      },
    },
    {
      title: 'ভালো দিক বনাম সীমাবদ্ধতা (Pros & Limits)',
      presetId: 'pinterest-s6',
      stylePreset: 'editorial-minimal',
      scriptText:
        'তবে ভালো-মন্দ দুটোই আছে। ভালো দিক হলো—কাজের শুরুতে দারুণ রেফারেন্স আর গোছানো বোর্ড পাওয়া যায়, পরিবেশও বেশ শান্ত। আর সীমাবদ্ধতা হলো—একই ধরনের পিন বারবার আসতে পারে, পুরোনো বা ভাঙা লিংক থাকতে পারে, আর স্ক্রল করতে করতে সময় চলে যেতে পারে; তাছাড়া কপিরাইট বা নিয়মের বিষয়টা মাথায় রাখতে হয়।',
      captionChunks: [
        'ভালো দিক—কাজের শুরুতে দারুণ রেফারেন্স, গোছানো বোর্ড আর শান্ত পরিবেশ।',
        'সীমাবদ্ধতা—একই পিন বারবার আসা, ভাঙা লিংক আর স্ক্রলিংয়ে সময় নষ্ট হওয়া।',
        'তাছাড়া কপিরাইট বা নিয়মের বিষয়টাও মাথায় রাখতে হয়।',
      ],
      visualMotif: 'pros-cons',
      customPalette: {
        bg: '#090D16',
        primary: '#22C55E',
        secondary: '#F59E0B',
        accent: '#F43F5E',
        text: '#F8FAFC',
      },
    },
    {
      title: 'শেষ কথা ও আইডিয়া (Idea Burst CTA)',
      presetId: 'pinterest-s7',
      stylePreset: 'dark-neon',
      scriptText:
        'তাই শুধু স্ক্রল না করে নিজের আগ্রহকে গুছিয়ে রাখুন Pinterest-এ। আপনার পরের আইডিয়াটা হয়তো এখানেই আছে!',
      captionChunks: [
        'শুধু স্ক্রল না করে নিজের আগ্রহকে গুছিয়ে রাখুন Pinterest-এ।',
        'আপনার পরের আইডিয়াটা হয়তো এখানেই আছে!',
      ],
      visualMotif: 'idea-cta',
      customPalette: {
        bg: '#070812',
        primary: '#FFE600',
        secondary: '#FF1E42',
        accent: '#00F0FF',
        text: '#FFFFFF',
      },
    },
  ];

  const scenes: SceneBlock[] = sceneSpecs.map((meta, idx) => ({
    id: `pinterest-scene-${idx + 1}`,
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

  const sfxCues: SfxCue[] = PINTEREST_CUES_SPEC.map(
    ([sceneIdx, frac, sfxKey, offset, vol, tagReason, scriptExcerpt], i) => {
      const sc = scenes[sceneIdx];
      const ts = Number(Math.max(0, sc.start + frac * (sc.end - sc.start) + offset).toFixed(2));
      return {
        id: `pinterest-cue-${i + 1}`,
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
    id: 'video-03-pinterest-visual-idea-studio',
    folderName: 'video-03_pinterest-visual-idea-studio',
    title: 'Pinterest · Visual Idea Studio',
    prompt:
      '7-scene Bangla vertical reel explaining Pinterest: 3D glowing P pin emblem, Pin+Interest spring merge, collage idea boards, 4 category tiles & Search->Save->Ready flow, calm zen feed vs noisy chats, Pros vs Cons comparison, and lightbulb idea burst CTA',
    rawScript: PINTEREST_RAW_SCRIPT + '\n\n--- Auto-Tagged SFX Map ---\n' + taggedScript,
    stylePreset: 'dark-neon',
    createdAt: '2026-12-14T05:26:34.000Z',
    updatedAt: '2026-12-14T05:26:34.000Z',
    duration: total,
    voiceoverName: PINTEREST_VOICEOVER_FILENAME,
    voiceoverSourceType: 'url',
    voiceoverUrl: PINTEREST_VOICEOVER_URL,
    scenes,
    defaultSceneStarts: defaultStarts,
    sfxCues,
    recordedOutputs: [],
  };
}
