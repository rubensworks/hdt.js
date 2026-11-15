// Read-only memory mappings of files as ArrayBuffers, for hdt-js.
// This uses the V8 API instead of Node-API, of which external ArrayBuffers count as allocated memory,
// so that mapping a file of more than 64 MiB made V8 collect all garbage, which takes long for large heaps.
#include <node.h>
#include <v8.h>

#include <cerrno>
#include <cstdint>
#include <cstring>
#include <string>
#include <unordered_set>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

#ifndef MAP_ANONYMOUS
#define MAP_ANONYMOUS MAP_ANON
#endif

namespace {

struct Mapping;

// The mappings of a Node.js environment, such as of a worker thread, that are not released yet
struct Mappings {
  std::unordered_set<Mapping *> live;
};

struct Mapping {
  void *base;
  size_t length;
  v8::Global<v8::ArrayBuffer> buffer;
  Mappings *owner;
};

void Release(Mapping *mapping) {
  mapping->buffer.Reset();
  munmap(mapping->base, mapping->length);
  delete mapping;
}

// The mapping is released once its ArrayBuffer is garbage collected, and thereby all views of it
void Unmap(const v8::WeakCallbackInfo<Mapping> &info) {
  Mapping *mapping = info.GetParameter();
  mapping->owner->live.erase(mapping);
  Release(mapping);
}

// Weak callbacks do not run when an environment stops, such as when a worker is terminated,
// so its remaining mappings are released then, once no JavaScript can use them anymore
void Cleanup(void *data) {
  Mappings *mappings = static_cast<Mappings *>(data);
  for (Mapping *mapping : mappings->live) {
    Release(mapping);
  }
  delete mappings;
}

void Throw(v8::Isolate *isolate, const std::string &message, bool type = false) {
  v8::Local<v8::String> text = v8::String::NewFromUtf8(isolate, message.c_str()).ToLocalChecked();
  isolate->ThrowException(type ? v8::Exception::TypeError(text) : v8::Exception::Error(text));
}

void ThrowErrno(v8::Isolate *isolate, const char *what, int error) {
  Throw(isolate, std::string(what) + ": " + strerror(error));
}

bool GetSize(v8::Local<v8::Value> value, size_t *result) {
  if (!value->IsNumber()) {
    return false;
  }
  double number = value.As<v8::Number>()->Value();
  if (!(number >= 0) || number > 9007199254740991.0 || number != static_cast<double>(static_cast<uint64_t>(number)) ||
      static_cast<uint64_t>(number) > SIZE_MAX) {
    return false;
  }
  *result = static_cast<size_t>(number);
  return true;
}

// map(descriptor, padding): an ArrayBuffer of the file, followed by `padding` zero bytes, which are not file pages,
// so that reading them can not fault.
void Map(const v8::FunctionCallbackInfo<v8::Value> &args) {
  v8::Isolate *isolate = args.GetIsolate();
  size_t padding;
  if (args.Length() < 2 || !args[0]->IsInt32() || !GetSize(args[1], &padding)) {
    Throw(isolate, "Expected a file descriptor and a padding", true);
    return;
  }
#ifdef V8_ENABLE_SANDBOX
  // ArrayBuffers can not be outside of the sandbox
  Throw(isolate, "Memory-mapping is not supported with the V8 sandbox");
#else
  int descriptor = args[0].As<v8::Int32>()->Value();
  struct stat status;
  if (fstat(descriptor, &status) != 0) {
    ThrowErrno(isolate, "fstat", errno);
    return;
  }
  if (status.st_size < 0 || static_cast<uint64_t>(status.st_size) > SIZE_MAX - padding - 65536) {
    Throw(isolate, "The file is too large to map");
    return;
  }
  size_t size = static_cast<size_t>(status.st_size);
  size_t page = static_cast<size_t>(sysconf(_SC_PAGESIZE));
  size_t length = ((size + padding + page - 1) / page) * page;
  if (length == 0) {
    length = page;
  }
  // Reserve zeroed memory, of which the start is replaced by the file
  void *base = mmap(nullptr, length, PROT_READ, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
  if (base == MAP_FAILED) {
    ThrowErrno(isolate, "mmap", errno);
    return;
  }
  if (size > 0 && mmap(base, size, PROT_READ, MAP_SHARED | MAP_FIXED, descriptor, 0) == MAP_FAILED) {
    int error = errno;
    munmap(base, length);
    ThrowErrno(isolate, "mmap", error);
    return;
  }
  // The memory is released via the weak handle, and the empty deleter keeps V8 from accounting it as allocated
  std::shared_ptr<v8::BackingStore> store =
      v8::ArrayBuffer::NewBackingStore(base, size + padding, v8::BackingStore::EmptyDeleter, nullptr);
  v8::Local<v8::ArrayBuffer> buffer = v8::ArrayBuffer::New(isolate, store);
  // Detaching, such as by transferring it to a worker, would let the mapping be released while in use
  buffer->SetDetachKey(v8::Object::New(isolate));
  Mappings *mappings = static_cast<Mappings *>(args.Data().As<v8::External>()->Value());
  Mapping *mapping = new Mapping{ base, length, v8::Global<v8::ArrayBuffer>(isolate, buffer), mappings };
  mappings->live.insert(mapping);
  mapping->buffer.SetWeak(mapping, Unmap, v8::WeakCallbackType::kParameter);
  args.GetReturnValue().Set(buffer);
#endif
}

// advise(buffer, offset, length, advice): 'random' if the range will be read at random, without read-ahead,
// or 'load' to read the range into memory now.
void Advise(const v8::FunctionCallbackInfo<v8::Value> &args) {
  v8::Isolate *isolate = args.GetIsolate();
  size_t offset;
  size_t length;
  if (args.Length() < 4 || !args[0]->IsArrayBuffer() || !GetSize(args[1], &offset) || !GetSize(args[2], &length) ||
      !args[3]->IsString()) {
    Throw(isolate, "Expected an ArrayBuffer, an offset, a length and an advice", true);
    return;
  }
  v8::Local<v8::ArrayBuffer> buffer = args[0].As<v8::ArrayBuffer>();
  size_t byte_length = buffer->ByteLength();
  if (offset > byte_length || length > byte_length - offset) {
    isolate->ThrowException(v8::Exception::RangeError(
        v8::String::NewFromUtf8Literal(isolate, "The range is outside of the buffer")));
    return;
  }
  v8::String::Utf8Value advice(isolate, args[3]);
  bool load = strcmp(*advice, "load") == 0;
  if (!load && strcmp(*advice, "random") != 0) {
    Throw(isolate, "The advice must be 'random' or 'load'", true);
    return;
  }
  if (length == 0) {
    return;
  }
  uintptr_t page = static_cast<uintptr_t>(sysconf(_SC_PAGESIZE));
  uintptr_t data = reinterpret_cast<uintptr_t>(buffer->Data());
  uintptr_t start = (data + offset) & ~(page - 1);
  uintptr_t end = data + offset + length;
  // Advice is only a hint, so failures are ignored
  madvise(reinterpret_cast<void *>(start), end - start, load ? MADV_WILLNEED : MADV_RANDOM);
  if (load) {
    unsigned char sum = 0;
    for (uintptr_t position = start; position < end; position += page) {
      sum += *reinterpret_cast<volatile unsigned char *>(position);
    }
    (void) sum;
  }
}

}  // namespace

NODE_MODULE_INIT() {
  v8::Isolate *isolate = context->GetIsolate();
  Mappings *mappings = new Mappings();
  node::AddEnvironmentCleanupHook(isolate, Cleanup, mappings);
  v8::Local<v8::Function> map =
      v8::FunctionTemplate::New(isolate, Map, v8::External::New(isolate, mappings))->GetFunction(context).ToLocalChecked();
  exports->Set(context, v8::String::NewFromUtf8Literal(isolate, "map"), map).Check();
  NODE_SET_METHOD(exports, "advise", Advise);
}
