import { totalmem } from 'node:os';
import { totalMemory } from '../../lib/dataset/files';

describe('totalMemory', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is the memory of the system if the process is not limited', () => {
    jest.spyOn(process, 'constrainedMemory').mockReturnValue(0);
    expect(totalMemory()).toBe(totalmem());
  });

  it('is the memory limit of the process if it is lower', () => {
    const limit = Math.floor(totalmem() / 4);
    jest.spyOn(process, 'constrainedMemory').mockReturnValue(limit);
    expect(totalMemory()).toBe(limit);
  });

  it('is the memory of the system if the limit of the process is higher', () => {
    // As for unlimited cgroups v1
    jest.spyOn(process, 'constrainedMemory').mockReturnValue(9_223_372_036_854_771_712);
    expect(totalMemory()).toBe(totalmem());
  });
});
