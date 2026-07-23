import { describe, expect, it, vi } from 'vitest'

import { createSingleFlightPetSync, type PetState } from '../app/usePet.js'

describe('createSingleFlightPetSync', () => {
  it('runs one complete cosmetic sync at a time, stays silent on failure, and retries after settlement', async () => {
    let rejectFirst: ((reason?: unknown) => void) | undefined
    const work = vi.fn<(state: PetState) => Promise<void>>()

    work.mockImplementationOnce(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectFirst = reject
        })
    )

    const sync = createSingleFlightPetSync(work)
    const first = sync('idle')
    const overlapping = sync('run')

    expect(overlapping).toBe(first)
    expect(work).toHaveBeenCalledTimes(1)
    expect(work).toHaveBeenNthCalledWith(1, 'idle')

    rejectFirst?.(new Error('timeout: pet.cells'))
    await expect(first).resolves.toBeUndefined()

    work.mockResolvedValueOnce()
    await expect(sync('run')).resolves.toBeUndefined()
    expect(work).toHaveBeenCalledTimes(2)
    expect(work).toHaveBeenNthCalledWith(2, 'run')
  })
})
