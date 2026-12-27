export async function forEachInBatches<T> (
  items: T[],
  batchSize: number,
  processItem: (item: T, index: number) => Promise<void>,
  afterBatch?: () => Promise<void>
): Promise<void> {
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new RangeError('Batch size must be a positive integer.')
  }

  for (let start = 0; start < items.length; start += batchSize) {
    const batch = items.slice(start, start + batchSize)
    await Promise.all(batch.map((item, index) => processItem(item, start + index)))

    if (start + batchSize < items.length) {
      await afterBatch?.()
    }
  }
}
