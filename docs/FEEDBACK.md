# Feedback delivery setup

TraceLab sends feedback to the endpoint configured in `VITE_FEEDBACK_ENDPOINT`.

## Configure the endpoint

1. In the project root, create or edit `.env.local` (keep this file out of source control).
2. Add the full URL for your feedback receiver:

   ```dotenv
   VITE_FEEDBACK_ENDPOINT=https://your-domain.example/api/feedback
   ```

3. Ensure the receiver accepts `POST` requests with a JSON body containing `type`, optional `rating`, `message`, optional `email`, optional `context`, and `timestamp`. Return a 2xx status only after the feedback has been accepted for storage.
4. Stop and restart the Vite dev server after changing the variable. For a deployed build, set `VITE_FEEDBACK_ENDPOINT` in the build environment and rebuild/redeploy the app.

Vite embeds `VITE_` variables into client assets at build time. **The app must be rebuilt after changing this value.** Do not put secrets in this variable or in client code; the receiver should enforce any required authentication and abuse protection server-side.

When the variable is absent, the form displays the disconnected message and provides Copy and email fallbacks. Submission status and failed feedback payloads are retained in localStorage on that device; failed records can be retried from Settings.
