// main.cpp — REST API server for the memory allocation engine.
// ----------------------------------------------------------------------------
// Uses two single-header libraries stored in backend/third_party:
//   cpp-httplib (HTTP server) and nlohmann/json (JSON).
// Every endpoint returns the full memory state as JSON (same shape as
// frontend/src/types/memory.ts). Errors return HTTP 400 with a text message.
//
//   POST   /api/memory/init            { totalMemory, algorithm }
//   GET    /api/memory/state
//   PUT    /api/memory/algorithm       { algorithm }
//   POST   /api/processes              { processId, name?, size }   (create only)
//   POST   /api/processes/:id/allocate
//   DELETE /api/processes/:id
//   POST   /api/memory/allocate        { processId, name?, size }   (create + allocate)
//   POST   /api/memory/deallocate      { processId }
//   POST   /api/memory/reset
//   POST   /api/memory/workload        { totalMemory, algorithm, ops }
//   GET    /api/memory/statistics
//   POST   /api/memory/compare         { totalMemory, ops }
//   POST   /api/memory/compact
//   POST   /api/memory/simulate        { totalMemory, algorithm, ops }  (does NOT change the live session)
//   POST   /api/buddy/init             { totalMemory, minBlock }
//   GET    /api/buddy/state
//   POST   /api/buddy/allocate         { processId, size }
//   POST   /api/buddy/free             { processId }
//
// Usage: ./memory_server [port]   (default port 8081)
// ----------------------------------------------------------------------------
#include <cstdlib>
#include <iostream>
#include <mutex>
#include <string>

#include "../third_party/httplib.h"
#include "../third_party/json.hpp"
#include "BuddyAllocator.h"
#include "MemoryManager.h"

using json = nlohmann::json;

// ------------------------------------------------------------ to JSON

json toJson(const MemoryStatistics& s) {
    return {
        {"totalMemory", s.totalMemory}, {"allocatedMemory", s.allocatedMemory}, {"freeMemory", s.freeMemory},
        {"utilization", s.utilization}, {"freeBlockCount", s.freeBlockCount}, {"allocatedBlockCount", s.allocatedBlockCount},
        {"largestFreeBlock", s.largestFreeBlock}, {"externalFragmentation", s.externalFragmentation},
        {"activeProcesses", s.activeProcesses}, {"totalRequests", s.totalRequests},
        {"successfulAllocations", s.successfulAllocations}, {"failedAllocations", s.failedAllocations},
        {"successRate", s.successRate}, {"failureRate", s.failureRate},
    };
}

json toJson(const std::vector<MemoryBlock>& blocks) {
    json arr = json::array();
    for (const MemoryBlock& b : blocks) {
        json j = {{"id", b.id}, {"start", b.start}, {"size", b.size}, {"status", b.free ? "free" : "allocated"}};
        if (!b.free) j["processId"] = b.processId;
        arr.push_back(j);
    }
    return arr;
}

json toJson(const MemoryManager& m) {
    json processes = json::array();
    for (const Process& p : m.processes()) {
        processes.push_back({
            {"id", p.id}, {"name", p.name}, {"requested", p.requested}, {"allocated", p.allocated},
            {"start", p.start ? json(*p.start) : json(nullptr)}, {"status", processStatusToString(p.status)},
        });
    }
    json history = json::array();
    for (const HistoryEntry& h : m.history()) {
        json j = {{"id", h.id}, {"time", h.time}, {"type", h.type}, {"status", h.status}, {"message", h.message}};
        if (!h.processId.empty()) j["processId"] = h.processId;
        if (h.size) j["size"] = *h.size;
        history.push_back(j);
    }
    json samples = json::array();
    for (const UsageSample& s : m.samples()) {
        samples.push_back({{"step", s.step}, {"label", s.label}, {"utilization", s.utilization},
                           {"fragmentation", s.fragmentation}, {"free", s.free}, {"largestFree", s.largestFree}});
    }
    json ops = json::array();
    for (const WorkloadOp& o : m.ops()) {
        switch (o.type) {
            case OpType::Alloc: ops.push_back({{"type", "alloc"}, {"processId", o.processId}, {"size", o.size}}); break;
            case OpType::Free: ops.push_back({{"type", "free"}, {"processId", o.processId}}); break;
            case OpType::SetAlgorithm: ops.push_back({{"type", "algorithm"}, {"algorithm", algorithmToString(o.algorithm)}}); break;
            case OpType::Compact: ops.push_back({{"type", "compact"}}); break;
        }
    }
    json last = nullptr;
    if (m.lastResult()) {
        const AllocationResult& r = *m.lastResult();
        last = {{"success", r.success}, {"processId", r.processId}, {"size", r.size},
                {"algorithm", algorithmToString(r.algorithm)}, {"split", r.split},
                {"remainingFree", r.remainingFree}, {"message", r.message}};
        json checked = json::array();
        for (const ScanStep& st : r.checked)
            checked.push_back({{"blockId", st.blockId}, {"start", st.start}, {"size", st.size},
                               {"free", st.free}, {"fits", st.fits}, {"chosen", st.chosen}});
        last["checked"] = checked;
        if (r.success) { last["blockId"] = r.blockId; last["start"] = r.start; last["end"] = r.end; }
    }
    return {
        {"totalMemory", m.totalMemory()}, {"algorithm", algorithmToString(m.algorithm())},
        {"startAlgorithm", algorithmToString(m.startAlgorithm())},
        {"blocks", toJson(m.blocks())}, {"processes", processes}, {"nextFitPointer", m.nextFitPointer()},
        {"history", history}, {"requests", {{"success", m.successCount()}, {"failed", m.failedCount()}}},
        {"samples", samples}, {"lastResult", last}, {"ops", ops}, {"seq", m.seq()},
        {"statistics", toJson(m.statistics())},
    };
}

