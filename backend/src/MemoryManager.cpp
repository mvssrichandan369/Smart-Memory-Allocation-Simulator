// MemoryManager.cpp — the simulator. It combines the selected algorithm with
// the memory operations and records history + statistics after every action.
#include "MemoryManager.h"

#include <chrono>
#include <cstdio>
#include <regex>
#include <stdexcept>

namespace {
const int MIN_MEMORY = 64;
const int MAX_MEMORY = 1048576; // 1 GB expressed in KB

long long nowMs() {
    using namespace std::chrono;
    return duration_cast<milliseconds>(system_clock::now().time_since_epoch()).count();
}

std::string kb(int n) { return std::to_string(n) + " KB"; }

void validateTotalMemory(int total) {
    if (total < MIN_MEMORY || total > MAX_MEMORY)
        throw std::invalid_argument("Total memory must be between " + kb(MIN_MEMORY) + " and " + kb(MAX_MEMORY) + ".");
}

void validateProcessId(const std::string& id) {
    static const std::regex pattern("^[A-Za-z0-9_-]{1,12}$");
    if (!std::regex_match(id, pattern))
        throw std::invalid_argument("Process ID must be 1-12 characters: letters, digits, - or _.");
}

void validateSize(int size, int total) {
    if (size <= 0) throw std::invalid_argument("Requested memory must be a positive whole number of KB.");
    if (size > total) throw std::invalid_argument("Requested " + kb(size) + " exceeds total memory (" + kb(total) + ").");
}
} // namespace

MemoryManager::MemoryManager(int totalMemory, Algorithm algorithm) {
    initialize(totalMemory, algorithm);
}

// ---------------------------------------------------------------- helpers

void MemoryManager::log(const std::string& type, const std::string& status, const std::string& message,
                        const std::string& processId, std::optional<int> size) {
    HistoryEntry e;
    e.id = static_cast<int>(history_.size()) + 1;
    e.time = nowMs();
    e.type = type;
    e.status = status;
    e.processId = processId;
    e.size = size;
    e.message = message;
    history_.push_back(e);
}

void MemoryManager::sample(const std::string& label) {
    MemoryStatistics st = statistics();
    UsageSample s;
    s.step = static_cast<int>(samples_.size());
    s.label = label;
    s.utilization = st.utilization;
    s.fragmentation = st.externalFragmentation;
    s.free = st.freeMemory;
    s.largestFree = st.largestFreeBlock;
    samples_.push_back(s);
}

Process* MemoryManager::findProcessMutable(const std::string& id) {
    for (Process& p : processes_) if (p.id == id) return &p;
    return nullptr;
}

const Process* MemoryManager::findProcess(const std::string& id) const {
    for (const Process& p : processes_) if (p.id == id) return &p;
    return nullptr;
}

// Replace memory with one big free block and clear all counters.
void MemoryManager::freshMemory(int totalMemory, Algorithm algorithm) {
    validateTotalMemory(totalMemory);
    totalMemory_ = totalMemory;
    algorithm_ = algorithm;
    startAlgorithm_ = algorithm;
    blocks_ = { MemoryBlock{ "B1", 0, totalMemory, true, "" } };
    processes_.clear();
    samples_.clear();
    ops_.clear();
    lastResult_.reset();
    nextFitPointer_ = 0;
    success_ = failed_ = 0;
    seq_ = 2;
}

// ---------------------------------------------------------- configuration

void MemoryManager::initialize(int totalMemory, Algorithm algorithm) {
    freshMemory(totalMemory, algorithm);
    history_.clear();
    log("CONFIG", "info", "Initialized " + kb(totalMemory) + " as one free block - " + algorithmName(algorithm), "", totalMemory);
    sample("Init");
}

void MemoryManager::reset() {
    freshMemory(totalMemory_, algorithm_);
    log("RESET", "info", "Memory reset - all " + kb(totalMemory_) + " returned to one free block");
    sample("Init");
}

