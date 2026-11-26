const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createServer } = require("./server");

let server;
let origin;

before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("serves the app from the site root", async () => {
  const response = await fetch(origin);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(await response.text(), /CareerLens AI/);
});

test("provides a health check for the hosting platform", async () => {
  const response = await fetch(`${origin}/healthz`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("returns a clear setup error when no AI key is configured", async () => {
  const response = await fetch(`${origin}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeText: "A valid resume with enough content to analyze." })
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /OPENAI_API_KEY/);
});

test("validates analysis output from the AI provider", async () => {
  const mockServer = createServer({
    apiKey: "test-key",
    fetchImpl: async (_url, options) => {
      assert.equal(options.headers.authorization, "Bearer test-key");
      const request = JSON.parse(options.body);
      assert.equal(request.response_format.type, "json_object");
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 82,
              summary: "Clear experience with measurable outcomes.",
              strengths: ["Relevant projects"],
              improvements: ["Clarify project ownership"],
              skills: ["JavaScript", "React"]
            })
          }
        }]
      });
    }
  });
  await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));

  try {
    const response = await fetch(`http://127.0.0.1:${mockServer.address().port}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resumeText: "Resume text with experience, projects, and skills." })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      score: 82,
      summary: "Clear experience with measurable outcomes.",
      strengths: ["Relevant projects"],
      improvements: ["Clarify project ownership"],
      skills: ["JavaScript", "React"]
    });
  } finally {
    await new Promise((resolve, reject) => mockServer.close((error) => error ? reject(error) : resolve()));
  }
});

test("compares a resume with a job description using the requested role", async () => {
  const mockServer = createServer({
    apiKey: "test-key",
    fetchImpl: async (_url, options) => {
      const request = JSON.parse(options.body);
      assert.match(request.messages[1].content, /Frontend role requirements/);
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 67,
              summary: "Several skills align with the role.",
              strengths: ["React project experience"],
              improvements: ["Show testing experience"],
              nextSteps: ["Add a truthful testing example"]
            })
          }
        }]
      });
    }
  });
  await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));

  try {
    const response = await fetch(`http://127.0.0.1:${mockServer.address().port}/api/match`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        resumeText: "Resume with React project experience.",
        jobDescription: "Frontend role requirements: React and testing."
      })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      score: 67,
      summary: "Several skills align with the role.",
      strengths: ["React project experience"],
      improvements: ["Show testing experience"],
      nextSteps: ["Add a truthful testing example"]
    });
  } finally {
    await new Promise((resolve, reject) => mockServer.close((error) => error ? reject(error) : resolve()));
  }
});

test("treats malformed provider summaries as upstream errors", async () => {
  const mockServer = createServer({
    apiKey: "test-key",
    fetchImpl: async () => Response.json({
      choices: [{ message: { content: JSON.stringify({ score: 70, summary: "", strengths: [], improvements: [], skills: [] }) } }]
    })
  });
  await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));

  try {
    const response = await fetch(`http://127.0.0.1:${mockServer.address().port}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resumeText: "Resume text with enough detail for a summary." })
    });
    assert.equal(response.status, 502);
    assert.match((await response.json()).error, /valid summary/);
  } finally {
    await new Promise((resolve, reject) => mockServer.close((error) => error ? reject(error) : resolve()));
  }
});

test("rejects oversized resume text before contacting the provider", async () => {
  const response = await fetch(`${origin}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeText: "x".repeat(50_001) })
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /50,000/);
});
