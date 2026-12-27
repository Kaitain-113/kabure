import { forEachInBatches } from '../../src/api/concurrency'

describe('forEachInBatches', () => {
  it('limits concurrent work to the configured batch size', async () => {
    const items = Array.from({ length: 25 }, (_, index) => index)
    let active = 0
    let maximumActive = 0

    await forEachInBatches(items, 10, async () => {
      active += 1
      maximumActive = Math.max(maximumActive, active)
      await Promise.resolve()
      active -= 1
    })

    expect(maximumActive).toBe(10)
    expect(active).toBe(0)
  })

  it('waits between batches but not after the last batch', async () => {
    const afterBatch = jest.fn(async () => {})

    await forEachInBatches([1, 2, 3, 4, 5], 2, async () => {}, afterBatch)

    expect(afterBatch).toHaveBeenCalledTimes(2)
  })

  it('rejects invalid batch sizes', async () => {
    await expect(forEachInBatches([], 0, async () => {}))
      .rejects.toThrow('Batch size must be a positive integer.')
  })
})
