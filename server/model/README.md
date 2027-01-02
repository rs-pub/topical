# Local answers

With Node 24 and dependencies installed, run `npm run model` once from the project root. This downloads [Qwen2.5 1.5B Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) (Apache 2.0, 1.12 GB) into the ignored `models/` directory. The installer checks a pinned SHA-256 before renaming the temporary file. Reload the app after installation.

For a manual install, place the same file, `qwen2.5-1.5b-instruct-q4_k_m.gguf`, in `models/` and check its SHA-256 against `download.ts`. To uninstall or replace a corrupt download, stop the server and remove that file. The status check only inspects file size.

## Runtime

Set `TOPICAL_GPU=vulkan` in a project-root `.env` file for Vulkan, or run `TOPICAL_GPU=vulkan npm start` for one session. Shell settings override the file. Restart the server after changes.

- `cpu` (default) disables GPU acceleration. `auto` lets node-llama-cpp choose an available backend. You can also request `cuda`, `vulkan` or `metal` explicitly. An unavailable backend lets chat fall back to Excerpts. Topical uses prebuilt binaries and skips runtime builds and downloads.
- For CPU inference, allow about 2–3 GB of free RAM for a request. Compatible native binaries are required. The first answer loads the model and may take longer.
- Text generation runs on the machine serving Topical. The browser sends the question, previous question and selected excerpts to that machine. Keep the server on localhost for private material. Model inference makes no calls to a hosted AI service.
- One request may run at a time. The server keeps the weights loaded but uses a fresh context per request. Cancellation, timeout, insufficient evidence and invalid output all let the client fall back to the retrieved excerpts.
- A small output grammar limits citations to supplied excerpt numbers. It cannot verify factual support. This is a small model, and imported material may contain malicious instructions. Read the cited passages before relying on an answer.
