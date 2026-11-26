# CareerLens AI

A responsive resume-coaching web app with an optional OpenAI-powered review and job comparison. Resume files are extracted in the browser. The app only sends resume text to the local Node server after the user checks the disclosure and selects an AI action.

## Run locally

Requirements: Node.js 20.12 or newer and an OpenAI API key.

1. Copy `.env.example` to `.env`.
2. Set `OPENAI_API_KEY` in `.env`. The default model is `gpt-4o-mini`; change `OPENAI_MODEL` if your OpenAI account uses a different model.
3. Start the app:

   ```sh
   npm start
   ```

4. Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

The server binds to `127.0.0.1` locally and uses only Node.js built-in modules. It does not save resume text. Only a review's file name, score, date, and type are stored in browser local storage. Do not commit `.env` or share your API key.

## Deploy on Render

The included `render.yaml` configures a free Node web service and its health check. Push the repository to GitHub, sign in to [Render](https://dashboard.render.com/), choose **New → Blueprint**, connect `likhithr306-jpg/CareerLens-AI` on the `main` branch, add your OpenAI API key when prompted, then deploy. Render will provide the public `onrender.com` address when the service is ready. Do not paste the API key into GitHub or the source files.

## Privacy and limitations

- Files are read locally in the browser. PDF text extraction is best-effort and does not support scanned-image OCR. DOCX extraction requires a browser with `DecompressionStream` support.
- When a user explicitly requests AI feedback, the extracted resume text (and, for job comparisons, the job description) is sent through this app server to the OpenAI API. Review the provider's current data-use and retention terms before using personal information.
- AI output can be inaccurate or biased. Scores are advisory coaching aids, not hiring decisions, interview predictions, or objective measures of a person's potential. Verify every suggestion.
- The Render Blueprint starts a public demo service. Its AI endpoints are public and have no built-in user accounts or per-user quotas; configure provider spending limits and add suitable authentication/rate limiting before wider public use. Never expose the API key in browser code.

## Tests

```sh
npm test
```

Tests use Node's built-in test runner and mock the AI provider; they do not require a key or make external API calls.