void MemoryManager::setAlgorithm(Algorithm algorithm) {
    if (algorithm == algorithm_) return;
    algorithm_ = algorithm;
    ops_.push_back(WorkloadOp::setAlgorithm(algorithm));
    log("CONFIG", "info", "Algorithm switched to " + algorithmName(algorithm));
}

// --------------------------------------------------------------- processes

void MemoryManager::createProcess(const std::string& processId, const std::string& name, int size) {
    validateProcessId(processId);
    validateSize(size, totalMemory_);

    // Duplicate active IDs are not allowed; a released ID may be reused.
    const Process* existing = findProcess(processId);
    if (existing && existing->status != ProcessStatus::Released)
        throw std::invalid_argument("Process " + processId + " already exists (" +
                                    processStatusToString(existing->status) + "). Use a different ID.");
    if (existing) removeProcess(processId);

    Process p;
    p.id = processId;
    p.name = name.empty() ? "Process " + processId : name;
    p.requested = size;
    processes_.push_back(p);
    log("CREATE", "info", "Created " + processId + " requesting " + kb(size), processId, size);
}

void MemoryManager::allocate(const std::string& processId) {
    Process* p = findProcessMutable(processId);
    if (!p) throw std::invalid_argument("Process " + processId + " does not exist.");
    if (p->status == ProcessStatus::Allocated) throw std::invalid_argument("Process " + processId + " is already allocated.");
    if (p->status == ProcessStatus::Released)
        throw std::invalid_argument("Process " + processId + " was released. Create it again to reallocate.");

    const int size = p->requested;
    const std::string algo = algorithmName(algorithm_);
    ops_.push_back(WorkloadOp::alloc(processId, size));

    // Step 1: MEMCHK (the trace records every block inspected, for the step-by-step view)
    const std::vector<ScanStep> checked = MemoryOps::memchkTrace(blocks_, size, algorithm_, nextFitPointer_);
    const int index = MemoryOps::memchk(blocks_, size, algorithm_, nextFitPointer_);
    const MemoryStatistics before = statistics();

    if (index < 0) {
        // Explain WHY it failed: not enough memory at all, or memory is fragmented.
        std::string reason = before.freeMemory >= size
            ? "External fragmentation: " + kb(before.freeMemory) + " free in total, but largest block is " + kb(before.largestFreeBlock)
            : "Insufficient memory: only " + kb(before.freeMemory) + " free";
        log("MEMCHK", "failure", algo + ": no free block >= " + kb(size), processId, size);
        p->status = ProcessStatus::Failed;
        failed_++;
        log("FAIL", "failure", "Allocation of " + kb(size) + " for " + processId + " failed - " + reason, processId, size);

        AllocationResult r;
        r.success = false; r.processId = processId; r.size = size; r.algorithm = algorithm_;
        r.remainingFree = before.freeMemory; r.message = reason; r.checked = checked;
        lastResult_ = r;
        sample(processId + "x");
        return;
    }

    const MemoryBlock target = blocks_[index];
    log("MEMCHK", "success", algo + ": selected block @" + std::to_string(target.start) + " KB (" + kb(target.size) + ")", processId, size);

    // Step 2: MEMSPLIT (only when the block is bigger than needed)
    const bool split = MemoryOps::memsplit(blocks_, index, size, "B" + std::to_string(seq_++));
    if (split)
        log("MEMSPLIT", "info", "Split " + kb(target.size) + " block into " + kb(size) + " + " + kb(target.size - size) + " free", processId, size);

    // Step 3: MEMALLOC
    MemoryOps::memalloc(blocks_, index, processId);
    const MemoryBlock& placed = blocks_[index];
    p->status = ProcessStatus::Allocated;
    p->allocated = size;
    p->start = placed.start;
    nextFitPointer_ = placed.end();
    success_++;
    log("MEMALLOC", "success", "Allocated " + kb(size) + " to " + processId + " at " +
        std::to_string(placed.start) + "-" + std::to_string(placed.end()) + " KB", processId, size);

    AllocationResult r;
    r.success = true; r.processId = processId; r.size = size; r.algorithm = algorithm_;
    r.blockId = placed.id; r.start = placed.start; r.end = placed.end(); r.split = split;
    r.remainingFree = statistics().freeMemory;
    r.checked = checked;
    r.message = "Placed in block " + placed.id + " using " + algo + (split ? " (block split)" : " (exact fit)");
    lastResult_ = r;
    sample(processId + "+");
}

