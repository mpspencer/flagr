import type { Segment } from '@/api/types'

function hasSplit(segment: Segment): boolean {
  return (segment.distributions ?? []).length > 0
}

/** Uses the rollout stored on the server, not an unsaved edit on the page. */
function hasRollout(segment: Segment): boolean {
  return (segment.savedRolloutPercent ?? 0) > 0
}

function matchesEveryone(segment: Segment): boolean {
  return (segment.constraints ?? []).length === 0
}

/**
 * Whether a segment without a distribution takes entities away from a working segment below it.
 * Evaluation stops at the first segment that matches (evalSegment in pkg/handler/eval.go).
 * A 0% rollout is the way to leave entities out on purpose, so it does not count.
 */
export function blocksLaterSegments(segments: Segment[], index: number): boolean {
  const segment = segments[index]
  if (hasSplit(segment) || !hasRollout(segment)) return false
  if (segments.slice(0, index).some(matchesEveryone)) return false
  return segments.slice(index + 1).some((later) => hasSplit(later) && hasRollout(later))
}
