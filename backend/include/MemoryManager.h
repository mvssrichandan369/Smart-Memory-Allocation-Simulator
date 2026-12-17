// MemoryManager.h
// ----------------------------------------------------------------------------
// Two parts:
//  1. MemoryOps  – the five low-level memory operations (MemoryOperations.cpp)
//  2. MemoryManager – the simulator: keeps blocks, processes, history and
//     statistics and uses MemoryOps + the selected algorithm (MemoryManager.cpp)
// Invalid requests throw std::invalid_argument with a readable message.
// ----------------------------------------------------------------------------
#pragma once

#include <optional>
#include <string>
#include <vector>
#include "MemoryBlock.h"
#include "Statistics.h"

namespace MemoryOps {
    // MEMCHK: index of a suitable free block for the algorithm, or -1.
    int memchk(const std::vector<MemoryBlock>& blocks, int size, Algorithm algorithm, int pointer);

    // MEMSPLIT: if block[index] is larger than `size`, split it into an exact
    // `size` part followed by a free remainder with id `remainderId`.
    // Returns true when a split happened (false = exact fit).
    bool memsplit(std::vector<MemoryBlock>& blocks, int index, int size, const std::string& remainderId);

    // MEMALLOC: mark block[index] as owned by `processId`.
    void memalloc(std::vector<MemoryBlock>& blocks, int index, const std::string& processId);

    // MEMFREE: release every block owned by `processId`. Returns KB freed.
    int memfree(std::vector<MemoryBlock>& blocks, const std::string& processId);

    // MEMMERGE: coalesce neighbouring free blocks. Returns the number of merges.
    int memmerge(std::vector<MemoryBlock>& blocks);

    // Blocks MEMCHK inspects, in order. First/Next Fit stop at the first fit;
    // Best/Worst Fit look at every block.
    std::vector<ScanStep> memchkTrace(const std::vector<MemoryBlock>& blocks, int size, Algorithm algorithm, int pointer);

    // MEMCOMPACT: slide allocated blocks to address 0 (same order); all free
    // memory becomes one block at the end with id `freeId`. Returns blocks moved.
    int memcompact(std::vector<MemoryBlock>& blocks, int totalMemory, const std::string& freeId);
}

class MemoryManager {
public:
    MemoryManager(int totalMemory = 1024, Algorithm algorithm = Algorithm::FirstFit);

    // Configuration
    void initialize(int totalMemory, Algorithm algorithm);   // fresh memory, empty history
    void reset();                                             // fresh memory, history kept
    void setAlgorithm(Algorithm algorithm);

    // Processes and allocation
    void createProcess(const std::string& processId, const std::string& name, int size);
    void allocate(const std::string& processId);              // allocate an existing waiting/failed process
    void requestAllocation(const std::string& processId, const std::string& name, int size); // create + allocate
    void deallocate(const std::string& processId);
    void removeProcess(const std::string& processId);
    void compact();                                           // MEMCOMPACT

    // Replay a request sequence on fresh memory (invalid steps are skipped).
    void runWorkload(int totalMemory, Algorithm algorithm, const std::vector<WorkloadOp>& ops);

    MemoryStatistics statistics() const;

    // Read-only state (used by main.cpp to build JSON and by tests)
    int totalMemory() const { return totalMemory_; }
    Algorithm algorithm() const { return algorithm_; }
    Algorithm startAlgorithm() const { return startAlgorithm_; }
    int nextFitPointer() const { return nextFitPointer_; }
    int seq() const { return seq_; }
    int successCount() const { return success_; }
    int failedCount() const { return failed_; }
    const std::vector<MemoryBlock>& blocks() const { return blocks_; }
    const std::vector<Process>& processes() const { return processes_; }
    const std::vector<HistoryEntry>& history() const { return history_; }
    const std::vector<UsageSample>& samples() const { return samples_; }
    const std::vector<WorkloadOp>& ops() const { return ops_; }
    const std::optional<AllocationResult>& lastResult() const { return lastResult_; }
    const Process* findProcess(const std::string& id) const;

private:
    int totalMemory_ = 0;
    Algorithm algorithm_ = Algorithm::FirstFit;
    Algorithm startAlgorithm_ = Algorithm::FirstFit;
    std::vector<MemoryBlock> blocks_;
    std::vector<Process> processes_;
    std::vector<HistoryEntry> history_;
    std::vector<UsageSample> samples_;
    std::vector<WorkloadOp> ops_;
    std::optional<AllocationResult> lastResult_;
    int nextFitPointer_ = 0;
    int success_ = 0;
    int failed_ = 0;
    int seq_ = 2;   // next block id number (B1 is the initial block)

    Process* findProcessMutable(const std::string& id);
    void log(const std::string& type, const std::string& status, const std::string& message,
             const std::string& processId = "", std::optional<int> size = std::nullopt);
    void sample(const std::string& label);
    void freshMemory(int totalMemory, Algorithm algorithm);
};