// ------------------------------------------------------------ from JSON

std::vector<WorkloadOp> opsFromJson(const json& arr) {
    std::vector<WorkloadOp> ops;
    for (const json& o : arr) {
        const std::string type = o.at("type").get<std::string>();
        if (type == "alloc") ops.push_back(WorkloadOp::alloc(o.at("processId").get<std::string>(), o.at("size").get<int>()));
        else if (type == "free") ops.push_back(WorkloadOp::release(o.at("processId").get<std::string>()));
        else if (type == "algorithm") ops.push_back(WorkloadOp::setAlgorithm(algorithmFromString(o.at("algorithm").get<std::string>())));
        else if (type == "compact") ops.push_back(WorkloadOp::compact());
        else throw std::invalid_argument("Unknown workload step: " + type);
    }
    return ops;
}

json toJson(const BuddyAllocator& b) {
    json blocks = json::array();
    for (const BuddyBlock& x : b.blocks()) {
        json j = {{"start", x.start}, {"size", x.size}, {"free", x.free}};
        if (!x.free) { j["processId"] = x.processId; j["requested"] = x.requested; }
        blocks.push_back(j);
    }
    json history = json::array();
    for (const HistoryEntry& h : b.history()) {
        json j = {{"id", h.id}, {"time", h.time}, {"type", h.type}, {"status", h.status}, {"message", h.message}};
        if (!h.processId.empty()) j["processId"] = h.processId;
        if (h.size) j["size"] = *h.size;
        history.push_back(j);
    }
    const BuddyStatistics s = b.statistics();
    return {
        {"totalMemory", b.totalMemory()}, {"minBlock", b.minBlock()}, {"blocks", blocks}, {"history", history},
        {"requests", {{"success", b.successCount()}, {"failed", b.failedCount()}}},
        {"statistics", {
            {"totalMemory", s.totalMemory}, {"allocatedMemory", s.allocatedMemory}, {"requestedMemory", s.requestedMemory},
            {"internalFragmentation", s.internalFragmentation}, {"internalFragmentationPct", s.internalFragmentationPct},
            {"freeMemory", s.freeMemory}, {"largestFreeBlock", s.largestFreeBlock},
            {"externalFragmentation", s.externalFragmentation}, {"utilization", s.utilization},
        }},
    };
}

// ------------------------------------------------------------ server

