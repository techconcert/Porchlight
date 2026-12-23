// Cloudrest's story props (R15 #229), in the order of the island codes.
import type { StoryKit } from '../stories';
import { rainJar } from './storyjar';
import { balloonBasket } from './storyballoon';
import { fishingPier } from './storypier';

export const cloudStories: StoryKit = { props: [rainJar, balloonBasket, fishingPier] };
