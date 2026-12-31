export const EXTRACTION_END_MS = 22000;
export const MEMORY_INTRO_DURATION_MS = 5500;
export const MEANINGS_START_MS = EXTRACTION_END_MS + MEMORY_INTRO_DURATION_MS;
const ORIGINAL_SLOT_MS = 3600;
const STILL_DURATION_MS = 5500;
// Actual edited media lengths, in milliseconds. Keep the story clock and audio mix in sync.
export const MEMORY_VIDEO_DURATION_MS: Record<number, number> = {
  0: 10000, 1: 8000, 2: 8000, 3: 8000, 4: 10580,
  5: 8000, 6: 8000, 7: 7450, 8: 8000,
};
export const MEMORY_VIDEOS = new Set(Object.keys(MEMORY_VIDEO_DURATION_MS).map(Number));
// The story progresses from her life before meeting, to shared memories, to ordinary future moments.
export const MEMORY_STORY_ORDER = [2, 3, 4, 0, 5, 6, 7, 8, 1, 9] as const;
export const storyPosition = (memoryIndex: number) => MEMORY_STORY_ORDER.findIndex(index => index === memoryIndex);
export const MEANING_SLOTS = MEMORY_STORY_ORDER.map((index, position) => ({
  index,
  position,
  duration: MEMORY_VIDEO_DURATION_MS[index] ?? (index === 9 ? 7500 : STILL_DURATION_MS),
})).map((slot, position, slots) => ({
  ...slot,
  start: MEANINGS_START_MS + slots.slice(0, position).reduce((sum, previous) => sum + previous.duration, 0),
}));
export const MEANINGS_END_MS = MEANINGS_START_MS + MEANING_SLOTS.reduce((sum, slot) => sum + slot.duration, 0);
export const MEANINGS_EXTENSION_MS = MEANINGS_END_MS - (EXTRACTION_END_MS + 10 * ORIGINAL_SLOT_MS);

export function getMeaningSlot(elapsed: number) {
  return MEANING_SLOTS.find(slot => elapsed < slot.start + slot.duration) ?? MEANING_SLOTS[MEANING_SLOTS.length - 1];
}

// Normalize the extended memory montage to the original scene clock.
// Every later cue (graphics, captions, distance video) keeps its exact relative timing.
export function originalStoryTime(elapsed: number) {
  if (elapsed <= EXTRACTION_END_MS) return elapsed;
  if (elapsed < MEANINGS_START_MS) return EXTRACTION_END_MS;
  if (elapsed >= MEANINGS_END_MS) return elapsed - MEANINGS_EXTENSION_MS;
  const slot = getMeaningSlot(elapsed);
  return EXTRACTION_END_MS + slot.position * ORIGINAL_SLOT_MS + (elapsed - slot.start) * ORIGINAL_SLOT_MS / slot.duration;
}

// Subtitles are independent editorial cues rather than slide titles.
const CAPTION_CUES: Record<number, {offset: number; gapBefore?: number}> = {
  2: {offset: 570},                // Let the opening image breathe.
  3: {offset: 420},                // Carry the first line into the next shot.
  4: {offset: -250},               // Anticipate the road scene.
  0: {offset: 730, gapBefore: 460},
  5: {offset: 100},
  6: {offset: 1080, gapBefore: 1250}, // Hear the record before reading.
  7: {offset: 0},
  8: {offset: 520},
  1: {offset: -380},               // Introduce coffee while still on the window.
  9: {offset: 630, gapBefore: 420},
};
export const STORY_CAPTION_SLOTS = MEANING_SLOTS.map(slot => ({
  index: slot.index,
  start: slot.start + CAPTION_CUES[slot.index].offset,
  gapBefore: CAPTION_CUES[slot.index].gapBefore ?? 0,
})).map((cue, position, cues) => ({
  ...cue,
  end: cues[position+1] ? cues[position+1].start-cues[position+1].gapBefore : MEANINGS_END_MS-1000,
}));
export function getStoryCaption(elapsed: number) {
  return STORY_CAPTION_SLOTS.find(cue => elapsed >= cue.start && elapsed < cue.end);
}
