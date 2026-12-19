// Turns LangSmith tracing off for this process, whatever the environment says. Tool inputs and
// outputs hold no credentials by design, but a trace is copied to a third party and redaction there
// can't be proven, so nothing is sent. Import this before any LangChain module.
for (const name of [
  "LANGSMITH_TRACING",
  "LANGSMITH_TRACING_V2",
  "LANGCHAIN_TRACING",
  "LANGCHAIN_TRACING_V2",
])
  process.env[name] = "false";
