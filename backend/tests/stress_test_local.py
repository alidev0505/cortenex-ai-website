"""
Cortenex AI — Phase 8 Lightweight Stress Test (stdlib only, no locust required)
Tests local uvicorn with concurrent requests using asyncio.
Run: python backend/tests/stress_test_local.py

WARNING: Run ONLY against local 127.0.0.1:8000 — never production Render/Neon/Hostinger.
"""

import asyncio
import time
import json
import sys
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE_URL = "http://127.0.0.1:8000"

ENDPOINTS = [
    ("GET", "/api/health", None),
    ("GET", "/api/public/projects", None),
    ("GET", "/api/public/seo", None),
    ("GET", "/sitemap.xml", None),
    ("GET", "/robots.txt", None),
]


def make_request(method, path, body=None):
    url = BASE_URL + path
    start = time.monotonic()
    try:
        if method == "POST" and body:
            data = json.dumps(body).encode("utf-8")
            req = urllib.request.Request(url, data=data,
                headers={"Content-Type": "application/json"}, method="POST")
        else:
            req = urllib.request.Request(url, method=method)
        with urllib.request.urlopen(req, timeout=10) as resp:
            resp.read()
            elapsed = (time.monotonic() - start) * 1000
            return resp.status, elapsed, None
    except urllib.error.HTTPError as e:
        elapsed = (time.monotonic() - start) * 1000
        return e.code, elapsed, None
    except Exception as ex:
        elapsed = (time.monotonic() - start) * 1000
        return 0, elapsed, str(ex)


def run_scenario(label, concurrency, requests_per_worker, endpoints):
    print(f"\n{'='*60}")
    print(f"SCENARIO: {label}")
    print(f"Concurrency: {concurrency} | Requests/worker: {requests_per_worker}")
    print(f"{'='*60}")

    tasks = []
    for _ in range(concurrency):
        for _ in range(requests_per_worker):
            for method, path, body in endpoints:
                tasks.append((method, path, body))

    results = []
    start = time.monotonic()
    with ThreadPoolExecutor(max_workers=concurrency) as executor:
        futures = [executor.submit(make_request, m, p, b) for m, p, b in tasks]
        for f in as_completed(futures):
            results.append(f.result())
    total_time = time.monotonic() - start

    statuses = [r[0] for r in results]
    latencies = [r[1] for r in results]
    errors = [r[2] for r in results if r[2]]

    success = sum(1 for s in statuses if 200 <= s < 400)
    fail = len(statuses) - success
    rps = len(results) / total_time

    latencies_sorted = sorted(latencies)
    p50 = latencies_sorted[len(latencies_sorted)//2]
    p95 = latencies_sorted[int(len(latencies_sorted)*0.95)]
    p99 = latencies_sorted[int(len(latencies_sorted)*0.99)]
    avg = sum(latencies) / len(latencies)

    print(f"Total requests : {len(results)}")
    print(f"Successful     : {success}")
    print(f"Failed         : {fail}")
    print(f"Error rate     : {fail/len(results)*100:.1f}%")
    print(f"Duration       : {total_time:.2f}s")
    print(f"RPS            : {rps:.1f}")
    print(f"Latency avg    : {avg:.1f}ms")
    print(f"Latency p50    : {p50:.1f}ms")
    print(f"Latency p95    : {p95:.1f}ms")
    print(f"Latency p99    : {p99:.1f}ms")
    if errors:
        print(f"Sample errors  : {errors[:3]}")

    return {
        "label": label, "total": len(results), "success": success, "fail": fail,
        "rps": round(rps, 1), "avg_ms": round(avg, 1), "p95_ms": round(p95, 1),
        "p99_ms": round(p99, 1), "error_rate": round(fail/len(results)*100, 1)
    }


if __name__ == "__main__":
    print("Cortenex AI — Local Stress Test")
    print("Target: http://127.0.0.1:8000")
    print("WARNING: Local only — never run against production!")

    # Quick connectivity check
    try:
        code, _, _ = make_request("GET", "/api/health")
        if code != 200:
            print(f"ERROR: Health check failed ({code}). Start uvicorn first.")
            sys.exit(1)
        print("Health check: OK\n")
    except Exception as e:
        print(f"ERROR: Cannot connect to backend: {e}")
        sys.exit(1)

    scenarios = [
        ("10 concurrent users", 10, 2),
        ("25 concurrent users", 25, 2),
        ("50 concurrent users", 50, 2),
        ("100 concurrent users", 100, 1),
    ]

    all_results = []
    for label, concurrency, rpw in scenarios:
        result = run_scenario(label, concurrency, rpw, ENDPOINTS)
        all_results.append(result)
        time.sleep(1)  # Brief pause between scenarios

    print("\n" + "="*60)
    print("STRESS TEST SUMMARY")
    print("="*60)
    print(f"{'Scenario':<28} {'RPS':>6} {'Avg':>7} {'p95':>7} {'p99':>7} {'Err%':>5}")
    print("-"*60)
    for r in all_results:
        print(f"{r['label']:<28} {r['rps']:>6} {r['avg_ms']:>6}ms {r['p95_ms']:>6}ms {r['p99_ms']:>6}ms {r['error_rate']:>4}%")

    # Verdict
    print("\n" + "="*60)
    failures = [r for r in all_results if r['error_rate'] > 1.0 or r['p95_ms'] > 2000]
    if failures:
        print("RESULT: PERFORMANCE CONCERNS")
        for f in failures:
            print(f"  ⚠ {f['label']}: error_rate={f['error_rate']}%, p95={f['p95_ms']}ms")
    else:
        print("RESULT: PASS — All scenarios within acceptable thresholds")
        print("  ✓ Error rate < 1% at all concurrency levels")
        print("  ✓ p95 latency < 2000ms at all concurrency levels")

