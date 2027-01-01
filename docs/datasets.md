# Updatable datasets

An `HdtDataset` is a directory of HDT files that can be updated, queried while it is updated,
and shared by multiple processes.
This document explains how it works and which guarantees it gives.
The [README](../README.md#updatable-datasets) explains how to use it.

## Design

HDT files can not be changed, so a dataset never changes a file once it is written.
Instead, an update writes the positions of the triples that it deletes, and a new HDT file with the triples that it inserts.
Queries read the union of the files without their deleted triples.
In database terms, this is merge-on-read with position deletes, and not copy-on-write,
which would rewrite a file to change a part of it.
Updates merge files afterwards, as in a log-structured merge tree,
so that queries do not slow down as updates accumulate.

| Term | Meaning |
| --- | --- |
| Segment | An HDT file of the dataset, with an index file if it is large. |
| Deletion file | The positions of triples that a generation deleted from a segment. |
| Live triple | A triple of a segment that no deletion file deletes. |
| Generation | A numbered manifest that lists the segments and deletion files of the dataset at one point in time. |
| Commit | Publishing the manifest of the next generation, which makes an update visible and durable. |
| Merge | Writing the live triples of several segments into one new segment, which replaces them in the next generation. |
| Compaction | Merging all segments into one. |

Each generation is a snapshot of the dataset: its files never change, and they stay available for a while
after newer generations are committed.
So queries take no locks, and never wait for updates to commit.
This is a form of multi-version concurrency control.

The dataset keeps one invariant: every live triple is in exactly one segment.
So the dataset is the union of the segments without their deleted triples, without duplicates.
Updates keep it by only inserting triples that are not live after their deletions,
and merges keep it because the segments that they merge contain different triples.

## Files

```text
manifest-0000000007.json                        generation 7
seg-0000000001-ab12cd34.hdt                     the segment of the initial data
seg-0000000001-ab12cd34.hdt.index.v1-1          its index
seg-0000000001-ab12cd34.hdt.del-0000000005-...  positions of triples deleted from it in generation 5
seg-0000000006-9f8e7d6c.hdt                     triples inserted in generation 6
LOCK                                            the lock of updates, a directory with one file of its holder
COMPACTION                                      the lock of merging all segments, with the segments that are merged
```

Names contain the generation in which a file was written, and a random token,
so that writers that commit the same generation at the same time do not overwrite each other's files.

A manifest lists the segments of a generation:

```json
{
  "version": 1,
  "generation": 7,
  "segments": [
    {
      "file": "seg-0000000001-ab12cd34.hdt",
      "index": "seg-0000000001-ab12cd34.hdt.index.v1-1",
      "triples": 1000000,
      "deletions": ["seg-0000000001-ab12cd34.hdt.del-0000000005-5e6f7a8b"],
      "deleted": 12
    }
  ]
}
```

`triples` is the number of triples in the HDT file, `deleted` the number of them that are deleted,
and `deletions` the deletion files of the segment, in the order in which they were written.
A generation can add deletion files to a segment of the previous generation, and remove or replace segments,
but never changes the deletion files of a segment, so readers that loaded an earlier generation only read the
deletion files that are new.

Segments of fewer than `indexThreshold` triples have no index file, and generate their index in memory when needed.

A deletion file holds positions of triples in the SPO order of its segment, in ascending order:

| Bytes | Contents |
| --- | --- |
| 8 | `HDTDEL`, format version 1, and a reserved byte |
| 8 | The number of positions n, as a little-endian 64-bit float |
| 8 n | The positions, as little-endian 64-bit floats |
| 4 | A CRC-32C of all preceding bytes, as a little-endian 32-bit integer |

## Reading

Opening or refreshing a dataset lists the directory, reads the manifest with the highest generation,
and opens the segments that the instance did not open yet.
The deletions of each segment are read from its deletion files,
and each segment is queried as a view without its deleted triples.

`dataset.source` is the loaded generation as a union of these views.
It does not change when the dataset changes, so queries over it read one generation.
`dataset.refresh()` loads the newest generation,
and `dataset.isStale()` checks if the directory changed since it was loaded, from the time at which it was modified.

`HdtDatasetSource` makes queries see the newest generation.
Before each asynchronous search or count, it loads the newest generation if the directory changed.
Synchronous searches use the loaded generation, and start loading a newer one if the directory changed.
So a query that runs while another writer commits can read some patterns from one generation and some from the next.
A query that must read one generation can use `dataset.source` as its source instead.

Generations are kept for readers that have not loaded a newer one yet, see [garbage collection](#garbage-collection).
An instance keeps the files of its segments open, and reads their indexes when it opens them,
so segments that it opened stay readable after their files are removed, on systems that allow this, such as Linux and macOS.

## Updating

`dataset.update({ delete, insert })` runs these steps:

1. It waits until earlier writes of the same instance are done, since the writes of an instance run one after another.
   `HdtDataset.openShared(directory)` gives all users within a process the same instance.
2. With `serializable` isolation, it acquires the lock of the dataset.
3. It loads the newest generation, and reads the quads to delete and to insert into memory.
   While it reads them, `dataset.source` is that generation, also if newer ones are loaded meanwhile,
   so that quads that are computed from the dataset, such as those of a SPARQL update with a WHERE clause,
   are computed from the generation that the update starts from.
4. It determines its changes on that generation: the positions of the live triples that it deletes,
   and the triples that it inserts that are not live after its deletions.
   Quads that would not change the dataset are left out, and quads that occur multiple times count once.
   If nothing changes, the update ends here, without committing a generation.
5. It loads the newest generation again.
   If another writer committed meanwhile, it determines its changes again on that generation.
   If one of its deleted triples is no longer live, or one of its inserted triples is already live,
   it fails with an `UpdateConflictError` and has no effect.
6. It writes a deletion file for each segment from which it deletes triples, leaving out segments of which all
   triples are deleted, and writes its inserted triples as a new segment.
7. It commits the next generation.
   If another writer committed that generation first, it waits for a random time and continues at step 5,
   up to `maxRetries` times, and the files that it wrote become garbage.
8. It merges segments if the merge policy requires it, see [merging](#merging), and collects garbage.

An update is durable once its promise resolves.

`dataset.clear()` commits a generation without segments.

### Commits

A commit writes the manifest to a temporary file, synchronizes it to disk,
and then creates `manifest-<generation>.json` as a hard link to it.
Creating a link fails if the file exists, so if two writers commit the same generation, exactly one succeeds,
and the other one gets a `ConcurrentCommitError`, which updates handle by retrying.
This is optimistic concurrency control, with the generation number as the version that is compared.

All files of a generation are synchronized to disk before its manifest is created,
and the directory is synchronized before and after,
so a generation is either committed with all its files on disk, or not committed at all, also if the machine crashes.

## Isolation

Updates of one instance always run one after another.
How updates of different instances, such as those of different processes, interact depends on the `isolation` option,
which can also be set per update:

| | `serializable` (default) | `snapshot` |
| --- | --- | --- |
| Lock | Held while reading the quads, committing, and merging afterwards | None |
| Updates of different instances | Run one after another | Run in parallel |
| Conflicting changes | Only with `snapshot` updates of other writers | Fail with `UpdateConflictError` |
| Write skew | Not among `serializable` updates | Possible |

Updates conflict if another writer deleted or inserted one of the triples that they delete or insert,
after the generation from which they read their quads.
The first writer that commits wins, and the other update fails without effect, so it can be run again.
This prevents lost updates: an update never overwrites the changes of another one without seeing them.

With `snapshot`, two updates that each read triples that the other one changes can both commit,
for example two updates that each check that the other one's triple does not exist before inserting their own.
This is write skew, which snapshot isolation in databases allows as well.
With `serializable`, updates that hold the lock behave as if they ran one after another,
since no other `serializable` update can commit between reading their quads and committing their changes.

Conflicts are determined from which triples are live, and not from versions of triples.
So a triple that other writers deleted and inserted again meanwhile does not conflict,
since the changes of the update still apply in the same way.
Databases that keep versions of rows would make such an update fail.

### Locks

The lock of updates is the directory `LOCK`, which contains one file of the writer that holds it,
with its process id and host name.
A writer creates the directory with this file under a temporary name, and renames it to `LOCK`,
which fails if another writer holds the lock, so the lock never exists without the file of its holder.
The file has a random name, so a writer that releases or takes over a lock only removes the file that it found,
and never the file of a writer that acquired the lock since.

A lock is taken over if its holder is a process on the same host that no longer exists,
if its file is corrupt, which only happens after the machine crashes,
or if the directory is empty, which happens if a writer stops while releasing it.
Locks of processes on other hosts are not taken over, so a writer waits until `lockTimeout` for them, and then fails.
Locks rely on renames and hard links being atomic, which is only reliable on local file systems.

The lock of compaction, the file `COMPACTION`, works differently, see [merging in the background](#merging-in-the-background).

## Merging

Queries over many segments are slower, so updates merge segments afterwards, according to this policy:

- The largest segment is the one with the most live triples.
  The changes since it are the live triples of all other segments, and the deleted triples of the largest one.
- If the changes exceed `compactionRatio` of the live triples of the largest segment,
  or if there are more than `maxSegments` segments, all segments are merged into one.
- Otherwise, the other segments are grouped in tiers by size: segments with fewer than `minimumMergeSize` live
  triples are in the lowest tier, and each next tier holds segments that are `mergeFactor` times larger.
  Once a tier holds at least `mergeFactor` segments, they are merged into one.

So merges of tiers rewrite each triple a logarithmic number of times,
and merges of all segments rewrite the dataset once its changes reach `compactionRatio` of it.
A merge writes the live triples of its segments as a new segment,
and commits it instead of them, in the same way as updates commit.
Merges that would take more than `memoryLimit` of memory write their parts to temporary files in
`temporaryDirectory`, which is slower but bounded in memory.
`dataset.compact()` merges all segments into one.

### Merging in the background

Merging all segments takes time linear in the size of the dataset.
With `backgroundCompaction`, it runs in a worker thread, while queries and updates continue:

1. The writer reads the segments of the newest generation,
   and creates the file `COMPACTION` with its process id, host name, and the names of those segments.
   If another writer holds it, the merge is left to that writer.
   Other writers do not merge those segments meanwhile, and do not remove their files.
2. The worker merges the segments, and writes the merged segment and its index.
   The writer keeps the times at which these files and `COMPACTION` were modified recent meanwhile,
   so that other writers do not remove them as garbage, or take over the lock.
3. The writer commits the merged segment instead of the segments that it merged.
   Triples that updates deleted from those segments meanwhile are deleted from the merged segment
   by a deletion file, and segments that updates inserted meanwhile are kept.

The lock is taken over if its holder is a process on the same host that no longer exists,
or if it was not kept recent for `garbageDelay`.
If two writers take over the lock at the same time, both merge,
and the merge that commits last finds its segments gone, and is discarded.
A merge that is interrupted is lost, and is started again by a later update that requires it.

## Garbage collection

After writes, at most once per half of `garbageDelay`, a writer removes:

- manifests of generations older than the `keepGenerations` most recent ones,
- data files that none of those generations uses, and that no merge in the background reads or writes,
  if they were written in a generation that is not newer than the one that the writer loaded,
  since other writers may be writing files of newer generations,
- temporary files and directories of writers that stopped while writing them.

Files are only removed once they were last modified at least `garbageDelay` ago.
So a reader that is loading a generation keeps finding its files while it is one of the `keepGenerations`
most recent ones.
If files of it are removed while a reader loads it, the reader loads the newest generation instead.
Readers that have loaded a generation keep reading it, see [reading](#reading).

Files of updates that stopped or retried before they committed are never used by a generation,
so they are removed in the same way.
Merges that write their parts to temporary files leave a directory `hdt-js-*` in `temporaryDirectory` if they stop,
which can be removed while no merge runs.

## Limitations

- Graphs are ignored, so a dataset holds triples.
- The quads of an update are kept in memory, so that its changes can be determined again after a conflict.
- Deleting a quad looks it up in every segment, and inserting a quad checks every segment.
- `snapshot` updates can lead to write skew, see [isolation](#isolation).
- Locks are only reliable on local file systems, and are not taken over from processes on other hosts.
- A query through `HdtDatasetSource` can read different generations if other writers commit while it runs.
