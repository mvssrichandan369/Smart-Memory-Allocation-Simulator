// MemoryBlock.h
// ----------------------------------------------------------------------------
// Basic data types shared by the whole C++ engine:
//   - Algorithm        : which placement strategy is active
//   - MemoryBlock      : one contiguous region of memory (free or allocated)
//   - Process          : a program that requests memory
//   - HistoryEntry     : one line in the operation log
//   - AllocationResult : outcome of the latest allocation attempt
//   - UsageSample      : a statistics snapshot used for "over time" charts
//   - WorkloadOp       : one step of a replayable request sequence
// All sizes and addresses are measured in KB.
// ----------------------------------------------------------------------------
#pragma once

#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

// The four contiguous memory allocation algorithms.
enum class Algorithm { FirstFit, BestFit, NextFit, WorstFit };

// Convert between the enum and the text used by the REST API ("first-fit", ...).
inline std::string algorithmToString(Algorithm a) {
    switch (a) {
        case Algorithm::FirstFit: return "first-fit";
        case Algorithm::BestFit:  return "best-fit";
        case Algorithm::NextFit:  return "next-fit";
        case Algorithm::WorstFit: return "worst-fit";
    }
    return "first-fit";
}

inline Algorithm algorithmFromString(const std::string& s) {
    if (s == "first-fit") return Algorithm::FirstFit;
    if (s == "best-fit")  return Algorithm::BestFit;
    if (s == "next-fit")  return Algorithm::NextFit;
    if (s == "worst-fit") return Algorithm::WorstFit;
    throw std::invalid_argument("Unknown algorithm: " + s);
}

inline std::string algorithmName(Algorithm a) {
    switch (a) {
        case Algorithm::FirstFit: return "First Fit";
        case Algorithm::BestFit:  return "Best Fit";
        case Algorithm::NextFit:  return "Next Fit";
        case Algorithm::WorstFit: return "Worst Fit";
    }
    return "First Fit";
}

// One contiguous region of memory.
struct MemoryBlock {
    std::string id;          // e.g. "B1"
    int start = 0;           // starting address (KB)
    int size = 0;            // size (KB); end address = start + size
    bool free = true;        // true = free, false = allocated
    std::string processId;   // owner when allocated, empty when free

    int end() const { return start + size; }
};

enum class ProcessStatus { Waiting, Allocated, Failed, Released };

inline std::string processStatusToString(ProcessStatus s) {
    switch (s) {
        case ProcessStatus::Waiting:   return "waiting";
        case ProcessStatus::Allocated: return "allocated";
        case ProcessStatus::Failed:    return "failed";
        case ProcessStatus::Released:  return "released";
    }
    return "waiting";
}

struct Process {
    std::string id;
    std::string name;
    int requested = 0;            // KB asked for
    int allocated = 0;            // KB currently held (0 when not in memory)
    std::optional<int> start;     // start address when allocated
    ProcessStatus status = ProcessStatus::Waiting;
};

struct HistoryEntry {
    int id = 0;
    long long time = 0;           // milliseconds since Unix epoch
    std::string type;             // CREATE, MEMCHK, MEMALLOC, MEMSPLIT, MEMFREE, MEMMERGE, MEMCOMPACT, FAIL, RESET, CONFIG
    std::string status;           // success, failure, info
    std::string processId;        // may be empty
    std::optional<int> size;
    std::string message;
};

// One block inspected by MEMCHK (used by the step-by-step view).
struct ScanStep {
    std::string blockId;
    int start = 0;
    int size = 0;
    bool free = false;
    bool fits = false;
    bool chosen = false;
};

struct AllocationResult {
    bool success = false;
    std::string processId;
    int size = 0;
    Algorithm algorithm = Algorithm::FirstFit;
    std::string blockId;          // empty on failure
    int start = 0;
    int end = 0;
    bool split = false;
    int remainingFree = 0;
    std::string message;
    std::vector<ScanStep> checked;   // blocks inspected, in search order
};

struct UsageSample {
    int step = 0;
    std::string label;
    double utilization = 0;
    double fragmentation = 0;
    int free = 0;
    int largestFree = 0;
};

// One replayable step. A session = (totalMemory, startAlgorithm, ops).
enum class OpType { Alloc, Free, SetAlgorithm, Compact };

struct WorkloadOp {
    OpType type = OpType::Alloc;
    std::string processId;        // Alloc / Free
    int size = 0;                 // Alloc
    Algorithm algorithm = Algorithm::FirstFit; // SetAlgorithm

    static WorkloadOp alloc(const std::string& id, int size) { WorkloadOp o; o.type = OpType::Alloc; o.processId = id; o.size = size; return o; }
    static WorkloadOp release(const std::string& id) { WorkloadOp o; o.type = OpType::Free; o.processId = id; return o; }
    static WorkloadOp setAlgorithm(Algorithm a) { WorkloadOp o; o.type = OpType::SetAlgorithm; o.algorithm = a; return o; }
    static WorkloadOp compact() { WorkloadOp o; o.type = OpType::Compact; return o; }
};
