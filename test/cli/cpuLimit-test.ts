import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { cgroupCpuLimit } from '../../lib/cli/cpuLimit';
import { temporaryDirectory } from './util';

// Mounts of `docker run` under cgroup v2, which has a cgroup namespace of its own
const V2_MOUNTS = [
  '990 989 0:61 / / rw,relatime master:1 - overlay overlay rw,lowerdir=/a,upperdir=/b,workdir=/c',
  '991 990 0:64 / /proc rw,nosuid,nodev,noexec,relatime - proc proc rw',
  '992 990 0:30 / /sys/fs/cgroup ro,nosuid,nodev,noexec,relatime - cgroup2 cgroup rw,nsdelegate',
].join('\n');

// Mounts of `docker run` under cgroup v1, as of the cgroups of the container
const V1_MOUNTS = [
  '990 989 0:61 / / rw,relatime master:1 - overlay overlay rw,lowerdir=/a,upperdir=/b,workdir=/c',
  '993 992 0:31 /docker/abc /sys/fs/cgroup/cpu,cpuacct ro,nosuid shared:9 - cgroup cgroup rw,cpu,cpuacct',
  '994 992 0:32 /docker/abc /sys/fs/cgroup/cpuset ro,nosuid - cgroup cgroup rw,cpuset',
  '995 992 0:33 /docker/abc /sys/fs/cgroup/memory ro,nosuid - cgroup cgroup rw,memory',
  '996 992 0:34 /docker/abc /sys/fs/cgroup/unified ro,nosuid - cgroup2 cgroup2 rw',
].join('\n');
const V1_CGROUPS = [
  '5:memory:/docker/abc',
  '4:cpu,cpuacct:/docker/abc',
  '3:cpuset:/docker/abc',
  '1:name=systemd:/',
  '0::/docker/abc',
].join('\n');

describe('cgroupCpuLimit', () => {
  let root: string;
  let remove: () => Promise<void>;

  beforeEach(async() => {
    [ root, remove ] = await temporaryDirectory();
  });

  afterEach(async() => {
    await remove();
  });

  async function files(contents: Record<string, string>): Promise<void> {
    for (const [ path, content ] of Object.entries(contents)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), `${content}\n`);
    }
  }

  it('is undefined or a number for this process', () => {
    expect([ 'undefined', 'number' ]).toContain(typeof cgroupCpuLimit());
  });

  it('is undefined without cgroups', async() => {
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({ 'proc/self/cgroup': '0::/', 'sys/fs/cgroup/cpu.max': '100000 100000' });
    expect(cgroupCpuLimit(root)).toBeUndefined();
  });

  it('rounds up the limit of cgroup v2', async() => {
    await files({ 'proc/self/cgroup': '0::/', 'proc/self/mountinfo': V2_MOUNTS });
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({ 'sys/fs/cgroup/cpu.max': 'max 100000' });
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({ 'sys/fs/cgroup/cpu.max': '100000 100000' });
    expect(cgroupCpuLimit(root)).toBe(1);
    await files({ 'sys/fs/cgroup/cpu.max': '150000 100000' });
    expect(cgroupCpuLimit(root)).toBe(2);
    await files({ 'sys/fs/cgroup/cpu.max': '5000 100000' });
    expect(cgroupCpuLimit(root)).toBe(1);
    await files({ 'sys/fs/cgroup/cpu.max': '100000 0' });
    expect(cgroupCpuLimit(root)).toBeUndefined();
  });

  it('takes the lowest limit of a cgroup v2 cgroup and its parents', async() => {
    await files({
      'proc/self/cgroup': '0::/system.slice/docker-abc.scope',
      'proc/self/mountinfo': '35 24 0:30 / /sys/fs/cgroup rw,nosuid shared:9 - cgroup2 cgroup2 rw,nsdelegate',
      'sys/fs/cgroup/system.slice/docker-abc.scope/cpu.max': '400000 100000',
    });
    expect(cgroupCpuLimit(root)).toBe(4);
    await files({ 'sys/fs/cgroup/system.slice/cpu.max': '250000 100000' });
    expect(cgroupCpuLimit(root)).toBe(3);
    await files({ 'sys/fs/cgroup/cpu.max': '100000 100000' });
    expect(cgroupCpuLimit(root)).toBe(1);
  });

  it('rounds up the limit of cgroup v1', async() => {
    await files({ 'proc/self/cgroup': V1_CGROUPS, 'proc/self/mountinfo': V1_MOUNTS });
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({
      'sys/fs/cgroup/cpu,cpuacct/cpu.cfs_quota_us': '-1',
      'sys/fs/cgroup/cpu,cpuacct/cpu.cfs_period_us': '100000',
      'sys/fs/cgroup/memory/cpu.cfs_quota_us': '100000',
      'sys/fs/cgroup/memory/cpu.cfs_period_us': '100000',
    });
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({ 'sys/fs/cgroup/cpu,cpuacct/cpu.cfs_quota_us': '250000' });
    expect(cgroupCpuLimit(root)).toBe(3);
  });

  it('takes the lowest limit of a cgroup v1 cgroup and its parents', async() => {
    await files({
      'proc/self/cgroup': '3:cpu:/kubepods/pod1/c1',
      'proc/self/mountinfo': '30 25 0:26 / /sys/fs/cgroup/cpu rw,nosuid - cgroup cgroup rw,cpu',
      'sys/fs/cgroup/cpu/kubepods/pod1/c1/cpu.cfs_quota_us': '-1',
      'sys/fs/cgroup/cpu/kubepods/pod1/c1/cpu.cfs_period_us': '100000',
      'sys/fs/cgroup/cpu/kubepods/pod1/cpu.cfs_quota_us': '50000',
      'sys/fs/cgroup/cpu/kubepods/pod1/cpu.cfs_period_us': '100000',
    });
    expect(cgroupCpuLimit(root)).toBe(1);
  });

  it('finds a cgroup below the root of its mount', async() => {
    await files({
      'proc/self/cgroup': '4:cpu,cpuacct:/docker/abc/child',
      'proc/self/mountinfo': V1_MOUNTS,
      'sys/fs/cgroup/cpu,cpuacct/child/cpu.cfs_quota_us': '200000',
      'sys/fs/cgroup/cpu,cpuacct/child/cpu.cfs_period_us': '100000',
    });
    expect(cgroupCpuLimit(root)).toBe(2);
  });

  it('ignores cgroups outside their mount', async() => {
    await files({
      'proc/self/cgroup': '4:cpu,cpuacct:/docker/other',
      'proc/self/mountinfo': V1_MOUNTS,
      'sys/fs/cgroup/cpu,cpuacct/cpu.cfs_quota_us': '100000',
      'sys/fs/cgroup/cpu,cpuacct/cpu.cfs_period_us': '100000',
      'sys/fs/cgroup/cpu.max': '100000 100000',
    });
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({ 'proc/self/cgroup': '0::/../other', 'proc/self/mountinfo': V2_MOUNTS });
    expect(cgroupCpuLimit(root)).toBeUndefined();
  });

  it('ignores invalid lines and mounts without a cgroup', async() => {
    await files({
      'proc/self/cgroup': 'invalid\n4:cpu:/',
      'proc/self/mountinfo': `invalid\n${V2_MOUNTS}`,
      'sys/fs/cgroup/cpu.max': '100000 100000',
    });
    expect(cgroupCpuLimit(root)).toBeUndefined();
    await files({ 'proc/self/cgroup': 'invalid\n0::/' });
    expect(cgroupCpuLimit(root)).toBe(1);
  });
});