void MemoryManager::requestAllocation(const std::string& processId, const std::string& name, int size) {
    createProcess(processId, name, size);
    allocate(processId);
}

void MemoryManager::deallocate(const std::string& processId) {
    Process* p = findProcessMutable(processId);
    if (!p || p->status != ProcessStatus::Allocated)
        throw std::invalid_argument("Process " + processId + " is not currently allocated.");

    const int start = p->start.value_or(0);
    const int size = MemoryOps::memfree(blocks_, processId);       // MEMFREE
    log("MEMFREE", "success", "Released " + kb(size) + " at " + std::to_string(start) + "-" +
        std::to_string(start + size) + " KB", processId, size);

    const int merges = MemoryOps::memmerge(blocks_);              // MEMMERGE
    if (merges > 0)
        log("MEMMERGE", "info", "Merged " + std::to_string(merges + 1) + " adjacent free blocks into one", processId);

    p->status = ProcessStatus::Released;
    p->allocated = 0;
    p->start.reset();
    ops_.push_back(WorkloadOp::release(processId));
    lastResult_.reset();
    sample(processId + "-");
}

void MemoryManager::removeProcess(const std::string& processId) {
    const Process* p = findProcess(processId);
    if (!p) throw std::invalid_argument("Process " + processId + " does not exist.");
    if (p->status == ProcessStatus::Allocated) throw std::invalid_argument("Deallocate " + processId + " before removing it.");
    for (auto it = processes_.begin(); it != processes_.end(); ++it) {
        if (it->id == processId) { processes_.erase(it); break; }
    }
}

void MemoryManager::compact() {
    const MemoryStatistics before = statistics();
    const int moved = MemoryOps::memcompact(blocks_, totalMemory_, "B" + std::to_string(seq_++));
    int freeStart = 0;
    for (const MemoryBlock& b : blocks_) {
        if (b.free) continue;
        freeStart = b.end();
        if (Process* p = findProcessMutable(b.processId)) p->start = b.start;
    }
    nextFitPointer_ = freeStart;
    ops_.push_back(WorkloadOp::compact());
    lastResult_.reset();
    const MemoryStatistics after = statistics();
    char buf[64];
    std::snprintf(buf, sizeof(buf), "%.1f%% -> %.1f%%", before.externalFragmentation, after.externalFragmentation);
    log("MEMCOMPACT", "info", moved == 0
        ? std::string("Memory already compact - nothing moved")
        : "Compacted: moved " + std::to_string(moved) + " block(s); free memory is now one " + kb(after.largestFreeBlock) +
          " block (ext. fragmentation " + buf + ")");
    sample("Compact");
}

// ----------------------------------------------------------------- workload

void MemoryManager::runWorkload(int totalMemory, Algorithm algorithm, const std::vector<WorkloadOp>& ops) {
    initialize(totalMemory, algorithm);
    for (const WorkloadOp& op : ops) {
        try {
            const Process* existing = findProcess(op.processId);
            switch (op.type) {
                case OpType::SetAlgorithm: setAlgorithm(op.algorithm); break;
                case OpType::Compact: compact(); break;
                case OpType::Alloc:
                    if (existing && existing->status == ProcessStatus::Failed) allocate(op.processId);
                    else requestAllocation(op.processId, "", op.size);
                    break;
                case OpType::Free:
                    if (existing && existing->status == ProcessStatus::Allocated) deallocate(op.processId);
                    break;
            }
        } catch (const std::invalid_argument&) {
            // invalid step in the workload: skip it
        }
    }
}

MemoryStatistics MemoryManager::statistics() const {
    int active = 0;
    for (const Process& p : processes_) if (p.status == ProcessStatus::Allocated) active++;
    return computeStatistics(blocks_, totalMemory_, success_, failed_, active);
}
