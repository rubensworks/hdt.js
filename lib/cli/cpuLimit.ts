import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';

// Such as `30 25 0:26 /docker/<id> /sys/fs/cgroup/cpu rw,nosuid shared:9 - cgroup cgroup rw,cpu,cpuacct`
const CGROUP_MOUNT = /^\S+ \S+ \S+ (\S+) (\S+) \S+ (?:\S+ )*- (cgroup2?) \S+ (\S+)$/u;

/**
 * The number of CPUs that this process may use by the limits of its cgroups, rounded up,
 * such as with `docker run --cpus`, or undefined if there is no such limit or it can not be read,
 * such as outside Linux.
 * This is the lowest limit of its cgroup and their parents, in cgroup v1 and v2.
 * @param root The root directory of the file system, which tests replace.
 */
export function cgroupCpuLimit(root = '/'): number | undefined {
  const cgroups = (readText(join(root, 'proc/self/cgroup')) ?? '').split('\n');
  let limit = Number.POSITIVE_INFINITY;
  for (const mount of (readText(join(root, 'proc/self/mountinfo')) ?? '').split('\n')) {
    const fields = CGROUP_MOUNT.exec(mount);
    if (fields === null) {
      continue;
    }
    const [ , mountRoot, mountPoint, type, superOptions ] = fields;
    const v1 = type === 'cgroup';
    // In cgroup v1, only the hierarchy of the cpu controller has CPU limits
    const path = v1 && !superOptions.split(',').includes('cpu') ? undefined : cgroupPath(cgroups, v1);
    for (const directory of path === undefined ? [] : cgroupDirectories(path, mountRoot, join(root, mountPoint))) {
      limit = Math.min(limit, v1 ? cpuLimitV1(directory) : cpuLimitV2(directory));
    }
  }
  return Number.isFinite(limit) ? Math.ceil(limit) : undefined;
}

/**
 * The path of the cgroup of this process in the cgroup v1 hierarchy of the cpu controller, or in cgroup v2.
 * @param cgroups The lines of `/proc/self/cgroup`, such as `4:cpu,cpuacct:/docker/<id>` or `0::/docker/<id>`.
 * @param v1 If the path in cgroup v1 is needed.
 */
function cgroupPath(cgroups: string[], v1: boolean): string | undefined {
  return cgroups
    .map(line => /^(\d+):([^:]*):(.*)$/u.exec(line))
    .find(fields => fields !== null &&
      (v1 ? fields[2].split(',').includes('cpu') : fields[1] === '0' && fields[2] === ''))?.[3];
}

/**
 * The directories of a cgroup and its parents in a mount of its hierarchy, or none if the mount does not have it.
 * @param path The path of the cgroup, such as `/docker/<id>`.
 * @param mountRoot The path of the cgroup that is mounted, which is not `/` in another cgroup namespace.
 * @param mountPoint The directory of the mount.
 */
function cgroupDirectories(path: string, mountRoot: string, mountPoint: string): string[] {
  const names = posix.relative(mountRoot, path).split('/').filter(name => name.length > 0);
  // Such as `/../<id>` for a cgroup outside the cgroup namespace
  if (names[0] === '..' || path.split('/').includes('..')) {
    return [];
  }
  return [ mountPoint, ...names.map((name, index) => join(mountPoint, ...names.slice(0, index), name)) ];
}

/**
 * The CPU limit of a cgroup v1 directory, as its quota of CPU time per period.
 */
function cpuLimitV1(directory: string): number {
  return quotaPerPeriod(readText(join(directory, 'cpu.cfs_quota_us')), readText(join(directory, 'cpu.cfs_period_us')));
}

/**
 * The CPU limit of a cgroup v2 directory, from its `cpu.max` such as `150000 100000` or `max 100000`.
 */
function cpuLimitV2(directory: string): number {
  const [ quota, period ] = (readText(join(directory, 'cpu.max')) ?? '').split(' ');
  return quotaPerPeriod(quota, period);
}

/**
 * A quota of CPU time divided by its period, or infinity without a quota, such as `-1` or `max`.
 */
function quotaPerPeriod(quota: string | undefined, period: string | undefined): number {
  const [ time, length ] = [ Number(quota), Number(period) ];
  return time > 0 && length > 0 ? time / length : Number.POSITIVE_INFINITY;
}

/**
 * The text of a file, or undefined if it can not be read.
 */
function readText(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8').trim();
  } catch {
    return undefined;
  }
}
