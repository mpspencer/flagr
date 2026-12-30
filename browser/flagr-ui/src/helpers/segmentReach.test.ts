import { describe, expect, it } from 'vitest'
import type { Segment } from '@/api/types'
import { blocksLaterSegments } from './segmentReach'

const constraints = [{ property: 'country', operator: 'EQ', value: '"NZ"' }]
const distributions = [{ variantID: 1, variantKey: 'control', percent: 100 }]

const segment = (overrides: Partial<Segment> = {}): Segment => ({
  description: 'segment',
  rolloutPercent: 100,
  savedRolloutPercent: 100,
  constraints: [],
  distributions: [],
  ...overrides,
})
const unfinished = segment()
const working = segment({ distributions })

describe('blocksLaterSegments', () => {
  it.each([
    { name: 'no constraints', first: unfinished },
    { name: 'constraints', first: segment({ constraints }) },
    { name: 'an unsaved 0% rollout', first: segment({ rolloutPercent: 0 }) },
  ])('is true above a working segment, with $name', ({ first }) => {
    expect(blocksLaterSegments([first, working], 0)).toBe(true)
  })

  it('is true when constrained segments above let entities through', () => {
    const above = segment({ constraints, distributions })
    expect(blocksLaterSegments([above, unfinished, working], 1)).toBe(true)
  })

  it('looks past unfinished segments to find a working one', () => {
    const segments = [segment({ constraints }), segment({ constraints }), working]
    expect(segments.map((_, i) => blocksLaterSegments(segments, i))).toEqual([true, true, false])
  })

  it.each([
    { name: 'it is at the bottom', segments: [segment({ constraints, distributions }), unfinished], index: 1 },
    { name: 'it has a distribution', segments: [working, working], index: 0 },
    { name: 'its rollout is 0%', segments: [segment({ savedRolloutPercent: 0 }), working], index: 0 },
    { name: 'no segment below has a distribution', segments: [unfinished, unfinished], index: 0 },
    {
      name: 'the segment below has a 0% rollout',
      segments: [unfinished, segment({ distributions, savedRolloutPercent: 0 })],
      index: 0,
    },
    { name: 'a segment above matches everyone', segments: [working, unfinished, working], index: 1 },
  ])('is false when $name', ({ segments, index }) => {
    expect(blocksLaterSegments(segments, index)).toBe(false)
  })
})
