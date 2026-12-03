import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const processorModule = process.env.COCIHUB_TEST_PROCESSOR
  ? pathToFileURL(process.env.COCIHUB_TEST_PROCESSOR).href
  : new URL(
      "../src/lib/comment-cleanup/processor.ts",
      import.meta.url,
    ).href;

const {
  processNextCommentImageCleanup,
} = await import(processorModule);

const NOW = Date.parse("2026-12-02T12:00:00Z");

const AUTHOR = "11111111-1111-4111-8111-111111111111";
const COMMENT = "22222222-2222-4222-8222-222222222222";
const IMAGE = "33333333-3333-4333-8333-333333333333";
const TOKEN = "44444444-4444-4444-8444-444444444444";

const TASK = {
  path: `${AUTHOR}/${COMMENT}/${IMAGE}.jpg`,
  comment_id: COMMENT,
  author_id: AUTHOR,
  attempt_count: 1,
  lease_token: TOKEN,
  lease_expires_at: new Date(NOW + 300_000).toISOString(),
};

function mocks() {
  const calls = [];

  const repository = {
    async claim() {
      calls.push("claim");
      return { ...TASK };
    },

    async authorize(task) {
      assert.deepEqual(task, TASK);
      calls.push("authorize");
      return true;
    },

    async complete(task) {
      assert.deepEqual(task, TASK);
      calls.push("complete");
    },

    async fail(task, code, retryable) {
      assert.deepEqual(task, TASK);
      calls.push(["fail", code, retryable]);
      return retryable ? "pending" : "failed";
    },
  };

  const storage = {
    async remove(task) {
      assert.deepEqual(task, TASK);
      calls.push("remove");
      return "removed";
    },
  };

  return {
    calls,
    repository,
    storage,
    now: () => NOW,
  };
}

const runCleanup = processNextCommentImageCleanup;

test("CLN-D01 - Empty queue", async () => {
  const m = mocks();

  m.repository.claim = async () => null;

  assert.deepEqual(await runCleanup(m), {
    status: "idle",
  });

  assert.deepEqual(m.calls, []);
});

test("CLN-D02 - Successful processing order", async () => {
  const m = mocks();

  assert.deepEqual(await runCleanup(m), {
    status: "completed",
    evidence: "storage_reported_removed",
  });

  assert.deepEqual(m.calls, [
    "claim", "authorize", "remove", "complete",
  ]);
});

test("CLN-D03 - Empty removal requires SQL completion", async () => {
  const m = mocks();

  m.storage.remove = async () => {
    m.calls.push("remove");
    return "empty";
  };

  assert.deepEqual(await runCleanup(m), {
    status: "completed",
    evidence: "metadata_absence_only",
  });

  assert.deepEqual(m.calls, [
    "claim", "authorize", "remove", "complete",
  ]);
});

test("CLN-D04 - Malformed claim rejected", async () => {
  const m = mocks();

  m.repository.claim = async () => ({
    ...TASK,
    attempt_count: 6,
  });

  assert.deepEqual(await runCleanup(m), {
    status: "invalid_claim",
  });

  assert.deepEqual(m.calls, []);
});

test("CLN-D05 - Invalid or foreign path rejected", async () => {
  for (const path of [
    "../private.jpg",
    `${COMMENT}/${AUTHOR}/${IMAGE}.jpg`,
    `${AUTHOR}/${COMMENT}/${IMAGE}.exe`,
    `${AUTHOR}/${COMMENT}/other/${IMAGE}.jpg`,
  ]) {
    const m = mocks();

    m.repository.claim = async () => ({
      ...TASK,
      path,
    });

    assert.equal(
      (await runCleanup(m)).status,
      "invalid_claim",
    );

    assert.deepEqual(m.calls, []);
  }
});

test("CLN-D06 - Insufficient lease duration", async () => {
  const m = mocks();

  m.now = () => NOW + 250_000;

  assert.equal(
    (await runCleanup(m)).status,
    "lease_unavailable",
  );

  assert.deepEqual(m.calls, ["claim"]);
});

test("CLN-D07 - Authorization denied", async () => {
  const m = mocks();

  m.repository.authorize = async () => false;

  assert.deepEqual(await runCleanup(m), {
    status: "failure_recorded",
    errorCode: "authorization_rejected",
    queueStatus: "failed",
  });

  assert.deepEqual(m.calls, [
    "claim",
    ["fail", "authorization_rejected", false],
  ]);
});

test("CLN-D08 - Authorization unavailable", async () => {
  const m = mocks();

  m.repository.authorize = async () => {
    throw new Error("Simulated network failure");
  };

  assert.equal(
    (await runCleanup(m)).errorCode,
    "authorization_unavailable",
  );

  assert.deepEqual(m.calls, [
    "claim",
    ["fail", "authorization_unavailable", true],
  ]);
});

test("CLN-D09 - Lease rechecked after authorization", async () => {
  const m = mocks();

  let time = NOW;

  m.now = () => time;

  m.repository.authorize = async () => {
    time = NOW + 250_000;
    return true;
  };

  assert.equal(
    (await runCleanup(m)).status,
    "lease_unavailable",
  );

  assert.deepEqual(m.calls, ["claim"]);
});

test("CLN-D10 - Uncertain Storage result retries", async () => {
  const m = mocks();

  m.storage.remove = async () => {
    throw new Error("Simulated timeout");
  };

  assert.equal(
    (await runCleanup(m)).errorCode,
    "storage_uncertain",
  );

  assert.deepEqual(m.calls, [
    "claim",
    "authorize",
    ["fail", "storage_uncertain", true],
  ]);
});

test("CLN-D11 - Unexpected Storage response", async () => {
  const m = mocks();

  m.storage.remove = async () => null;

  assert.equal(
    (await runCleanup(m)).errorCode,
    "storage_uncertain",
  );

  assert.ok(!m.calls.includes("complete"));
});

test("CLN-D12 - Uncertain completion preserves state", async () => {
  const m = mocks();

  m.repository.complete = async () => {
    throw new Error("Completion response lost");
  };

  assert.equal(
    (await runCleanup(m)).status,
    "state_unknown",
  );

  assert.deepEqual(m.calls, [
    "claim", "authorize", "remove",
  ]);
});

test("CLN-D13 - Failure RPC unavailable", async () => {
  const m = mocks();

  m.storage.remove = async () => {
    throw new Error("Storage unavailable");
  };

  m.repository.fail = async () => {
    throw new Error("RPC unavailable");
  };

  assert.equal(
    (await runCleanup(m)).status,
    "state_unknown",
  );
});

test("CLN-D14 - Terminal failure reported", async () => {
  const m = mocks();

  m.storage.remove = async () => {
    throw new Error("Storage unavailable");
  };

  m.repository.fail = async () => "failed";

  assert.deepEqual(await runCleanup(m), {
    status: "failure_recorded",
    errorCode: "storage_uncertain",
    queueStatus: "failed",
  });
});

test("CLN-D15 - Claim RPC unavailable", async () => {
  const m = mocks();

  m.repository.claim = async () => {
    throw new Error("RPC unavailable");
  };

  assert.deepEqual(await runCleanup(m), {
    status: "claim_unavailable",
  });

  assert.deepEqual(m.calls, []);
});
