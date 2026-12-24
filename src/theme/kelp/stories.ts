// Kelp Hollow's story props (R15 #224).
import type { StoryKit } from '../stories';
import { treasureChest } from './storychest';
import { giantClam } from './storyclam';
import { gramophoneProp } from './storygramophone';
import { ringVent } from './storyvent';
import { shipwreck } from './storywreck';

export const kelpStories: StoryKit = { props: [treasureChest, giantClam, shipwreck, gramophoneProp, ringVent] };