int main(int argc, char** argv) {
    const int port = argc > 1 ? std::atoi(argv[1]) : 8081;

    MemoryManager manager(1024, Algorithm::FirstFit);
    BuddyAllocator buddy(1024, 16);
    std::mutex lock; // one request at a time changes the simulator
    httplib::Server server;

    // Allow the Vite dev server (another port) to call this API.
    server.set_default_headers({
        {"Access-Control-Allow-Origin", "*"},
        {"Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS"},
        {"Access-Control-Allow-Headers", "Content-Type"},
    });
    server.Options(R"(.*)", [](const httplib::Request&, httplib::Response& res) { res.status = 204; });

    // Wrap a handler: lock, run, send state JSON or a 400 error.
    auto handle = [&](auto action) {
        return [&, action](const httplib::Request& req, httplib::Response& res) {
            std::lock_guard<std::mutex> guard(lock);
            try {
                json body = req.body.empty() ? json::object() : json::parse(req.body);
                json out = action(req, body);
                res.set_content(out.dump(), "application/json");
            } catch (const std::exception& e) {
                res.status = 400;
                res.set_content(e.what(), "text/plain");
            }
        };
    };

    server.Post("/api/memory/init", handle([&](const httplib::Request&, const json& b) {
        manager.initialize(b.at("totalMemory").get<int>(), algorithmFromString(b.at("algorithm").get<std::string>()));
        return toJson(manager);
    }));
    server.Get("/api/memory/state", handle([&](const httplib::Request&, const json&) { return toJson(manager); }));
    server.Put("/api/memory/algorithm", handle([&](const httplib::Request&, const json& b) {
        manager.setAlgorithm(algorithmFromString(b.at("algorithm").get<std::string>()));
        return toJson(manager);
    }));
    server.Post("/api/processes", handle([&](const httplib::Request&, const json& b) {
        manager.createProcess(b.at("processId").get<std::string>(), b.value("name", ""), b.at("size").get<int>());
        return toJson(manager);
    }));
    server.Post(R"(/api/processes/([^/]+)/allocate)", handle([&](const httplib::Request& r, const json&) {
        manager.allocate(r.matches[1].str());
        return toJson(manager);
    }));
    server.Delete(R"(/api/processes/([^/]+))", handle([&](const httplib::Request& r, const json&) {
        manager.removeProcess(r.matches[1].str());
        return toJson(manager);
    }));
    server.Post("/api/memory/allocate", handle([&](const httplib::Request&, const json& b) {
        manager.requestAllocation(b.at("processId").get<std::string>(), b.value("name", ""), b.at("size").get<int>());
        return toJson(manager);
    }));
    server.Post("/api/memory/deallocate", handle([&](const httplib::Request&, const json& b) {
        manager.deallocate(b.at("processId").get<std::string>());
        return toJson(manager);
    }));
    server.Post("/api/memory/reset", handle([&](const httplib::Request&, const json&) {
        manager.reset();
        return toJson(manager);
    }));
    server.Post("/api/memory/workload", handle([&](const httplib::Request&, const json& b) {
        manager.runWorkload(b.at("totalMemory").get<int>(), algorithmFromString(b.at("algorithm").get<std::string>()),
                            opsFromJson(b.at("ops")));
        return toJson(manager);
    }));
    server.Get("/api/memory/statistics", handle([&](const httplib::Request&, const json&) {
        return toJson(manager.statistics());
    }));
    // Compare uses separate managers so the live simulation is untouched.
    server.Post("/api/memory/compare", handle([&](const httplib::Request&, const json& b) {
        const int total = b.at("totalMemory").get<int>();
        // Algorithm switches are dropped so every run uses only its own algorithm on identical requests.
        std::vector<WorkloadOp> ops;
        for (const WorkloadOp& op : opsFromJson(b.at("ops")))
            if (op.type != OpType::SetAlgorithm) ops.push_back(op);
        json results = json::array();
        for (Algorithm a : {Algorithm::FirstFit, Algorithm::BestFit, Algorithm::NextFit, Algorithm::WorstFit}) {
            MemoryManager trial(total, a);
            trial.runWorkload(total, a, ops);
            results.push_back({{"algorithm", algorithmToString(a)}, {"statistics", toJson(trial.statistics())},
                               {"blocks", toJson(trial.blocks())}});
        }
        return results;
    }));

    server.Post("/api/memory/compact", handle([&](const httplib::Request&, const json&) {
        manager.compact();
        return toJson(manager);
    }));
    server.Post("/api/memory/simulate", handle([&](const httplib::Request&, const json& b) {
        MemoryManager trial;  // separate instance: the live session is untouched
        trial.runWorkload(b.at("totalMemory").get<int>(), algorithmFromString(b.at("algorithm").get<std::string>()),
                          opsFromJson(b.at("ops")));
        return toJson(trial);
    }));
    server.Post("/api/buddy/init", handle([&](const httplib::Request&, const json& b) {
        buddy.initialize(b.at("totalMemory").get<int>(), b.at("minBlock").get<int>());
        return toJson(buddy);
    }));
    server.Get("/api/buddy/state", handle([&](const httplib::Request&, const json&) { return toJson(buddy); }));
    server.Post("/api/buddy/allocate", handle([&](const httplib::Request&, const json& b) {
        buddy.allocate(b.at("processId").get<std::string>(), b.at("size").get<int>());
        return toJson(buddy);
    }));
    server.Post("/api/buddy/free", handle([&](const httplib::Request&, const json& b) {
        buddy.release(b.at("processId").get<std::string>());
        return toJson(buddy);
    }));

    // httplib sets SO_REUSEPORT, so a second instance would silently SHARE the
    // port and the kernel would split requests between two divergent
    // simulators. Probe the port first and refuse to start if one is running.
    {
        httplib::Client probe("127.0.0.1", port);
        probe.set_connection_timeout(1, 0);
        if (auto r = probe.Get("/api/memory/state")) {
            std::cerr << "ERROR: port " << port << " already runs a memory_server. "
                      << "Stop it first (or pass a different port number)." << std::endl;
            return 1;
        }
    }

    std::cout << "Memory allocation engine listening on http://localhost:" << port << "/api" << std::endl;
    if (!server.listen("0.0.0.0", port)) {
        std::cerr << "ERROR: could not bind port " << port << std::endl;
        return 1;
    }
    return 0;
}
