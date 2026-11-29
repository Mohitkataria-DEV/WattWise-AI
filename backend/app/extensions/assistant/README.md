# AI assistant / RAG extension point

Planned module: an energy assistant grounded in the household's imported meter data, appliance estimates, tariff settings and a curated set of energy-efficiency references.

Recommended design:
1. Classify or retrieve the user's intent.
2. Query structured household data for numerical questions.
3. Retrieve from a small, cited knowledge base only for general energy-efficiency questions.
4. Generate a response that distinguishes measured meter readings from appliance estimates and forecasts.
5. Return source references and uncertainty notes with the answer.

The assistant is intentionally not implemented yet. Never invent household readings, savings, tariff rates or citations.
